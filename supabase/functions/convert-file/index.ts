import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Data conversions that work natively in Deno (no external worker needed)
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
  "sql-to-csv": (input) => input, // pass-through
};

// Conversions that require the external worker
const workerConversions = new Set([
  // Documents
  "pdf-to-doc", "pdf-to-docx", "doc-to-pdf", "docx-to-pdf",
  "pdf-to-xls", "pdf-to-xlsx", "pdf-to-ppt", "pdf-to-pptx",
  "docx-to-txt", "txt-to-pdf", "odt-to-docx", "rtf-to-docx",
  // Images
  "jpg-to-png", "jpeg-to-png", "png-to-jpg", "heic-to-jpg",
  "webp-to-jpg", "webp-to-png", "svg-to-png", "png-to-svg", "bmp-to-jpg", "tiff-to-jpg",
  // Video
  "mp4-to-avi", "avi-to-mp4", "mkv-to-mp4", "mov-to-mp4", "webm-to-mp4", "mp4-to-gif",
  // Audio
  "mp3-to-wav", "wav-to-mp3", "m4a-to-mp3", "flac-to-mp3", "aac-to-mp3", "wav-to-aac",
  // Archives
  "rar-to-zip", "zip-to-7z", "7z-to-zip", "tar-to-zip",
]);

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const sourceFormat = (formData.get("sourceFormat") as string)?.toLowerCase();
    const targetFormat = (formData.get("targetFormat") as string)?.toLowerCase();
    const sessionId = formData.get("sessionId") as string;
    const conversionId = formData.get("conversionId") as string;

    if (!file || !sourceFormat || !targetFormat || !sessionId) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const conversionKey = `${sourceFormat}-to-${targetFormat}`;

    // Update status to processing
    if (conversionId) {
      await supabase.from("conversions").update({ status: "processing" }).eq("id", conversionId);
    }

    const fileBytes = new Uint8Array(await file.arrayBuffer());
    let resultBytes: Uint8Array;
    const resultFilename = file.name.replace(/\.[^.]+$/, `.${targetFormat}`);

    if (nativeHandlers[conversionKey]) {
      // Handle natively in Deno
      resultBytes = nativeHandlers[conversionKey](fileBytes);
    } else if (workerConversions.has(conversionKey)) {
      // Send to external worker
      const workerUrl = Deno.env.get("CONVERSION_WORKER_URL");
      const workerKey = Deno.env.get("CONVERSION_WORKER_KEY");

      if (!workerUrl) {
        const errMsg = "Conversion worker not configured. Set CONVERSION_WORKER_URL secret.";
        if (conversionId) {
          await supabase.from("conversions").update({ status: "failed", error_message: errMsg }).eq("id", conversionId);
        }
        return new Response(
          JSON.stringify({ error: errMsg }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Forward file to worker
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
        const errBody = await workerResponse.text();
        throw new Error(`Worker error: ${errBody}`);
      }

      resultBytes = new Uint8Array(await workerResponse.arrayBuffer());
    } else {
      const errMsg = `Unsupported conversion: ${conversionKey}`;
      if (conversionId) {
        await supabase.from("conversions").update({ status: "failed", error_message: errMsg }).eq("id", conversionId);
      }
      return new Response(
        JSON.stringify({ error: errMsg }),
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
        await supabase.from("conversions").update({ status: "failed", error_message: uploadError.message }).eq("id", conversionId);
      }
      return new Response(
        JSON.stringify({ error: "Failed to save converted file" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create signed URL
    const { data: signedData, error: signedError } = await supabase.storage
      .from("conversions")
      .createSignedUrl(resultPath, 3600);

    if (signedError) {
      return new Response(
        JSON.stringify({ error: "Failed to generate download URL" }),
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
    return new Response(
      JSON.stringify({ error: "Conversion failed", details: String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
