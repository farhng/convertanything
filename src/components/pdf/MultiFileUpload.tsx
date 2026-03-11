import { useCallback, useState } from "react";
import { Upload, File as FileIcon, X, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import { cn } from "@/lib/utils";

interface MultiFileUploadProps {
  acceptedFormats: string;
  maxFiles: number;
  maxSizeMB?: number;
  files: File[];
  onFilesChange: (files: File[]) => void;
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};

const MultiFileUpload = ({
  acceptedFormats,
  maxFiles,
  maxSizeMB = 100,
  files,
  onFilesChange,
}: MultiFileUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);

  const addFiles = useCallback(
    (newFiles: FileList | File[]) => {
      const valid = Array.from(newFiles).filter(
        (f) => f.size <= maxSizeMB * 1024 * 1024
      );
      const combined = [...files, ...valid].slice(0, maxFiles);
      onFilesChange(combined);
    },
    [files, maxFiles, maxSizeMB, onFilesChange]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      addFiles(e.dataTransfer.files);
    },
    [addFiles]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(e.target.files);
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  // For reorder we need stable keys
  const fileKeys = files.map((f, i) => `${f.name}-${f.size}-${i}`);

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer",
          isDragging
            ? "border-primary bg-primary/5 shadow-upload scale-[1.01]"
            : files.length > 0
            ? "border-primary/30 bg-primary/5"
            : "border-border hover:border-primary/40 hover:bg-primary/5"
        )}
      >
        <label className="flex cursor-pointer flex-col items-center gap-3 p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl gradient-bg-subtle">
            <Upload className="h-6 w-6 text-primary" />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-foreground">
              Drop files here or <span className="text-primary">browse</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {acceptedFormats} · Max {maxSizeMB}MB · Up to {maxFiles} files
            </p>
          </div>
          <input
            type="file"
            className="hidden"
            accept={acceptedFormats}
            multiple={maxFiles > 1}
            onChange={handleFileInput}
          />
        </label>
      </div>

      {/* File list */}
      <AnimatePresence>
        {files.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            {files.map((file, index) => (
              <motion.div
                key={fileKeys[index]}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-card"
              >
                {maxFiles > 1 && (
                  <GripVertical className="h-4 w-4 text-muted-foreground shrink-0 cursor-grab" />
                )}
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                  <FileIcon className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                </div>
                <button
                  onClick={() => removeFile(index)}
                  className="rounded-full p-1 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ))}
            <p className="text-xs text-muted-foreground text-center">
              {files.length}/{maxFiles} files added
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MultiFileUpload;
