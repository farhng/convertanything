import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowRight, Check, Download, Loader2, ArrowLeft, AlertCircle, XCircle, RotateCcw, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FileUploadZone from "@/components/FileUploadZone";
import TrustBar from "@/components/TrustBar";
import ConverterCard from "@/components/ConverterCard";
import SEOHead from "@/components/SEOHead";
import { getConverterBySlug, converters } from "@/data/converters";
import { useFileConversion } from "@/hooks/useFileConversion";

const ConverterPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const converter = getConverterBySlug(slug || "");
  const [file, setFile] = useState<File | null>(null);
  const { status, progress, result, error, convert, reset } = useFileConversion();
  const [elapsed, setElapsed] = useState(0);

  // Timer for processing state
  useEffect(() => {
    if (status === "uploading" || status === "processing") {
      setElapsed(0);
      const timer = setInterval(() => setElapsed(e => e + 1), 1000);
      return () => clearInterval(timer);
    }
  }, [status]);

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

  const handleCancel = () => {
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
    { q: "Is my file secure?", a: "All files are encrypted during transfer via SSL and automatically deleted after 1 hour." },
    { q: "What is the maximum file size?", a: "You can upload files up to 100MB." },
  ];

  const isProcessing = status === "uploading" || status === "processing";
  const estimatedTotal = Math.max(30, Math.ceil((file?.size || 0) / (1024 * 1024) * 2));
  const timeRemaining = Math.max(0, estimatedTotal - elapsed);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={converter.title}
        description={converter.metaDescription}
        canonical={`/convert/${converter.slug}`}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: `${converter.from} to ${converter.to} Converter`,
          description: converter.metaDescription,
          url: `https://convertanything.lovable.app/convert/${converter.slug}`,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />
      <Navbar />

      <div className="container mx-auto px-4 py-10 md:py-12">
        <div className="mx-auto max-w-2xl">
          <Link to="/tools" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-5 transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" /> All Tools
          </Link>

          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl md:text-4xl">
            {converter.from} to {converter.to} Converter
          </h1>
          <p className="mt-2 text-muted-foreground text-sm sm:text-base">{converter.description}</p>

          {/* Converter UI */}
          <div className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
            <AnimatePresence mode="wait">
              {status === "idle" && (
                <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <FileUploadZone
                    onFileSelect={setFile}
                    selectedFile={file}
                    onClear={() => setFile(null)}
                    acceptedFormats={`.${converter.from.toLowerCase()}`}
                    compact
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
                <motion.div key="converting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-8 sm:py-10">
                  <div className="flex flex-col items-center text-center">
                    {/* Animated spinner */}
                    <div className="relative">
                      <Loader2 className="h-12 w-12 animate-spin text-primary" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-[10px] font-bold text-primary">{Math.min(Math.round(progress), 99)}%</span>
                      </div>
                    </div>

                    <p className="mt-4 font-semibold text-foreground text-sm sm:text-base">
                      {status === "uploading" ? "Uploading your file..." : "Converting your file..."}
                    </p>

                    {/* Progress bar */}
                    <div className="mt-4 w-full max-w-sm">
                      <div className="h-2 overflow-hidden rounded-full bg-secondary">
                        <motion.div
                          className="h-full gradient-bg rounded-full"
                          animate={{ width: `${Math.min(progress, 100)}%` }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          ~{timeRemaining}s remaining
                        </div>
                        <span>{Math.min(Math.round(progress), 99)}%</span>
                      </div>
                    </div>

                    {/* Cancel button */}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-4 text-muted-foreground hover:text-destructive"
                      onClick={handleCancel}
                    >
                      <XCircle className="mr-1.5 h-3.5 w-3.5" /> Cancel
                    </Button>
                  </div>
                </motion.div>
              )}

              {status === "completed" && result && (
                <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-8 sm:py-10 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/10">
                    <Check className="h-7 w-7 text-accent" />
                  </div>
                  <p className="mt-4 font-display text-lg font-bold text-foreground sm:text-xl">Conversion Complete!</p>
                  <p className="mt-1 text-sm text-muted-foreground">Your {converter.to} file is ready to download.</p>
                  <div className="mt-5 flex flex-col items-center gap-2.5 sm:flex-row sm:justify-center">
                    <Button variant="hero" size="lg" onClick={handleDownload}>
                      <Download className="mr-2 h-4 w-4" /> Download {converter.to}
                    </Button>
                    <Button variant="outline" onClick={handleReset}>
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Convert Another
                    </Button>
                  </div>
                </motion.div>
              )}

              {status === "failed" && (
                <motion.div key="error" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-8 sm:py-10 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
                    <AlertCircle className="h-7 w-7 text-destructive" />
                  </div>
                  <p className="mt-4 font-display text-lg font-bold text-foreground sm:text-xl">Conversion Failed</p>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                    {error || "Something went wrong. Please check your file and try again."}
                  </p>
                  <div className="mt-5 flex flex-col items-center gap-2.5 sm:flex-row sm:justify-center">
                    <Button variant="hero" onClick={handleReset}>
                      <RotateCcw className="mr-1.5 h-4 w-4" /> Try Again
                    </Button>
                    <Link to="/tools">
                      <Button variant="outline">Browse Other Tools</Button>
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Trust Bar */}
          <div className="mt-4">
            <TrustBar />
          </div>

          {/* Instructions */}
          <div className="mt-10">
            <h2 className="font-display text-lg font-bold text-foreground sm:text-xl">How to Convert {converter.from} to {converter.to}</h2>
            <ol className="mt-4 space-y-3">
              {[
                `Upload your ${converter.from} file using drag-and-drop or tap to browse.`,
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
            <h2 className="font-display text-lg font-bold text-foreground sm:text-xl">FAQ</h2>
            <div className="mt-4 space-y-2.5">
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
              <h2 className="font-display text-lg font-bold text-foreground sm:text-xl">Related Converters</h2>
              <div className="mt-4 grid gap-3 grid-cols-2">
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
