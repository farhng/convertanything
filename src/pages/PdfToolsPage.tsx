import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Search, ArrowRight, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import {
  pdfTools,
  pdfToolCategoryLabels,
  pdfToolCategoryColors,
  type PdfToolCategory,
} from "@/data/pdfTools";
import { cn } from "@/lib/utils";

const categories = ["all", ...Object.keys(pdfToolCategoryLabels)] as const;

const PdfToolsPage = () => {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const filtered = useMemo(() => {
    let list = pdfTools;
    if (activeCategory !== "all") {
      list = list.filter((t) => t.category === activeCategory);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.shortDescription.toLowerCase().includes(q) ||
          t.slug.includes(q)
      );
    }
    return list;
  }, [search, activeCategory]);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Free Online PDF Tools — Merge, Split, Compress, Convert"
        description="20+ free online PDF tools. Merge, split, compress, rotate, convert, protect, sign, OCR and more. No registration required."
        canonical="/pdf-tools"
      />
      <Navbar />
      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl text-center">
            PDF Tools
          </h1>
          <p className="mt-3 text-center text-muted-foreground">
            Everything you need to work with PDFs — merge, split, compress, convert, protect, and more.
          </p>

          {/* Search */}
          <div className="relative mx-auto mt-8 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search PDF tools..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Category filters */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {categories.map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={activeCategory === cat ? "default" : "outline"}
                onClick={() => setActiveCategory(cat)}
                className="capitalize"
              >
                {cat === "all" ? "All" : pdfToolCategoryLabels[cat as PdfToolCategory]}
              </Button>
            ))}
          </div>

          {/* Tools grid */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((tool) => (
              <Link
                key={tool.slug}
                to={`/pdf/${tool.slug}`}
                className={cn(
                  "group relative flex flex-col rounded-xl border border-border bg-card p-5 shadow-card transition-all duration-200 hover:shadow-card-hover hover:border-primary/20",
                  tool.comingSoon && "opacity-70"
                )}
              >
                <div className="flex items-start justify-between">
                  <div
                    className={cn(
                      "inline-flex rounded-lg border px-2 py-0.5 text-xs font-semibold",
                      pdfToolCategoryColors[tool.category]
                    )}
                  >
                    {pdfToolCategoryLabels[tool.category]}
                  </div>
                  {tool.comingSoon && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" /> Soon
                    </span>
                  )}
                </div>
                <p className="mt-3 font-display font-semibold text-foreground text-sm">
                  {tool.name}
                </p>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed flex-1">
                  {tool.shortDescription}
                </p>
                <ArrowRight className="mt-3 h-4 w-4 text-muted-foreground opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-1" />
              </Link>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="py-16 text-center text-muted-foreground">
              No tools found. Try a different search.
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default PdfToolsPage;
