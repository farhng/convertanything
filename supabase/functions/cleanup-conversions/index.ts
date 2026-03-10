import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/**
 * Cleanup edge function - deletes expired conversion files from storage.
 * Should be called periodically (e.g., via cron job or external scheduler).
 * Deletes files older than 1 hour.
 */

const MAX_AGE_MS = 60 * 60 * 1000; // 1 hour

serve(async (req) => {
  // Only allow POST with valid auth
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  // Verify this is called with service role or API key
  const authHeader = req.headers.get("authorization");
  const apikey = req.headers.get("apikey");
  if (!authHeader && !apikey) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const cutoffDate = new Date(Date.now() - MAX_AGE_MS).toISOString();

    // Find old completed/failed conversions
    const { data: oldConversions, error: queryError } = await supabase
      .from("conversions")
      .select("id, result_path, source_path")
      .lt("created_at", cutoffDate)
      .in("status", ["completed", "failed"])
      .limit(100);

    if (queryError) throw queryError;

    let deletedFiles = 0;
    let deletedRecords = 0;

    if (oldConversions && oldConversions.length > 0) {
      // Delete storage files
      const pathsToDelete: string[] = [];
      for (const conv of oldConversions) {
        if (conv.result_path) pathsToDelete.push(conv.result_path);
        if (conv.source_path) pathsToDelete.push(conv.source_path);
      }

      if (pathsToDelete.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("conversions")
          .remove(pathsToDelete);
        if (!storageError) deletedFiles = pathsToDelete.length;
      }

      // Delete conversion records
      const ids = oldConversions.map((c) => c.id);
      const { error: deleteError } = await supabase
        .from("conversions")
        .delete()
        .in("id", ids);
      if (!deleteError) deletedRecords = ids.length;
    }

    return new Response(
      JSON.stringify({
        success: true,
        deletedFiles,
        deletedRecords,
        checkedAt: new Date().toISOString(),
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Cleanup error:", error);
    return new Response(
      JSON.stringify({ error: "Cleanup failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
