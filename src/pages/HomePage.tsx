import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Upload, Shield, Zap, FileType } from "lucide-react";
import { Button } from "@/components/ui/button";
import FileUploadZone from "@/components/FileUploadZone";
import ConverterCard from "@/components/ConverterCard";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { converters, popularConverters, categoryLabels, type ConverterCategory } from "@/data/converters";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const features = [
  { icon: Zap, title: "Lightning Fast", desc: "Convert files in seconds with our optimized processing engine." },
  { icon: Shield, title: "Secure & Private", desc: "Files are encrypted and auto-deleted after 24 hours." },
  { icon: FileType, title: "60+ Formats", desc: "Documents, images, videos, audio, data, archives, and PDF tools." },
  { icon: Upload, title: "100MB Uploads", desc: "Upload files up to 100MB with drag-and-drop support." },
];

const faqs = [
  { q: "Is FileConvert free?", a: "Yes! Our free plan allows you to convert files with a generous daily limit. Upgrade to Pro for unlimited conversions." },
  { q: "Are my files secure?", a: "All uploads are encrypted and automatically deleted after 24 hours. We never share your files." },
  { q: "What file formats are supported?", a: "We support 40+ formats including PDF, DOCX, JPG, PNG, MP4, MP3, CSV, and many more." },
  { q: "What is the maximum file size?", a: "Free users can upload files up to 100MB. Pro users get even larger limits." },
];

const HomePage = () => {
  const [file, setFile] = useState<File | null>(null);
  const navigate = useNavigate();
  const popular = converters.filter(c => popularConverters.includes(c.slug));

  const categories = Object.keys(categoryLabels) as ConverterCategory[];
  const categoryCounts = categories.map(cat => ({
    key: cat,
    label: categoryLabels[cat],
    count: converters.filter(c => c.category === cat).length,
  }));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-bg-subtle" />
        <div className="container relative mx-auto px-4 py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-3xl text-center"
          >
            <h1 className="font-display text-4xl font-bold leading-tight text-foreground md:text-6xl">
              Convert Any File,{" "}
              <span className="gradient-text">Instantly</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              Free online file converter supporting 40+ formats. Fast, secure, and no registration required.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mx-auto mt-10 max-w-2xl"
          >
            <FileUploadZone
              onFileSelect={setFile}
              selectedFile={file}
              onClear={() => setFile(null)}
            />
            {file && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-4 flex justify-center"
              >
                <Link to="/tools">
                  <Button variant="hero" size="lg">
                    Choose Output Format <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </motion.div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Popular Converters */}
      <section className="container mx-auto px-4 py-16">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Popular Converters</h2>
          <p className="mt-2 text-muted-foreground">Our most used conversion tools</p>
        </div>
        <div className="mx-auto grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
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

      {/* Features */}
      <section className="border-y border-border bg-secondary/30">
        <div className="container mx-auto px-4 py-16">
          <div className="mb-10 text-center">
            <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Why FileConvert?</h2>
          </div>
          <div className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="rounded-xl border border-border bg-card p-6 shadow-card text-center"
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl gradient-bg-subtle">
                  <f.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-display font-semibold text-foreground">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container mx-auto px-4 py-16">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">All Categories</h2>
          <p className="mt-2 text-muted-foreground">Browse converters by file type</p>
        </div>
        <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
        <div className="container mx-auto px-4 py-16">
          <div className="mb-10 text-center">
            <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Frequently Asked Questions</h2>
          </div>
          <div className="mx-auto max-w-2xl space-y-4">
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
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="mx-auto max-w-lg rounded-2xl gradient-bg p-10">
          <h2 className="font-display text-2xl font-bold text-primary-foreground md:text-3xl">
            Ready to Convert?
          </h2>
          <p className="mt-3 text-primary-foreground/80">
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
