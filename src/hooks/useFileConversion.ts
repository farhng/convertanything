import { supabase } from "@/integrations/supabase/client";
import { useState, useCallback, useRef } from "react";

// Generate a persistent session ID for anonymous users
function getSessionId(): string {
  let id = localStorage.getItem("fc_session_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("fc_session_id", id);
  }
  return id;
}

export type ConversionStatus = "idle" | "uploading" | "processing" | "completed" | "failed";

interface ConversionResult {
  downloadUrl: string;
  filename: string;
  conversionId: string;
}

export function useFileConversion() {
  const [status, setStatus] = useState<ConversionStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval>>();

  const startProgressSimulation = useCallback(() => {
    setProgress(0);
    progressRef.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 90) return 90; // Hold at 90 until real completion
        return p + Math.random() * 8 + 2;
      });
    }, 400);
  }, []);

  const stopProgressSimulation = useCallback(() => {
    if (progressRef.current) clearInterval(progressRef.current);
    setProgress(100);
  }, []);

  const convert = useCallback(
    async (file: File, sourceFormat: string, targetFormat: string) => {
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
            source_filename: file.name,
            source_format: sourceFormat.toLowerCase(),
            target_format: targetFormat.toLowerCase(),
            file_size_bytes: file.size,
            status: "pending",
          })
          .select("id")
          .single();

        if (insertError) throw new Error(insertError.message);

        setStatus("processing");
        startProgressSimulation();

        // Send to edge function
        const formData = new FormData();
        formData.append("file", file);
        formData.append("sourceFormat", sourceFormat.toLowerCase());
        formData.append("targetFormat", targetFormat.toLowerCase());
        formData.append("sessionId", sessionId);
        formData.append("conversionId", conversionRecord.id);

        const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/convert-file`,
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
          throw new Error(data.error || "Conversion failed");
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

  return { status, progress, result, error, convert, reset };
}
