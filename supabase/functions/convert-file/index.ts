import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ============ SECURITY CONFIGURATION ============

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const SIGNED_URL_EXPIRY = 1800; // 30 minutes
const RATE_LIMIT_WINDOW_MS = 60000;
const RATE_LIMIT_MAX_REQUESTS = 10;

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

const ALLOWED_ORIGINS = [
  "https://convertanything.lovable.app",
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

const BLOCKED_EXTENSIONS = new Set([
  "exe", "bat", "sh", "cmd", "com", "msi", "scr", "pif", "vbs", "vbe",
  "js", "jse", "wsf", "wsh", "ps1", "reg", "inf", "lnk", "dll", "sys",
  "hta", "app", "action",
]);

// ============ NATIVE DATA CONVERSIONS ============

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
  "ppt-to-pdf", "pptx-to-pdf", "xls-to-pdf", "xlsx-to-pdf",
  "html-to-pdf", "htm-to-pdf",
  "jpg-to-png", "jpeg-to-png", "png-to-jpg", "heic-to-jpg",
  "webp-to-jpg", "webp-to-png", "svg-to-png", "bmp-to-jpg", "tiff-to-jpg",
  "jpg-to-pdf", "jpeg-to-pdf", "png-to-pdf",
  "mp4-to-avi", "avi-to-mp4", "mkv-to-mp4", "mov-to-mp4", "webm-to-mp4", "mp4-to-gif",
  "mp3-to-wav", "wav-to-mp3", "m4a-to-mp3", "flac-to-mp3", "aac-to-mp3", "wav-to-aac",
  "rar-to-zip", "zip-to-7z", "7z-to-zip", "tar-to-zip",
]);

// PDF tools that go to the worker's /pdf-tool endpoint
const pdfToolIds = new Set([
  "merge-pdf", "split-pdf", "compress-pdf", "rotate-pdf",
  "protect-pdf", "unlock-pdf", "watermark-pdf",
  "ocr-pdf", "repair-pdf",
  "pdf-to-jpg", "jpg-to-pdf", "pdf-to-pdfa",
  "pdf-to-word", "pdf-to-powerpoint", "pdf-to-excel",
  "word-to-pdf", "powerpoint-to-pdf", "excel-to-pdf", "html-to-pdf",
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

    const contentType = req.headers.get("content-type") || "";

    // Handle JSON requests (video download tools)
    if (contentType.includes("application/json")) {
      return await handleVideoRequest(req, supabase, corsHeaders);
    }

    const formData = await req.formData();

    // Check if this is a PDF tool request
    const toolId = formData.get("tool") as string | null;

    if (toolId) {
      return await handlePdfTool(formData, toolId, supabase, corsHeaders);
    }

    // Standard conversion flow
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

    const sourceFormat = sanitizeFormat(rawSourceFormat);
    const targetFormat = sanitizeFormat(rawTargetFormat);
    if (!sourceFormat || !targetFormat) {
      return new Response(
        JSON.stringify({ error: "Invalid format specified" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return new Response(
        JSON.stringify({ error: "File exceeds maximum size of 100MB" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (hasBlockedExtension(file.name)) {
      return new Response(
        JSON.stringify({ error: "File type not allowed" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (hasDoubleExtension(file.name)) {
      const parts = file.name.split(".");
      if (parts.slice(0, -1).some((p) => BLOCKED_EXTENSIONS.has(p.toLowerCase()))) {
        return new Response(
          JSON.stringify({ error: "Suspicious filename detected" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sessionId)) {
      return new Response(
        JSON.stringify({ error: "Invalid session" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const conversionKey = `${sourceFormat}-to-${targetFormat}`;

    if (!allSupportedConversions.has(conversionKey)) {
      return new Response(
        JSON.stringify({ error: "Unsupported conversion type" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (conversionId) {
      await supabase.from("conversions").update({ status: "processing" }).eq("id", conversionId);
    }

    const fileBytes = new Uint8Array(await file.arrayBuffer());
    let resultBytes: Uint8Array;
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
            status: "failed", error_message: "Conversion service unavailable",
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

      if (!workerResponse.ok) throw new Error("Conversion service error");
      resultBytes = new Uint8Array(await workerResponse.arrayBuffer());
    } else {
      return new Response(
        JSON.stringify({ error: "Unsupported conversion type" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Upload result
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
          status: "failed", error_message: "Failed to save result",
        }).eq("id", conversionId);
      }
      return new Response(
        JSON.stringify({ error: "Failed to save converted file" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: signedData, error: signedError } = await supabase.storage
      .from("conversions")
      .createSignedUrl(resultPath, SIGNED_URL_EXPIRY);

    if (signedError) {
      return new Response(
        JSON.stringify({ error: "Failed to generate download link" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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
    return new Response(
      JSON.stringify({ error: "Conversion failed. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// ============ PDF TOOL HANDLER ============

async function handlePdfTool(
  formData: FormData,
  toolId: string,
  supabase: any,
  corsHeaders: Record<string, string>
) {
  // Validate tool ID
  if (!pdfToolIds.has(toolId)) {
    return new Response(
      JSON.stringify({ error: "Unsupported PDF tool" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const sessionId = formData.get("sessionId") as string;
  const conversionId = formData.get("conversionId") as string;
  const optionsStr = formData.get("options") as string || "{}";

  if (!sessionId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sessionId)) {
    return new Response(
      JSON.stringify({ error: "Invalid session" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  let options: Record<string, string>;
  try {
    options = JSON.parse(optionsStr);
  } catch {
    return new Response(
      JSON.stringify({ error: "Invalid options" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Collect files
  const files: File[] = [];
  for (const [key, value] of formData.entries()) {
    if (key === "files" && value instanceof File) {
      files.push(value);
    }
  }

  if (files.length === 0) {
    return new Response(
      JSON.stringify({ error: "No files provided" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Validate total size
  const totalSize = files.reduce((sum, f) => sum + f.size, 0);
  if (totalSize > MAX_FILE_SIZE) {
    return new Response(
      JSON.stringify({ error: "Total file size exceeds 100MB limit" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Validate file extensions
  for (const file of files) {
    if (hasBlockedExtension(file.name)) {
      return new Response(
        JSON.stringify({ error: "File type not allowed" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  }

  if (conversionId) {
    await supabase.from("conversions").update({ status: "processing" }).eq("id", conversionId);
  }

  const workerUrl = Deno.env.get("CONVERSION_WORKER_URL");
  const workerKey = Deno.env.get("CONVERSION_WORKER_KEY");

  if (!workerUrl) {
    if (conversionId) {
      await supabase.from("conversions").update({
        status: "failed", error_message: "Service unavailable",
      }).eq("id", conversionId);
    }
    return new Response(
      JSON.stringify({ error: "PDF processing service temporarily unavailable" }),
      { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Forward to worker
  const workerFormData = new FormData();
  workerFormData.append("tool", toolId);
  workerFormData.append("options", JSON.stringify(options));
  for (const file of files) {
    const fileBytes = new Uint8Array(await file.arrayBuffer());
    workerFormData.append("files", new Blob([fileBytes]), file.name);
  }

  const workerResponse = await fetch(`${workerUrl}/pdf-tool`, {
    method: "POST",
    body: workerFormData,
    headers: workerKey ? { "x-api-key": workerKey } : {},
  });

  if (!workerResponse.ok) {
    const errText = await workerResponse.text().catch(() => "");
    let errMsg = "Processing failed";
    try {
      const errJson = JSON.parse(errText);
      errMsg = errJson.error || errMsg;
    } catch {}

    if (conversionId) {
      await supabase.from("conversions").update({
        status: "failed", error_message: errMsg,
      }).eq("id", conversionId);
    }
    return new Response(
      JSON.stringify({ error: errMsg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const resultBytes = new Uint8Array(await workerResponse.arrayBuffer());

  // Determine output filename
  const safeName = files[0].name.replace(/[^a-zA-Z0-9._-]/g, "_").substring(0, 200);
  const contentDisposition = workerResponse.headers.get("content-disposition") || "";
  const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
  const resultFilename = filenameMatch?.[1] || safeName.replace(/\.[^.]+$/, `_${toolId}.pdf`);

  // Upload result to storage
  const resultPath = `results/${sessionId}/${Date.now()}_${resultFilename}`;
  const { error: uploadError } = await supabase.storage
    .from("conversions")
    .upload(resultPath, resultBytes, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (uploadError) {
    if (conversionId) {
      await supabase.from("conversions").update({
        status: "failed", error_message: "Failed to save result",
      }).eq("id", conversionId);
    }
    return new Response(
      JSON.stringify({ error: "Failed to save processed file" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from("conversions")
    .createSignedUrl(resultPath, SIGNED_URL_EXPIRY);

  if (signedError) {
    return new Response(
      JSON.stringify({ error: "Failed to generate download link" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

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
}

// ============ VIDEO DOWNLOAD HANDLER ============

const ALLOWED_VIDEO_TOOL_IDS = new Set([
  "youtube-to-mp3",
  "download-instagram-reels",
  "download-tiktok-video",
  "download-youtube-shorts",
]);

async function handleVideoRequest(
  req: Request,
  supabase: any,
  corsHeaders: Record<string, string>
) {
  const body = await req.json();
  const { action, url, toolId, quality, sessionId } = body;

  if (!action || !url || !toolId) {
    return new Response(
      JSON.stringify({ error: "Missing required fields" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if (!ALLOWED_VIDEO_TOOL_IDS.has(toolId)) {
    return new Response(
      JSON.stringify({ error: "Unsupported tool" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Basic URL validation
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
  } catch {
    return new Response(
      JSON.stringify({ error: "Invalid URL" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const workerUrl = Deno.env.get("CONVERSION_WORKER_URL");
  const workerKey = Deno.env.get("CONVERSION_WORKER_KEY");

  if (!workerUrl) {
    return new Response(
      JSON.stringify({ error: "Video processing service temporarily unavailable" }),
      { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const workerHeaders: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (workerKey) workerHeaders["x-api-key"] = workerKey;

  if (action === "video-info") {
    const workerResponse = await fetch(`${workerUrl}/video-info`, {
      method: "POST",
      headers: workerHeaders,
      body: JSON.stringify({ url, toolId }),
    });

    const data = await workerResponse.json();
    return new Response(JSON.stringify(data), {
      status: workerResponse.ok ? 200 : workerResponse.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (action === "video-download") {
    if (!sessionId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sessionId)) {
      return new Response(
        JSON.stringify({ error: "Invalid session" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const workerResponse = await fetch(`${workerUrl}/video-download`, {
      method: "POST",
      headers: workerHeaders,
      body: JSON.stringify({ url, toolId, quality: quality || "best" }),
    });

    if (!workerResponse.ok) {
      const errData = await workerResponse.json().catch(() => ({ error: "Download failed" }));
      return new Response(JSON.stringify(errData), {
        status: workerResponse.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const resultBytes = new Uint8Array(await workerResponse.arrayBuffer());
    const isAudio = toolId === "youtube-to-mp3";
    const ext = isAudio ? "mp3" : "mp4";
    const contentDisposition = workerResponse.headers.get("content-disposition") || "";
    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
    const resultFilename = filenameMatch?.[1] || `download.${ext}`;

    const resultPath = `results/${sessionId}/${Date.now()}_${resultFilename}`;
    const { error: uploadError } = await supabase.storage
      .from("conversions")
      .upload(resultPath, resultBytes, {
        contentType: isAudio ? "audio/mpeg" : "video/mp4",
        upsert: true,
      });

    if (uploadError) {
      return new Response(
        JSON.stringify({ error: "Failed to save file" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: signedData, error: signedError } = await supabase.storage
      .from("conversions")
      .createSignedUrl(resultPath, SIGNED_URL_EXPIRY);

    if (signedError) {
      return new Response(
        JSON.stringify({ error: "Failed to generate download link" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        downloadUrl: signedData.signedUrl,
        filename: resultFilename,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return new Response(
    JSON.stringify({ error: "Unknown action" }),
    { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
