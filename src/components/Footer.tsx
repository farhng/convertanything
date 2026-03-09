import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="border-t border-border bg-secondary/50">
    <div className="container mx-auto px-4 py-12">
      <div className="grid gap-8 md:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2 mb-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg gradient-bg">
              <span className="text-xs font-bold text-primary-foreground">U</span>
            </div>
            <span className="font-display text-base font-bold text-foreground">FileConvert</span>
          </Link>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The fastest way to convert files online. Free, secure, and no registration required.
          </p>
        </div>
        <div>
          <h4 className="font-display font-semibold text-foreground mb-3">Converters</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/convert/pdf-to-docx" className="hover:text-primary transition-colors">PDF to Word</Link></li>
            <li><Link to="/convert/jpg-to-png" className="hover:text-primary transition-colors">JPG to PNG</Link></li>
            <li><Link to="/convert/mp4-to-gif" className="hover:text-primary transition-colors">MP4 to GIF</Link></li>
            <li><Link to="/convert/mp3-to-wav" className="hover:text-primary transition-colors">MP3 to WAV</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-display font-semibold text-foreground mb-3">Categories</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/tools" className="hover:text-primary transition-colors">All Tools</Link></li>
            <li><Link to="/tools" className="hover:text-primary transition-colors">Document Converters</Link></li>
            <li><Link to="/tools" className="hover:text-primary transition-colors">Image Converters</Link></li>
            <li><Link to="/tools" className="hover:text-primary transition-colors">Video Converters</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-display font-semibold text-foreground mb-3">Company</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/pricing" className="hover:text-primary transition-colors">Pricing</Link></li>
            <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
          </ul>
        </div>
      </div>
      <div className="mt-10 border-t border-border pt-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} FileConvert. All rights reserved.
      </div>
    </div>
  </footer>
);

export default Footer;
