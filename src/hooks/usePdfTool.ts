import { supabase } from "@/integrations/supabase/client";
import { useState, useCallback, useRef } from "react";

function getSessionId(): string {
  let id = localStorage.getItem("fc_session_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("fc_session_id", id);
  }
  return id;
}

export type PdfToolStatus = "idle" | "uploading" | "processing" | "completed" | "failed";

interface PdfToolResult {
  downloadUrl: string;
  filename: string;
  conversionId: string;
}

export function usePdfTool() {
  const [status, setStatus] = useState<PdfToolStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<PdfToolResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval>>();

  const startProgressSimulation = useCallback(() => {
    setProgress(0);
    progressRef.current = setInterval(() => {
      setProgress((p) => (p >= 90 ? 90 : p + Math.random() * 6 + 2));
    }, 500);
  }, []);

  const stopProgressSimulation = useCallback(() => {
    if (progressRef.current) clearInterval(progressRef.current);
    setProgress(100);
  }, []);

  const execute = useCallback(
    async (toolId: string, files: File[], options: Record<string, string | number> = {}) => {
      setStatus("uploading");
      setError(null);
      setResult(null);
      const sessionId = getSessionId();

      try {
        // Create conversion record
        const { data: conversionRecord, error: insertError } = await supabase
          .from("conversions")
          .insert({
            session_id: sessionId,
            source_filename: files[0]?.name || "document.pdf",
            source_format: "pdf",
            target_format: toolId,
            file_size_bytes: files.reduce((sum, f) => sum + f.size, 0),
            status: "pending",
          })
          .select("id")
          .single();

        if (insertError) throw new Error(insertError.message);

        setStatus("processing");
        startProgressSimulation();

        const formData = new FormData();
        formData.append("tool", toolId);
        formData.append("sessionId", sessionId);
        formData.append("conversionId", conversionRecord.id);
        formData.append("options", JSON.stringify(options));

        for (const file of files) {
          formData.append("files", file);
        }

        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        const response = await fetch(
          `${supabaseUrl}/functions/v1/convert-file`,
          {
            method: "POST",
            body: formData,
            headers: {
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Processing failed");
        }

        stopProgressSimulation();
        setResult({
          downloadUrl: data.downloadUrl,
          filename: data.filename,
          conversionId: data.conversionId,
        });
        setStatus("completed");
      } catch (err) {
        stopProgressSimulation();
        setError(err instanceof Error ? err.message : "Unknown error");
        setStatus("failed");
      }
    },
    [startProgressSimulation, stopProgressSimulation]
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setProgress(0);
    setResult(null);
    setError(null);
  }, []);

  return { status, progress, result, error, execute, reset };
}
