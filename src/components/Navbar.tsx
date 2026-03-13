import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Menu, X, ChevronDown, FileText, Image, Video, Music, Database, Archive, Scissors, Shield, Wand2, ArrowLeftRight, Download, Youtube } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface DropdownItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
}

interface DropdownSection {
  title: string;
  items: DropdownItem[];
}

interface NavDropdown {
  label: string;
  sections: DropdownSection[];
  viewAllHref: string;
  viewAllLabel: string;
}

const navDropdowns: NavDropdown[] = [
  {
    label: "Convert",
    viewAllHref: "/tools",
    viewAllLabel: "View All Converters",
    sections: [
      {
        title: "Documents",
        items: [
          { label: "PDF to Word", href: "/convert/pdf-to-docx", icon: <FileText className="h-4 w-4" /> },
          { label: "Word to PDF", href: "/convert/docx-to-pdf", icon: <FileText className="h-4 w-4" /> },
          { label: "PDF to Excel", href: "/convert/pdf-to-xlsx", icon: <FileText className="h-4 w-4" /> },
          { label: "PDF to PPT", href: "/convert/pdf-to-pptx", icon: <FileText className="h-4 w-4" /> },
          { label: "EPUB to PDF", href: "/convert/epub-to-pdf", icon: <FileText className="h-4 w-4" /> },
        ],
      },
      {
        title: "Images",
        items: [
          { label: "JPG to PNG", href: "/convert/jpg-to-png", icon: <Image className="h-4 w-4" /> },
          { label: "PNG to JPG", href: "/convert/png-to-jpg", icon: <Image className="h-4 w-4" /> },
          { label: "HEIC to JPG", href: "/convert/heic-to-jpg", icon: <Image className="h-4 w-4" /> },
          { label: "WEBP to PNG", href: "/convert/webp-to-png", icon: <Image className="h-4 w-4" /> },
          { label: "SVG to PNG", href: "/convert/svg-to-png", icon: <Image className="h-4 w-4" /> },
        ],
      },
      {
        title: "Media",
        items: [
          { label: "MP4 to AVI", href: "/convert/mp4-to-avi", icon: <Video className="h-4 w-4" /> },
          { label: "MKV to MP4", href: "/convert/mkv-to-mp4", icon: <Video className="h-4 w-4" /> },
          { label: "MP4 to GIF", href: "/convert/mp4-to-gif", icon: <Video className="h-4 w-4" /> },
          { label: "MP3 to WAV", href: "/convert/mp3-to-wav", icon: <Music className="h-4 w-4" /> },
          { label: "FLAC to MP3", href: "/convert/flac-to-mp3", icon: <Music className="h-4 w-4" /> },
        ],
      },
      {
        title: "Data & Archives",
        items: [
          { label: "CSV to Excel", href: "/convert/csv-to-xlsx", icon: <Database className="h-4 w-4" /> },
          { label: "Excel to CSV", href: "/convert/xlsx-to-csv", icon: <Database className="h-4 w-4" /> },
          { label: "JSON to CSV", href: "/convert/json-to-csv", icon: <Database className="h-4 w-4" /> },
          { label: "RAR to ZIP", href: "/convert/rar-to-zip", icon: <Archive className="h-4 w-4" /> },
          { label: "7Z to ZIP", href: "/convert/7z-to-zip", icon: <Archive className="h-4 w-4" /> },
        ],
      },
    ],
  },
  {
    label: "PDF Tools",
    viewAllHref: "/pdf-tools",
    viewAllLabel: "View All PDF Tools",
    sections: [
      {
        title: "Edit & Organize",
        items: [
          { label: "Merge PDF", href: "/pdf/merge-pdf", icon: <FileText className="h-4 w-4" /> },
          { label: "Split PDF", href: "/pdf/split-pdf", icon: <Scissors className="h-4 w-4" /> },
          { label: "Compress PDF", href: "/pdf/compress-pdf", icon: <FileText className="h-4 w-4" /> },
          { label: "Rotate PDF", href: "/pdf/rotate-pdf", icon: <FileText className="h-4 w-4" /> },
          { label: "Add Page Numbers", href: "/pdf/page-numbers-pdf", icon: <FileText className="h-4 w-4" /> },
        ],
      },
      {
        title: "Convert",
        items: [
          { label: "PDF to Word", href: "/pdf/pdf-to-word", icon: <ArrowLeftRight className="h-4 w-4" /> },
          { label: "PDF to JPG", href: "/pdf/pdf-to-jpg", icon: <ArrowLeftRight className="h-4 w-4" /> },
          { label: "JPG to PDF", href: "/pdf/jpg-to-pdf", icon: <ArrowLeftRight className="h-4 w-4" /> },
          { label: "Word to PDF", href: "/pdf/word-to-pdf", icon: <ArrowLeftRight className="h-4 w-4" /> },
          { label: "HTML to PDF", href: "/pdf/html-to-pdf", icon: <ArrowLeftRight className="h-4 w-4" /> },
        ],
      },
      {
        title: "Security",
        items: [
          { label: "Protect PDF", href: "/pdf/protect-pdf", icon: <Shield className="h-4 w-4" /> },
          { label: "Unlock PDF", href: "/pdf/unlock-pdf", icon: <Shield className="h-4 w-4" /> },
          { label: "Watermark PDF", href: "/pdf/watermark-pdf", icon: <Shield className="h-4 w-4" /> },
          { label: "Redact PDF", href: "/pdf/redact-pdf", icon: <Shield className="h-4 w-4" /> },
          { label: "Sign PDF", href: "/pdf/sign-pdf", icon: <Shield className="h-4 w-4" /> },
        ],
      },
      {
        title: "Advanced",
        items: [
          { label: "OCR PDF", href: "/pdf/ocr-pdf", icon: <Wand2 className="h-4 w-4" /> },
          { label: "Repair PDF", href: "/pdf/repair-pdf", icon: <Wand2 className="h-4 w-4" /> },
          { label: "Compare PDF", href: "/pdf/compare-pdf", icon: <Wand2 className="h-4 w-4" /> },
          { label: "Translate PDF", href: "/pdf/translate-pdf", icon: <Wand2 className="h-4 w-4" /> },
        ],
      },
    ],
  },
  {
    label: "Video Download",
    viewAllHref: "/download/youtube-to-mp3",
    viewAllLabel: "View All Download Tools",
    sections: [
      {
        title: "YouTube",
        items: [
          { label: "YouTube to MP3", href: "/download/youtube-to-mp3", icon: <Youtube className="h-4 w-4" /> },
          { label: "YouTube Shorts", href: "/download/youtube-shorts", icon: <Youtube className="h-4 w-4" /> },
        ],
      },
      {
        title: "Social Media",
        items: [
          { label: "Instagram Reels", href: "/download/instagram-reels", icon: <Download className="h-4 w-4" /> },
          { label: "TikTok Video", href: "/download/tiktok-video", icon: <Download className="h-4 w-4" /> },
        ],
      },
    ],
  },
];

const DesktopDropdown = ({ dropdown }: { dropdown: NavDropdown }) => {
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const ref = useRef<HTMLDivElement>(null);

  const handleEnter = () => {
    clearTimeout(timeoutRef.current);
    setOpen(true);
  };

  const handleLeave = () => {
    timeoutRef.current = setTimeout(() => setOpen(false), 150);
  };

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  return (
    <div ref={ref} className="relative" onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      <Button variant="ghost" size="sm" className="gap-1" onClick={() => setOpen(!open)}>
        {dropdown.label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50"
          >
            <div className="rounded-xl border border-border bg-popover shadow-xl p-4 min-w-[520px]">
              <div className={`grid gap-4 ${dropdown.sections.length <= 2 ? "grid-cols-2" : "grid-cols-2 lg:grid-cols-4"}`}>
                {dropdown.sections.map((section) => (
                  <div key={section.title}>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      {section.title}
                    </h4>
                    <ul className="space-y-0.5">
                      {section.items.map((item) => (
                        <li key={item.href}>
                          <Link
                            to={item.href}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground hover:bg-accent/50 transition-colors"
                          >
                            <span className="text-muted-foreground">{item.icon}</span>
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-border">
                <Link
                  to={dropdown.viewAllHref}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  {dropdown.viewAllLabel} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const MobileAccordion = ({ dropdown, onClose }: { dropdown: NavDropdown; onClose: () => void }) => {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent/50"
      >
        {dropdown.label}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pl-3 pb-2 space-y-3">
              {dropdown.sections.map((section) => (
                <div key={section.title}>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-3 py-1">
                    {section.title}
                  </p>
                  {section.items.map((item) => (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={onClose}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-accent/50"
                    >
                      <span className="text-muted-foreground">{item.icon}</span>
                      {item.label}
                    </Link>
                  ))}
                </div>
              ))}
              <Link
                to={dropdown.viewAllHref}
                onClick={onClose}
                className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-primary"
              >
                {dropdown.viewAllLabel} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg">
            <span className="text-sm font-bold text-primary-foreground">U</span>
          </div>
          <span className="font-display text-lg font-bold text-foreground">FileConvert</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navDropdowns.map((dropdown) => (
            <DesktopDropdown key={dropdown.label} dropdown={dropdown} />
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link to="/tools">
            <Button variant="hero" size="sm">
              Start Converting <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <button
          className="md:hidden text-foreground"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border md:hidden"
          >
            <div className="container mx-auto flex flex-col gap-1 px-4 py-4 max-h-[80vh] overflow-y-auto">
              {navDropdowns.map((dropdown) => (
                <MobileAccordion key={dropdown.label} dropdown={dropdown} onClose={() => setMobileOpen(false)} />
              ))}
              <div className="pt-2">
                <Link to="/tools" onClick={() => setMobileOpen(false)}>
                  <Button variant="hero" className="w-full">Start Converting</Button>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
