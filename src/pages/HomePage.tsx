import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Upload, Shield, Zap, FileType, Sparkles, Music, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import FileUploadZone from "@/components/FileUploadZone";
import TrustBar from "@/components/TrustBar";
import FormatSelector from "@/components/FormatSelector";
import ConverterCard from "@/components/ConverterCard";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { converters, popularConverters, categoryLabels, type ConverterCategory } from "@/data/converters";
import { videoDownloadTools } from "@/data/videoDownloadTools";
import { useState } from "react";
import { AnimatePresence } from "framer-motion";

const features = [
  { icon: Zap, title: "Lightning Fast", desc: "Convert files in seconds with our optimized processing engine." },
  { icon: Shield, title: "Secure & Private", desc: "Files are encrypted and auto-deleted after 1 hour. Zero data retention." },
  { icon: FileType, title: "60+ Formats", desc: "Documents, images, videos, audio, data, archives, and PDF tools." },
  { icon: Upload, title: "100MB Uploads", desc: "Upload files up to 100MB with drag-and-drop or tap-to-upload." },
];

const faqs = [
  { q: "Is FileConvert free?", a: "Yes! Our free plan allows you to convert files with a generous daily limit. Upgrade to Pro for unlimited conversions." },
  { q: "Are my files secure?", a: "All uploads are encrypted via SSL and automatically deleted after 1 hour. We never share or store your files." },
  { q: "What file formats are supported?", a: "We support 60+ formats including PDF, DOCX, JPG, PNG, MP4, MP3, CSV, and many more." },
  { q: "What is the maximum file size?", a: "You can upload files up to 100MB." },
];

const HomePage = () => {
  const [file, setFile] = useState<File | null>(null);
  const popular = converters.filter(c => popularConverters.includes(c.slug));
  const categories = Object.keys(categoryLabels) as ConverterCategory[];
  const categoryCounts = categories.map(cat => ({
    key: cat,
    label: categoryLabels[cat],
    count: converters.filter(c => c.category === cat).length,
  }));

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="FileConvert — Free Online File Converter | 60+ Formats"
        description="Convert files online for free. PDF, DOCX, JPG, PNG, MP4, MP3, CSV and 60+ formats. Download YouTube, TikTok, Instagram videos. Fast, secure, no registration."
        canonical="/"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "FileConvert",
          url: "https://convertanything.lovable.app",
          description: "Free online file converter supporting 60+ formats. Convert documents, images, videos, audio and more.",
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-bg-subtle" />
        <div className="container relative mx-auto px-4 py-14 md:py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-3xl text-center"
          >
            <h1 className="font-display text-3xl font-bold leading-tight text-foreground sm:text-4xl md:text-6xl">
              Convert Any File,{" "}
              <span className="gradient-text">Instantly</span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground sm:text-lg">
              Free online file converter supporting 60+ formats. Fast, secure, and no registration required.
            </p>
          </motion.div>

          {/* Two-step upload flow */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mx-auto mt-8 max-w-2xl"
          >
            {/* Step indicators */}
            <div className="mb-4 flex items-center justify-center gap-3 text-xs font-medium text-muted-foreground">
              <div className={`flex items-center gap-1.5 ${!file ? "text-primary" : "text-accent"}`}>
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${!file ? "gradient-bg text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
                  {file ? "✓" : "1"}
                </span>
                Upload File
              </div>
              <div className="h-px w-6 bg-border" />
              <div className={`flex items-center gap-1.5 ${file ? "text-primary" : ""}`}>
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${file ? "gradient-bg text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  2
                </span>
                Choose Format
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
              <AnimatePresence mode="wait">
                {!file ? (
                  <motion.div key="step1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }}>
                    <FileUploadZone
                      onFileSelect={setFile}
                      selectedFile={file}
                      onClear={() => setFile(null)}
                    />
                  </motion.div>
                ) : (
                  <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                    {/* Show selected file mini bar */}
                    <div className="mb-4 flex items-center justify-between rounded-xl bg-secondary/60 px-4 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles className="h-4 w-4 text-primary shrink-0" />
                        <span className="text-sm font-medium text-foreground truncate">{file.name}</span>
                        <span className="text-xs text-muted-foreground shrink-0">
                          ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                        </span>
                      </div>
                      <button
                        onClick={() => setFile(null)}
                        className="text-xs text-primary hover:underline shrink-0 ml-2"
                      >
                        Change
                      </button>
                    </div>
                    <FormatSelector sourceFile={file} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Trust Bar */}
            <div className="mt-4">
              <TrustBar />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Popular Converters */}
      <section className="container mx-auto px-4 py-14">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Popular Converters</h2>
          <p className="mt-2 text-muted-foreground">Our most used conversion tools</p>
        </div>
        <div className="mx-auto grid max-w-4xl gap-3 grid-cols-2 sm:grid-cols-2 lg:grid-cols-4">
          {popular.map(c => (
            <ConverterCard key={c.slug} converter={c} />
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link to="/tools">
            <Button variant="hero-outline" size="lg">
              View All Converters <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Video Download Tools */}
      <section className="container mx-auto px-4 py-14">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Video Download Tools</h2>
          <p className="mt-2 text-muted-foreground">Download videos and extract audio from popular platforms</p>
        </div>
        <div className="mx-auto grid max-w-3xl gap-3 grid-cols-2 lg:grid-cols-4">
          {videoDownloadTools.map(t => (
            <Link
              key={t.slug}
              to={`/download/${t.slug}`}
              className="group flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 shadow-card transition-all hover:shadow-card-hover hover:border-primary/20 text-center"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-converter-video/10">
                {t.type === "audio" ? (
                  <Music className="h-5 w-5 text-converter-video" />
                ) : (
                  <Video className="h-5 w-5 text-converter-video" />
                )}
              </div>
              <span className="text-xs font-semibold text-foreground">{t.shortName}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-border bg-secondary/30">
        <div className="container mx-auto px-4 py-14">
          <div className="mb-10 text-center">
            <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Why FileConvert?</h2>
          </div>
          <div className="mx-auto grid max-w-4xl gap-4 grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="rounded-xl border border-border bg-card p-5 shadow-card text-center"
              >
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl gradient-bg-subtle">
                  <f.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-display text-sm font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container mx-auto px-4 py-14">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">All Categories</h2>
          <p className="mt-2 text-muted-foreground">Browse converters by file type</p>
        </div>
        <div className="mx-auto grid max-w-3xl gap-3 grid-cols-2 lg:grid-cols-3">
          {categoryCounts.map(cat => (
            <Link
              key={cat.key}
              to="/tools"
              className="flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-card transition-all hover:shadow-card-hover hover:border-primary/20"
            >
              <span className="font-semibold text-foreground text-sm">{cat.label}</span>
              <span className="text-xs text-muted-foreground">{cat.count} tools</span>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border bg-secondary/30">
        <div className="container mx-auto px-4 py-14">
          <div className="mb-10 text-center">
            <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Frequently Asked Questions</h2>
          </div>
          <div className="mx-auto max-w-2xl space-y-3">
            {faqs.map((faq, i) => (
              <details
                key={i}
                className="group rounded-xl border border-border bg-card p-4 shadow-card [&[open]]:shadow-card-hover"
              >
                <summary className="cursor-pointer font-semibold text-foreground text-sm list-none flex items-center justify-between">
                  {faq.q}
                  <span className="text-muted-foreground transition-transform group-open:rotate-45 text-lg">+</span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-14 text-center">
        <div className="mx-auto max-w-lg rounded-2xl gradient-bg p-8 sm:p-10">
          <h2 className="font-display text-2xl font-bold text-primary-foreground md:text-3xl">
            Ready to Convert?
          </h2>
          <p className="mt-3 text-primary-foreground/80 text-sm sm:text-base">
            Start converting your files for free — no signup required.
          </p>
          <Link to="/tools">
            <Button variant="outline" size="lg" className="mt-6 border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground">
              Get Started <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
