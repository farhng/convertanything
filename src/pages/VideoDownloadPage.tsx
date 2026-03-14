import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowLeft, Download, Loader2, AlertCircle, XCircle, RotateCcw, Clock, Music, Video, Link2, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TrustBar from "@/components/TrustBar";
import SEOHead from "@/components/SEOHead";
import { getVideoDownloadToolBySlug, videoDownloadTools } from "@/data/videoDownloadTools";
import { useVideoDownload } from "@/hooks/useVideoDownload";

const VideoDownloadPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const tool = getVideoDownloadToolBySlug(slug || "");
  const [url, setUrl] = useState("");
  const [quality, setQuality] = useState(tool?.qualityOptions?.[1]?.value || tool?.qualityOptions?.[0]?.value || "best");
  const [urlError, setUrlError] = useState<string | null>(null);
  const { status, progress, videoInfo, result, error, fetchInfo, download, reset } = useVideoDownload();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (status === "processing") {
      setElapsed(0);
      const timer = setInterval(() => setElapsed(e => e + 1), 1000);
      return () => clearInterval(timer);
    }
  }, [status]);

  if (!tool) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-24 text-center">
          <h1 className="font-display text-2xl font-bold text-foreground">Tool not found</h1>
          <Link to="/tools" className="mt-4 inline-block text-primary hover:underline">Browse all tools</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const validateUrl = (input: string): boolean => {
    if (!input.trim()) {
      setUrlError("Please enter a URL");
      return false;
    }
    // Basic URL check + platform-specific pattern
    try {
      new URL(input);
    } catch {
      setUrlError("Please enter a valid URL");
      return false;
    }
    if (!tool.urlPattern.test(input.trim())) {
      setUrlError(`Please enter a valid ${tool.name.split(" ")[0]} URL`);
      return false;
    }
    setUrlError(null);
    return true;
  };

  const handleFetchInfo = async () => {
    if (!validateUrl(url)) return;
    await fetchInfo(url.trim(), tool.id);
  };

  const handleDownload = async () => {
    if (!validateUrl(url)) return;
    await download(url.trim(), tool.id, quality);
  };

  const handleSaveFile = () => {
    if (result?.downloadUrl) {
      const a = document.createElement("a");
      a.href = result.downloadUrl;
      a.download = result.filename;
      a.click();
    }
  };

  const handleReset = () => {
    setUrl("");
    setUrlError(null);
    reset();
  };

  const isAudioTool = tool.type === "audio";
  const ToolIcon = isAudioTool ? Music : Video;
  const estimatedTotal = isAudioTool ? 45 : 30;
  const timeRemaining = Math.max(0, estimatedTotal - elapsed);

  const relatedTools = videoDownloadTools.filter(t => t.id !== tool.id).slice(0, 3);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={`${tool.name} — Free Online`}
        description={tool.metaDescription}
        canonical={`/download/${tool.slug}`}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: tool.name,
          description: tool.metaDescription,
          url: `https://convertanything.lovable.app/download/${tool.slug}`,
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

          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-bg">
              <ToolIcon className="h-5 w-5 text-primary-foreground" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
              {tool.name}
            </h1>
          </div>
          <p className="text-muted-foreground text-sm sm:text-base">{tool.description}</p>

          {/* Main Card */}
          <div className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
            <AnimatePresence mode="wait">
              {(status === "idle" || status === "fetching-info") && !result && (
                <motion.div key="input" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {/* URL Input */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground flex items-center gap-2">
                      <Link2 className="h-4 w-4 text-primary" />
                      Paste video URL
                    </label>
                    <div className="flex gap-2">
                      <Input
                        placeholder={tool.urlPlaceholder}
                        value={url}
                        onChange={(e) => {
                          setUrl(e.target.value);
                          if (urlError) setUrlError(null);
                        }}
                        className={urlError ? "border-destructive" : ""}
                      />
                      {!videoInfo && (
                        <Button
                          variant="outline"
                          onClick={handleFetchInfo}
                          disabled={status === "fetching-info" || !url.trim()}
                          className="shrink-0"
                        >
                          {status === "fetching-info" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Preview"}
                        </Button>
                      )}
                    </div>
                    {urlError && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> {urlError}
                      </p>
                    )}
                  </div>

                  {/* Video Preview */}
                  {videoInfo && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 flex gap-3 rounded-xl bg-secondary/60 p-3"
                    >
                      {videoInfo.thumbnail && (
                        <img
                          src={videoInfo.thumbnail}
                          alt={videoInfo.title}
                          className="h-16 w-24 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{videoInfo.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Duration: {Math.floor(videoInfo.duration / 60)}:{String(videoInfo.duration % 60).padStart(2, "0")}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Quality Selector */}
                  {tool.qualityOptions && (
                    <div className="mt-4">
                      <label className="text-sm font-medium text-foreground mb-2 block">
                        {isAudioTool ? "Audio Quality" : "Video Quality"}
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {tool.qualityOptions.map(opt => (
                          <button
                            key={opt.value}
                            onClick={() => setQuality(opt.value)}
                            className={`rounded-lg border px-3 py-2.5 text-xs font-medium transition-all ${
                              quality === opt.value
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border bg-card text-muted-foreground hover:border-primary/30"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Download Button */}
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
                    <Button
                      variant="hero"
                      size="lg"
                      className="w-full"
                      onClick={handleDownload}
                      disabled={!url.trim()}
                    >
                      {isAudioTool ? "Convert to MP3" : "Download Video"}
                      <Download className="ml-2 h-4 w-4" />
                    </Button>
                  </motion.div>
                </motion.div>
              )}

              {status === "processing" && (
                <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-8 sm:py-10">
                  <div className="flex flex-col items-center text-center">
                    <div className="relative">
                      <Loader2 className="h-12 w-12 animate-spin text-primary" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-[10px] font-bold text-primary">{Math.min(Math.round(progress), 99)}%</span>
                      </div>
                    </div>
                    <p className="mt-4 font-semibold text-foreground text-sm sm:text-base">
                      {isAudioTool ? "Extracting audio..." : "Downloading video..."}
                    </p>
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
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-4 text-muted-foreground hover:text-destructive"
                      onClick={handleReset}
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
                  <p className="mt-4 font-display text-lg font-bold text-foreground sm:text-xl">
                    {isAudioTool ? "MP3 Ready!" : "Video Ready!"}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {result.filename}
                  </p>
                  <div className="mt-5 flex flex-col items-center gap-2.5 sm:flex-row sm:justify-center">
                    <Button variant="hero" size="lg" onClick={handleSaveFile}>
                      <Download className="mr-2 h-4 w-4" /> Download {isAudioTool ? "MP3" : "MP4"}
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
                  <p className="mt-4 font-display text-lg font-bold text-foreground sm:text-xl">
                    {isAudioTool ? "Conversion Failed" : "Download Failed"}
                  </p>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                    {error || "Something went wrong. Please check the URL and try again."}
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

          <div className="mt-4">
            <TrustBar />
          </div>

          {/* How To */}
          <div className="mt-10">
            <h2 className="font-display text-lg font-bold text-foreground sm:text-xl">
              How to Use {tool.name}
            </h2>
            <ol className="mt-4 space-y-3">
              {tool.howTo.map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-muted-foreground">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full gradient-bg text-xs font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          {/* FAQ */}
          <div className="mt-10">
            <h2 className="font-display text-lg font-bold text-foreground sm:text-xl">FAQ</h2>
            <div className="mt-4 space-y-2.5">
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

          {/* Related Tools */}
          {relatedTools.length > 0 && (
            <div className="mt-10">
              <h2 className="font-display text-lg font-bold text-foreground sm:text-xl">Related Tools</h2>
              <div className="mt-4 grid gap-3 grid-cols-1 sm:grid-cols-3">
                {relatedTools.map(t => (
                  <Link
                    key={t.slug}
                    to={`/download/${t.slug}`}
                    className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-card transition-all hover:shadow-card-hover hover:border-primary/20"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                      {t.type === "audio" ? <Music className="h-4 w-4 text-primary" /> : <Video className="h-4 w-4 text-primary" />}
                    </div>
                    <span className="text-sm font-medium text-foreground">{t.shortName}</span>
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

export default VideoDownloadPage;
