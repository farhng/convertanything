import { useCallback, useState } from "react";
import { Upload, File, X, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface FileUploadZoneProps {
  acceptedFormats?: string;
  maxSizeMB?: number;
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  onClear: () => void;
  compact?: boolean;
}

const FileUploadZone = ({
  acceptedFormats,
  maxSizeMB = 100,
  onFileSelect,
  selectedFile,
  onClear,
  compact = false,
}: FileUploadZoneProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateFile = useCallback(
    (file: File): string | null => {
      if (file.size > maxSizeMB * 1024 * 1024) {
        return `File is too large. Maximum size is ${maxSizeMB}MB.`;
      }
      if (acceptedFormats) {
        const allowed = acceptedFormats.split(",").map(f => f.trim().toLowerCase());
        const ext = "." + file.name.split(".").pop()?.toLowerCase();
        if (!allowed.includes(ext)) {
          return `Unsupported format. Accepted: ${acceptedFormats}`;
        }
      }
      return null;
    },
    [maxSizeMB, acceptedFormats]
  );

  const handleFile = useCallback(
    (file: File) => {
      const err = validateFile(file);
      if (err) {
        setError(err);
        return;
      }
      setError(null);
      onFileSelect(file);
    },
    [validateFile, onFileSelect]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer",
          isDragging
            ? "border-primary bg-primary/5 shadow-upload scale-[1.01]"
            : selectedFile
            ? "border-primary/30 bg-primary/5"
            : "border-border hover:border-primary/40 hover:bg-primary/5"
        )}
      >
        <AnimatePresence mode="wait">
          {selectedFile ? (
            <motion.div
              key="file"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center justify-between gap-4 p-5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <File className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-foreground text-sm truncate">{selectedFile.name}</p>
                  <p className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
                </div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setError(null); onClear(); }}
                className="shrink-0 rounded-full p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                aria-label="Remove file"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ) : (
            <motion.label
              key="upload"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-3",
                compact ? "p-6 md:p-8" : "p-8 md:p-14"
              )}
            >
              <div className={cn(
                "flex items-center justify-center rounded-2xl gradient-bg-subtle",
                compact ? "h-12 w-12" : "h-16 w-16"
              )}>
                <Upload className={cn("text-primary", compact ? "h-5 w-5" : "h-7 w-7")} />
              </div>
              <div className="text-center">
                <p className={cn("font-semibold text-foreground", compact ? "text-sm" : "text-base")}>
                  <span className="hidden md:inline">Drop your file here or </span>
                  <span className="md:hidden">Tap to </span>
                  <span className="text-primary">browse</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {acceptedFormats ? `Accepts ${acceptedFormats}` : "All file formats supported"} · Max {maxSizeMB}MB
                </p>
              </div>
              <input
                type="file"
                className="hidden"
                accept={acceptedFormats}
                onChange={handleFileInput}
              />
            </motion.label>
          )}
        </AnimatePresence>
      </div>

      {/* Error message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
            <p className="text-sm text-destructive">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FileUploadZone;
