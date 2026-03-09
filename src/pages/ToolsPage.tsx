import { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ConverterCard from "@/components/ConverterCard";
import { converters, categoryLabels, type ConverterCategory } from "@/data/converters";
import { cn } from "@/lib/utils";

const categories = ["all", ...Object.keys(categoryLabels)] as const;

const ToolsPage = () => {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const filtered = useMemo(() => {
    let list = converters;
    if (activeCategory !== "all") {
      list = list.filter(c => c.category === activeCategory);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(c =>
        c.from.toLowerCase().includes(q) ||
        c.to.toLowerCase().includes(q) ||
        c.slug.includes(q)
      );
    }
    return list;
  }, [search, activeCategory]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl text-center">
            All Conversion Tools
          </h1>
          <p className="mt-3 text-center text-muted-foreground">
            Browse {converters.length}+ converters across documents, images, videos, audio, data, and archives.
          </p>

          {/* Search */}
          <div className="relative mx-auto mt-8 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search converters (e.g. pdf, jpg)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Category Filters */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {categories.map(cat => (
              <Button
                key={cat}
                size="sm"
                variant={activeCategory === cat ? "default" : "outline"}
                onClick={() => setActiveCategory(cat)}
                className="capitalize"
              >
                {cat === "all" ? "All" : categoryLabels[cat as ConverterCategory]}
              </Button>
            ))}
          </div>

          {/* Grid */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(c => (
              <ConverterCard key={c.slug} converter={c} />
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="py-16 text-center text-muted-foreground">
              No converters found. Try a different search.
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ToolsPage;
