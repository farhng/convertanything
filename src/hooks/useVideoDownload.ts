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

export type DownloadStatus = "idle" | "fetching-info" | "processing" | "completed" | "failed";

interface VideoInfo {
  title: string;
  duration: number;
  thumbnail: string;
}

interface DownloadResult {
  downloadUrl: string;
  filename: string;
}

export function useVideoDownload() {
  const [status, setStatus] = useState<DownloadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [result, setResult] = useState<DownloadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval>>();

  const startProgressSimulation = useCallback(() => {
    setProgress(0);
    progressRef.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 90) return 90;
        return p + Math.random() * 5 + 1;
      });
    }, 600);
  }, []);

  const stopProgressSimulation = useCallback(() => {
    if (progressRef.current) clearInterval(progressRef.current);
    setProgress(100);
  }, []);

  const fetchInfo = useCallback(async (url: string, toolId: string) => {
    setStatus("fetching-info");
    setError(null);
    setVideoInfo(null);
    setResult(null);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const response = await fetch(`${supabaseUrl}/functions/v1/convert-file`, {
        method: "POST",
        headers: {
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "video-info",
          url,
          toolId,
          sessionId: getSessionId(),
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to fetch video info");

      setVideoInfo({
        title: data.title,
        duration: data.duration,
        thumbnail: data.thumbnail,
      });
      setStatus("idle");
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch video information");
      setStatus("failed");
      return null;
    }
  }, []);

  const download = useCallback(async (url: string, toolId: string, quality: string) => {
    setStatus("processing");
    setError(null);
    setResult(null);
    const sessionId = getSessionId();

    try {
      startProgressSimulation();

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const response = await fetch(`${supabaseUrl}/functions/v1/convert-file`, {
        method: "POST",
        headers: {
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "video-download",
          url,
          toolId,
          quality,
          sessionId,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Download failed");

      stopProgressSimulation();
      setResult({
        downloadUrl: data.downloadUrl,
        filename: data.filename,
      });
      setStatus("completed");
    } catch (err) {
      stopProgressSimulation();
      setError(err instanceof Error ? err.message : "Download failed");
      setStatus("failed");
    }
  }, [startProgressSimulation, stopProgressSimulation]);

  const reset = useCallback(() => {
    setStatus("idle");
    setProgress(0);
    setVideoInfo(null);
    setResult(null);
    setError(null);
  }, []);

  return { status, progress, videoInfo, result, error, fetchInfo, download, reset };
}
