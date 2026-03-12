import { Shield, Clock, HardDrive, Lock } from "lucide-react";

const trustItems = [
  { icon: Shield, label: "No account required" },
  { icon: Clock, label: "Files deleted after 1 hour" },
  { icon: HardDrive, label: "100MB max upload" },
  { icon: Lock, label: "SSL encrypted" },
];

const TrustBar = () => (
  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
    {trustItems.map((item) => (
      <div key={item.label} className="flex items-center gap-1.5">
        <item.icon className="h-3.5 w-3.5 text-accent" />
        <span>{item.label}</span>
      </div>
    ))}
  </div>
);

export default TrustBar;
