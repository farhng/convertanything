import { useState, useMemo } from "react";
import { Search, Music, Video } from "lucide-react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ConverterCard from "@/components/ConverterCard";
import SEOHead from "@/components/SEOHead";
import { converters, categoryLabels, type ConverterCategory } from "@/data/converters";
import { videoDownloadTools } from "@/data/videoDownloadTools";
import { cn } from "@/lib/utils";

const categories = ["all", ...Object.keys(categoryLabels), "video-download"] as const;

const ToolsPage = () => {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const filtered = useMemo(() => {
    let list = converters;
    if (activeCategory !== "all" && activeCategory !== "video-download") {
      list = list.filter(c => c.category === activeCategory);
    }
    if (activeCategory === "video-download") {
      list = [];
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

  const filteredVideoTools = useMemo(() => {
    if (activeCategory !== "all" && activeCategory !== "video-download") return [];
    if (!search) return videoDownloadTools;
    const q = search.toLowerCase();
    return videoDownloadTools.filter(t =>
      t.name.toLowerCase().includes(q) ||
      t.shortName.toLowerCase().includes(q) ||
      t.platform.includes(q)
    );
  }, [search, activeCategory]);

  const getCategoryLabel = (cat: string) => {
    if (cat === "all") return "All";
    if (cat === "video-download") return "Video Download";
    return categoryLabels[cat as ConverterCategory];
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="All File Conversion Tools — 60+ Free Online Converters"
        description="Browse 60+ free online file conversion tools. Convert documents, images, videos, audio, data, archives. Download YouTube, TikTok, Instagram videos."
        canonical="/tools"
      />
      <Navbar />
      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl text-center">
            All Conversion Tools
          </h1>
          <p className="mt-3 text-center text-muted-foreground">
            Browse {converters.length + videoDownloadTools.length}+ tools across documents, images, videos, audio, data, archives, and video downloads.
          </p>

          {/* Search */}
          <div className="relative mx-auto mt-8 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search tools (e.g. pdf, youtube, tiktok)..."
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
                {getCategoryLabel(cat)}
              </Button>
            ))}
          </div>

          {/* Video Download Tools Section */}
          {filteredVideoTools.length > 0 && (
            <div className="mt-8">
              {(activeCategory === "all") && (
                <h2 className="font-display text-lg font-bold text-foreground mb-4">Video Download Tools</h2>
              )}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-2">
                {filteredVideoTools.map(t => (
                  <Link
                    key={t.slug}
                    to={`/download/${t.slug}`}
                    className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-card transition-all duration-200 hover:shadow-card-hover hover:border-primary/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-converter-video/10">
                        {t.type === "audio" ? (
                          <Music className="h-4 w-4 text-converter-video" />
                        ) : (
                          <Video className="h-4 w-4 text-converter-video" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{t.shortName}</p>
                        <p className="text-xs text-muted-foreground">{t.type === "audio" ? "Extract MP3" : "Download MP4"}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Converter Grid */}
          {filtered.length > 0 && (
            <div className={cn("mt-8", filteredVideoTools.length > 0 && activeCategory === "all" && "mt-6")}>
              {(activeCategory === "all" && filteredVideoTools.length > 0) && (
                <h2 className="font-display text-lg font-bold text-foreground mb-4">File Converters</h2>
              )}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map(c => (
                  <ConverterCard key={c.slug} converter={c} />
                ))}
              </div>
            </div>
          )}

          {filtered.length === 0 && filteredVideoTools.length === 0 && (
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

export default ToolsPage;
