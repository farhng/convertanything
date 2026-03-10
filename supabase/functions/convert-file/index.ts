import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ============ SECURITY CONFIGURATION ============

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const SIGNED_URL_EXPIRY = 1800; // 30 minutes (reduced from 1 hour)
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10; // per window per IP

// In-memory rate limiter (resets on cold start, acceptable for edge function)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

const ALLOWED_ORIGINS = [
  "https://flexi-file-flow.lovable.app",
  "https://id-preview--4e649340-bfd6-415d-b3da-cb56d001d520.lovable.app",
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  };
}

// Blocked extensions - executables and scripts
const BLOCKED_EXTENSIONS = new Set([
  "exe", "bat", "sh", "cmd", "com", "msi", "scr", "pif", "vbs", "vbe",
  "js", "jse", "wsf", "wsh", "ps1", "reg", "inf", "lnk", "dll", "sys",
  "hta", "app", "action",
]);

// Data conversions that work natively in Deno
function csvToJson(csv: string): string {
  const lines = csv.trim().split("\n");
  if (lines.length < 2) return "[]";
  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const rows = lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => (obj[h] = values[i] || ""));
    return obj;
  });
  return JSON.stringify(rows, null, 2);
}

function jsonToCsv(jsonStr: string): string {
  const data = JSON.parse(jsonStr);
  if (!Array.isArray(data) || data.length === 0) return "";
  const headers = Object.keys(data[0]);
  const csvRows = [headers.join(",")];
  for (const row of data) {
    csvRows.push(headers.map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`).join(","));
  }
  return csvRows.join("\n");
}

function xmlToJson(xml: string): string {
  const result: Record<string, unknown> = {};
  const tagRegex = /<(\w+)(?:\s[^>]*)?>([^<]*)<\/\1>/g;
  let match;
  while ((match = tagRegex.exec(xml)) !== null) {
    result[match[1]] = match[2];
  }
  return JSON.stringify(result, null, 2);
}

const textDecoder = new TextDecoder();
const textEncoder = new TextEncoder();

const nativeHandlers: Record<string, (input: Uint8Array) => Uint8Array> = {
  "csv-to-json": (input) => textEncoder.encode(csvToJson(textDecoder.decode(input))),
  "json-to-csv": (input) => textEncoder.encode(jsonToCsv(textDecoder.decode(input))),
  "xml-to-json": (input) => textEncoder.encode(xmlToJson(textDecoder.decode(input))),
  "sql-to-csv": (input) => input,
};

// Conversions that require the external worker
const workerConversions = new Set([
  "pdf-to-doc", "pdf-to-docx", "doc-to-pdf", "docx-to-pdf",
  "pdf-to-xls", "pdf-to-xlsx", "pdf-to-ppt", "pdf-to-pptx",
  "docx-to-txt", "txt-to-pdf", "odt-to-docx", "rtf-to-docx",
  "jpg-to-png", "jpeg-to-png", "png-to-jpg", "heic-to-jpg",
  "webp-to-jpg", "webp-to-png", "svg-to-png", "bmp-to-jpg", "tiff-to-jpg",
  "mp4-to-avi", "avi-to-mp4", "mkv-to-mp4", "mov-to-mp4", "webm-to-mp4", "mp4-to-gif",
  "mp3-to-wav", "wav-to-mp3", "m4a-to-mp3", "flac-to-mp3", "aac-to-mp3", "wav-to-aac",
  "rar-to-zip", "zip-to-7z", "7z-to-zip", "tar-to-zip",
]);

const allSupportedConversions = new Set([
  ...Object.keys(nativeHandlers),
  ...workerConversions,
]);

// ============ VALIDATION HELPERS ============

function hasBlockedExtension(filename: string): boolean {
  const parts = filename.toLowerCase().split(".");
  return parts.some((p) => BLOCKED_EXTENSIONS.has(p));
}

function hasDoubleExtension(filename: string): boolean {
  const parts = filename.split(".");
  return parts.length > 2;
}

function sanitizeFormat(format: string): string | null {
  const clean = format.toLowerCase().trim();
  if (!/^[a-z0-9]{1,10}$/.test(clean)) return null;
  return clean;
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  entry.count++;
  return entry.count <= RATE_LIMIT_MAX_REQUESTS;
}

// Cleanup old rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimitMap) {
    if (now > entry.resetAt) rateLimitMap.delete(ip);
  }
}, 60000);

// ============ MAIN HANDLER ============

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limiting
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
                     req.headers.get("cf-connecting-ip") || "unknown";
    if (!checkRateLimit(clientIp)) {
      return new Response(
        JSON.stringify({ error: "Too many requests. Please wait and try again." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const rawSourceFormat = formData.get("sourceFormat") as string;
    const rawTargetFormat = formData.get("targetFormat") as string;
    const sessionId = formData.get("sessionId") as string;
    const conversionId = formData.get("conversionId") as string;

    if (!file || !rawSourceFormat || !rawTargetFormat || !sessionId) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate & sanitize formats
    const sourceFormat = sanitizeFormat(rawSourceFormat);
    const targetFormat = sanitizeFormat(rawTargetFormat);
    if (!sourceFormat || !targetFormat) {
      return new Response(
        JSON.stringify({ error: "Invalid format specified" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return new Response(
        JSON.stringify({ error: "File exceeds maximum size of 100MB" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check blocked extensions
    if (hasBlockedExtension(file.name)) {
      return new Response(
        JSON.stringify({ error: "File type not allowed" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check double extensions
    if (hasDoubleExtension(file.name)) {
      // Only block if any part is a blocked extension
      const parts = file.name.split(".");
      if (parts.slice(0, -1).some((p) => BLOCKED_EXTENSIONS.has(p.toLowerCase()))) {
        return new Response(
          JSON.stringify({ error: "Suspicious filename detected" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Validate session ID format (UUID)
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sessionId)) {
      return new Response(
        JSON.stringify({ error: "Invalid session" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const conversionKey = `${sourceFormat}-to-${targetFormat}`;

    // Validate conversion is supported
    if (!allSupportedConversions.has(conversionKey)) {
      return new Response(
        JSON.stringify({ error: "Unsupported conversion type" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Update status to processing
    if (conversionId) {
      await supabase.from("conversions").update({ status: "processing" }).eq("id", conversionId);
    }

    const fileBytes = new Uint8Array(await file.arrayBuffer());
    let resultBytes: Uint8Array;
    // Sanitize output filename
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").substring(0, 200);
    const resultFilename = safeName.replace(/\.[^.]+$/, `.${targetFormat}`);

    if (nativeHandlers[conversionKey]) {
      resultBytes = nativeHandlers[conversionKey](fileBytes);
    } else if (workerConversions.has(conversionKey)) {
      const workerUrl = Deno.env.get("CONVERSION_WORKER_URL");
      const workerKey = Deno.env.get("CONVERSION_WORKER_KEY");

      if (!workerUrl) {
        if (conversionId) {
          await supabase.from("conversions").update({
            status: "failed",
            error_message: "Conversion service unavailable",
          }).eq("id", conversionId);
        }
        return new Response(
          JSON.stringify({ error: "Conversion service temporarily unavailable" }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const workerFormData = new FormData();
      workerFormData.append("file", new Blob([fileBytes]), file.name);
      workerFormData.append("sourceFormat", sourceFormat);
      workerFormData.append("targetFormat", targetFormat);

      const workerResponse = await fetch(`${workerUrl}/convert`, {
        method: "POST",
        body: workerFormData,
        headers: workerKey ? { "x-api-key": workerKey } : {},
      });

      if (!workerResponse.ok) {
        throw new Error("Conversion service error");
      }

      resultBytes = new Uint8Array(await workerResponse.arrayBuffer());
    } else {
      return new Response(
        JSON.stringify({ error: "Unsupported conversion type" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Upload result to storage
    const resultPath = `results/${sessionId}/${Date.now()}_${resultFilename}`;
    const { error: uploadError } = await supabase.storage
      .from("conversions")
      .upload(resultPath, resultBytes, {
        contentType: `application/${targetFormat}`,
        upsert: true,
      });

    if (uploadError) {
      if (conversionId) {
        await supabase.from("conversions").update({
          status: "failed",
          error_message: "Failed to save result",
        }).eq("id", conversionId);
      }
      return new Response(
        JSON.stringify({ error: "Failed to save converted file" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create signed URL with shorter expiry
    const { data: signedData, error: signedError } = await supabase.storage
      .from("conversions")
      .createSignedUrl(resultPath, SIGNED_URL_EXPIRY);

    if (signedError) {
      return new Response(
        JSON.stringify({ error: "Failed to generate download link" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Update conversion record
    if (conversionId) {
      await supabase.from("conversions").update({
        status: "completed",
        result_path: resultPath,
        completed_at: new Date().toISOString(),
      }).eq("id", conversionId);
    }

    return new Response(
      JSON.stringify({
        success: true,
        downloadUrl: signedData.signedUrl,
        filename: resultFilename,
        conversionId,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Conversion error:", error);
    // Never expose internal details
    return new Response(
      JSON.stringify({ error: "Conversion failed. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
