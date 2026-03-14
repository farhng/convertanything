import { useParams, Link } from "react-router-dom";
import { useState } from "react";
import { ArrowRight, Check, Download, Loader2, ArrowLeft, AlertCircle, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FileUploadZone from "@/components/FileUploadZone";
import MultiFileUpload from "@/components/pdf/MultiFileUpload";
import SEOHead from "@/components/SEOHead";
import { getPdfToolBySlug, pdfTools, pdfToolCategoryLabels, type PdfToolOption } from "@/data/pdfTools";
import { usePdfTool } from "@/hooks/usePdfTool";

const PdfToolPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const tool = getPdfToolBySlug(slug || "");
  const [singleFile, setSingleFile] = useState<File | null>(null);
  const [multiFiles, setMultiFiles] = useState<File[]>([]);
  const [options, setOptions] = useState<Record<string, string | number>>({});
  const { status, progress, result, error, execute, reset } = usePdfTool();

  if (!tool) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-24 text-center">
          <h1 className="font-display text-2xl font-bold text-foreground">Tool not found</h1>
          <Link to="/pdf-tools" className="mt-4 inline-block text-primary hover:underline">Browse PDF Tools</Link>
        </div>
        <Footer />
      </div>
    );
  }

  // Initialize default options
  const getOptionValue = (opt: PdfToolOption) => {
    if (options[opt.id] !== undefined) return options[opt.id];
    return opt.defaultValue ?? "";
  };

  const setOption = (id: string, value: string | number) => {
    setOptions((prev) => ({ ...prev, [id]: value }));
  };

  const handleExecute = () => {
    const files = tool.acceptMultipleFiles ? multiFiles : singleFile ? [singleFile] : [];
    if (files.length === 0) return;

    // Build final options with defaults
    const finalOptions: Record<string, string | number> = {};
    for (const opt of tool.options) {
      finalOptions[opt.id] = options[opt.id] ?? opt.defaultValue ?? "";
    }

    execute(tool.id, files, finalOptions);
  };

  const handleReset = () => {
    setSingleFile(null);
    setMultiFiles([]);
    setOptions({});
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

  const hasFiles = tool.acceptMultipleFiles
    ? multiFiles.length >= (tool.id === "merge-pdf" ? 2 : 1)
    : !!singleFile;

  const isProcessing = status === "uploading" || status === "processing";

  const related = pdfTools
    .filter((t) => t.category === tool.category && t.slug !== tool.slug && !t.comingSoon)
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool.name,
    description: tool.metaDescription,
    url: `https://convertanything.lovable.app/pdf/${tool.slug}`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={`${tool.name} Online Free`}
        description={tool.metaDescription}
        canonical={`/pdf/${tool.slug}`}
        jsonLd={jsonLd}
      />
      <Navbar />

      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-2xl">
          <Link to="/pdf-tools" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-6">
            <ArrowLeft className="h-3.5 w-3.5" /> PDF Tools
          </Link>

          <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">{tool.name}</h1>
          <p className="mt-3 text-muted-foreground">{tool.description}</p>

          {tool.comingSoon ? (
            <div className="mt-8 rounded-2xl border border-border bg-card p-10 shadow-card text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Clock className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="mt-4 font-display text-xl font-bold text-foreground">Coming Soon</p>
              <p className="mt-2 text-sm text-muted-foreground">
                This tool is under development and will be available shortly.
              </p>
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-card">
              <AnimatePresence mode="wait">
                {status === "idle" && (
                  <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
                    {/* File upload */}
                    {tool.acceptMultipleFiles ? (
                      <MultiFileUpload
                        acceptedFormats={tool.acceptedFormats}
                        maxFiles={tool.maxFiles}
                        files={multiFiles}
                        onFilesChange={setMultiFiles}
                      />
                    ) : (
                      <FileUploadZone
                        onFileSelect={setSingleFile}
                        selectedFile={singleFile}
                        onClear={() => setSingleFile(null)}
                        acceptedFormats={tool.acceptedFormats}
                      />
                    )}

                    {/* Tool options */}
                    {tool.options.length > 0 && hasFiles && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 rounded-xl border border-border bg-secondary/30 p-4">
                        <p className="text-sm font-semibold text-foreground">Options</p>
                        {tool.options.map((opt) => (
                          <div key={opt.id} className="space-y-1.5">
                            <Label htmlFor={opt.id} className="text-sm">{opt.label}</Label>
                            {opt.type === "select" && opt.options && (
                              <Select
                                value={String(getOptionValue(opt))}
                                onValueChange={(v) => setOption(opt.id, v)}
                              >
                                <SelectTrigger id={opt.id}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {opt.options.map((o) => (
                                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                            {(opt.type === "text" || opt.type === "password") && (
                              <Input
                                id={opt.id}
                                type={opt.type === "password" ? "password" : "text"}
                                placeholder={opt.placeholder}
                                value={String(getOptionValue(opt))}
                                onChange={(e) => setOption(opt.id, e.target.value)}
                              />
                            )}
                            {opt.type === "number" && (
                              <Input
                                id={opt.id}
                                type="number"
                                min={opt.min}
                                max={opt.max}
                                step={opt.step}
                                value={Number(getOptionValue(opt))}
                                onChange={(e) => setOption(opt.id, parseInt(e.target.value) || 0)}
                              />
                            )}
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {/* Execute button */}
                    {hasFiles && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                        <Button variant="hero" size="lg" className="w-full" onClick={handleExecute}>
                          {tool.name} <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </motion.div>
                    )}
                  </motion.div>
                )}

                {isProcessing && (
                  <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-10 text-center">
                    <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
                    <p className="mt-4 font-semibold text-foreground">
                      {status === "uploading" ? "Uploading your file..." : "Processing..."}
                    </p>
                    <div className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-secondary">
                      <motion.div className="h-full gradient-bg rounded-full" animate={{ width: `${Math.min(progress, 100)}%` }} transition={{ duration: 0.3 }} />
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{Math.min(Math.round(progress), 100)}%</p>
                  </motion.div>
                )}

                {status === "completed" && result && (
                  <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-10 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
                      <Check className="h-8 w-8 text-accent" />
                    </div>
                    <p className="mt-4 font-display text-xl font-bold text-foreground">Done!</p>
                    <p className="mt-1 text-sm text-muted-foreground">Your file is ready to download.</p>
                    <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                      <Button variant="hero" size="lg" onClick={handleDownload}>
                        <Download className="mr-2 h-4 w-4" /> Download
                      </Button>
                      <Button variant="outline" onClick={handleReset}>Process Another File</Button>
                    </div>
                  </motion.div>
                )}

                {status === "failed" && (
                  <motion.div key="error" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-10 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                      <AlertCircle className="h-8 w-8 text-destructive" />
                    </div>
                    <p className="mt-4 font-display text-xl font-bold text-foreground">Processing Failed</p>
                    <p className="mt-1 text-sm text-muted-foreground">{error || "Something went wrong."}</p>
                    <Button variant="outline" className="mt-6" onClick={handleReset}>Try Again</Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* How to */}
          <div className="mt-10">
            <h2 className="font-display text-xl font-bold text-foreground">How to {tool.name}</h2>
            <ol className="mt-4 space-y-3">
              {tool.howTo.map((step, i) => (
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
              {tool.faqs.map((faq, i) => (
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

          {/* Related tools */}
          {related.length > 0 && (
            <div className="mt-10">
              <h2 className="font-display text-xl font-bold text-foreground">Related PDF Tools</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {related.map((t) => (
                  <Link
                    key={t.slug}
                    to={`/pdf/${t.slug}`}
                    className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-card transition-all hover:shadow-card-hover hover:border-primary/20"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">{t.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{t.shortDescription}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-1" />
                  </Link>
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

export default PdfToolPage;
