import { useParams, Link } from "react-router-dom";
import { useState } from "react";
import { ArrowRight, Check, Download, Loader2, ArrowLeft, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FileUploadZone from "@/components/FileUploadZone";
import ConverterCard from "@/components/ConverterCard";
import { getConverterBySlug, converters } from "@/data/converters";
import { useFileConversion } from "@/hooks/useFileConversion";

const ConverterPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const converter = getConverterBySlug(slug || "");
  const [file, setFile] = useState<File | null>(null);
  const { status, progress, result, error, convert, reset } = useFileConversion();

  if (!converter) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-24 text-center">
          <h1 className="font-display text-2xl font-bold text-foreground">Converter not found</h1>
          <Link to="/tools" className="mt-4 inline-block text-primary hover:underline">Browse all tools</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const handleConvert = () => {
    if (!file) return;
    convert(file, converter.from, converter.to);
  };

  const handleReset = () => {
    setFile(null);
    reset();
  };

  const handleDownload = () => {
    if (result?.downloadUrl) {
      const a = document.createElement("a");
      a.href = result.downloadUrl;
      a.download = result.filename;
      a.click();
    }
  };

  const related = converters
    .filter(c => c.category === converter.category && c.slug !== converter.slug)
    .slice(0, 4);

  const faqs = [
    { q: `How do I convert ${converter.from} to ${converter.to}?`, a: `Upload your ${converter.from} file, click "Convert", and download the ${converter.to} result. It's that simple.` },
    { q: `Is it free to convert ${converter.from} to ${converter.to}?`, a: "Yes, our basic conversion is completely free with no registration required." },
    { q: "Is my file secure?", a: "All files are encrypted during transfer and automatically deleted after 24 hours." },
    { q: "What is the maximum file size?", a: "Free users can upload files up to 100MB." },
  ];

  const isProcessing = status === "uploading" || status === "processing";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-2xl">
          <Link to="/tools" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-6">
            <ArrowLeft className="h-3.5 w-3.5" /> All Tools
          </Link>

          <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
            {converter.from} to {converter.to} Converter
          </h1>
          <p className="mt-3 text-muted-foreground">{converter.description}</p>

          {/* Converter UI */}
          <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-card">
            <AnimatePresence mode="wait">
              {status === "idle" && (
                <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <FileUploadZone
                    onFileSelect={setFile}
                    selectedFile={file}
                    onClear={() => setFile(null)}
                    acceptedFormats={`.${converter.from.toLowerCase()}`}
                  />
                  {file && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
                      <Button variant="hero" size="lg" className="w-full" onClick={handleConvert}>
                        Convert to {converter.to} <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {isProcessing && (
                <motion.div key="converting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-10 text-center">
                  <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
                  <p className="mt-4 font-semibold text-foreground">
                    {status === "uploading" ? "Uploading your file..." : "Converting your file..."}
                  </p>
                  <div className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-secondary">
                    <motion.div
                      className="h-full gradient-bg rounded-full"
                      animate={{ width: `${Math.min(progress, 100)}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{Math.min(Math.round(progress), 100)}%</p>
                </motion.div>
              )}

              {status === "completed" && result && (
                <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-10 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
                    <Check className="h-8 w-8 text-accent" />
                  </div>
                  <p className="mt-4 font-display text-xl font-bold text-foreground">Conversion Complete!</p>
                  <p className="mt-1 text-sm text-muted-foreground">Your {converter.to} file is ready to download.</p>
                  <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                    <Button variant="hero" size="lg" onClick={handleDownload}>
                      <Download className="mr-2 h-4 w-4" /> Download {converter.to}
                    </Button>
                    <Button variant="outline" onClick={handleReset}>Convert Another File</Button>
                  </div>
                </motion.div>
              )}

              {status === "failed" && (
                <motion.div key="error" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-10 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                    <AlertCircle className="h-8 w-8 text-destructive" />
                  </div>
                  <p className="mt-4 font-display text-xl font-bold text-foreground">Conversion Failed</p>
                  <p className="mt-1 text-sm text-muted-foreground">{error || "Something went wrong. Please try again."}</p>
                  <Button variant="outline" className="mt-6" onClick={handleReset}>Try Again</Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Instructions */}
          <div className="mt-10">
            <h2 className="font-display text-xl font-bold text-foreground">How to Convert {converter.from} to {converter.to}</h2>
            <ol className="mt-4 space-y-3">
              {[
                `Upload your ${converter.from} file using drag-and-drop or click to browse.`,
                `Click "Convert to ${converter.to}" to start the conversion.`,
                `Download your converted ${converter.to} file once processing is complete.`,
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-muted-foreground">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full gradient-bg text-xs font-bold text-primary-foreground">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          {/* FAQ */}
          <div className="mt-10">
            <h2 className="font-display text-xl font-bold text-foreground">FAQ</h2>
            <div className="mt-4 space-y-3">
              {faqs.map((faq, i) => (
                <details key={i} className="group rounded-xl border border-border bg-card p-4 shadow-card">
                  <summary className="cursor-pointer font-semibold text-foreground text-sm list-none flex items-center justify-between">
                    {faq.q}
                    <span className="text-muted-foreground transition-transform group-open:rotate-45 text-lg">+</span>
                  </summary>
                  <p className="mt-3 text-sm text-muted-foreground">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>

          {/* Related */}
          {related.length > 0 && (
            <div className="mt-10">
              <h2 className="font-display text-xl font-bold text-foreground">Related Converters</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {related.map(c => (
                  <ConverterCard key={c.slug} converter={c} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ConverterPage;
