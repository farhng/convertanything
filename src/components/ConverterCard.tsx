import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Converter, categoryColors } from "@/data/converters";
import { cn } from "@/lib/utils";

const ConverterCard = ({ converter }: { converter: Converter }) => (
  <Link
    to={`/convert/${converter.slug}`}
    className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-card transition-all duration-200 hover:shadow-card-hover hover:border-primary/20"
  >
    <div className="flex items-center gap-3">
      <div className={cn("flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold", categoryColors[converter.category])}>
        <span>{converter.from}</span>
        <ArrowRight className="h-3 w-3 opacity-60" />
        <span>{converter.to}</span>
      </div>
    </div>
    <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-1" />
  </Link>
);

export default ConverterCard;
