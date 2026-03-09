import { useCallback, useState } from "react";
import { Upload, File, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface FileUploadZoneProps {
  acceptedFormats?: string;
  maxSizeMB?: number;
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  onClear: () => void;
}

const FileUploadZone = ({
  acceptedFormats,
  maxSizeMB = 100,
  onFileSelect,
  selectedFile,
  onClear,
}: FileUploadZoneProps) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && file.size <= maxSizeMB * 1024 * 1024) {
        onFileSelect(file);
      }
    },
    [maxSizeMB, onFileSelect]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size <= maxSizeMB * 1024 * 1024) {
      onFileSelect(file);
    }
    e.target.value = "";
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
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
            className="flex items-center justify-between gap-4 p-6"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <File className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground text-sm">{selectedFile.name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
              </div>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onClear(); }}
              className="rounded-full p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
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
            className="flex cursor-pointer flex-col items-center gap-4 p-10 md:p-14"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-bg-subtle">
              <Upload className="h-7 w-7 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-base font-semibold text-foreground">
                Drop your file here or <span className="text-primary">browse</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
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
  );
};

export default FileUploadZone;
