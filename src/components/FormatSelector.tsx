import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Search, ChevronDown, FileText, Image, Video, Music, Database, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { converters, categoryLabels, type ConverterCategory } from "@/data/converters";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const categoryIcons: Record<ConverterCategory, React.ElementType> = {
  documents: FileText,
  images: Image,
  videos: Video,
  audio: Music,
  data: Database,
  archives: Archive,
};

interface FormatSelectorProps {
  sourceFile: File;
}

const FormatSelector = ({ sourceFile }: FormatSelectorProps) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  const ext = sourceFile.name.split(".").pop()?.toLowerCase() || "";

  // Find converters matching the source file extension
  const matching = useMemo(() => {
    return converters.filter(c => c.from.toLowerCase() === ext);
  }, [ext]);

  // All converters if no match
  const displayConverters = matching.length > 0 ? matching : converters;

  const filtered = useMemo(() => {
    if (!search) return displayConverters;
    const q = search.toLowerCase();
    return displayConverters.filter(
      c => c.from.toLowerCase().includes(q) || c.to.toLowerCase().includes(q) || c.slug.includes(q)
    );
  }, [displayConverters, search]);

  // Group by category
  const grouped = useMemo(() => {
    const groups: Partial<Record<ConverterCategory, typeof filtered>> = {};
    for (const c of filtered) {
      if (!groups[c.category]) groups[c.category] = [];
      groups[c.category]!.push(c);
    }
    return groups;
  }, [filtered]);

  const handleSelect = (slug: string) => {
    navigate(`/convert/${slug}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      <div className="text-center">
        <p className="text-sm font-semibold text-foreground">
          {matching.length > 0
            ? `Convert your .${ext} file to:`
            : "Choose a conversion:"}
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search formats..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 h-10"
        />
      </div>

      {/* Format grid */}
      <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
        {Object.entries(grouped).map(([cat, items]) => {
          const category = cat as ConverterCategory;
          const Icon = categoryIcons[category];
          const isExpanded = expandedCat === cat || Object.keys(grouped).length <= 2;

          return (
            <div key={cat}>
              <button
                onClick={() => setExpandedCat(expandedCat === cat ? null : cat)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-secondary transition-colors"
              >
                <Icon className="h-3.5 w-3.5" />
                {categoryLabels[category]}
                <span className="ml-auto text-[10px]">{items!.length}</span>
                <ChevronDown className={cn("h-3 w-3 transition-transform", isExpanded && "rotate-180")} />
              </button>
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="grid grid-cols-2 gap-1.5 px-1 pb-2">
                      {items!.map(c => (
                        <button
                          key={c.slug}
                          onClick={() => handleSelect(c.slug)}
                          className="group flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-left text-sm transition-all hover:border-primary/30 hover:shadow-card-hover"
                        >
                          <span className="font-medium text-foreground">{c.from}</span>
                          <ArrowRight className="h-3 w-3 text-muted-foreground" />
                          <span className="font-semibold text-primary">{c.to}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">No matching converters found.</p>
        )}
      </div>
    </motion.div>
  );
};

export default FormatSelector;
