import { Check, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { cn } from "@/lib/utils";

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "For occasional file conversions",
    features: ["100MB max file size", "5 conversions/day", "Standard speed", "All formats supported"],
    cta: "Get Started",
    featured: false,
  },
  {
    name: "Pro",
    price: "$9",
    period: "/month",
    description: "For power users and professionals",
    features: ["500MB max file size", "Unlimited conversions", "Priority processing", "Batch conversion", "No ads", "Email support"],
    cta: "Upgrade to Pro",
    featured: true,
  },
  {
    name: "Enterprise",
    price: "$49",
    period: "/month",
    description: "For teams and high-volume needs",
    features: ["2GB max file size", "Unlimited conversions", "Fastest processing", "API access", "Dedicated support", "Custom integrations", "SLA guarantee"],
    cta: "Contact Sales",
    featured: false,
  },
];

const PricingPage = () => (
  <div className="min-h-screen bg-background">
    <Navbar />
    <div className="container mx-auto px-4 py-16">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
          Simple, Transparent Pricing
        </h1>
        <p className="mt-3 text-muted-foreground">Start free. Upgrade when you need more.</p>
      </div>

      <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-3">
        {plans.map(plan => (
          <div
            key={plan.name}
            className={cn(
              "relative rounded-2xl border p-6 transition-all",
              plan.featured
                ? "border-primary bg-card shadow-card-hover scale-105"
                : "border-border bg-card shadow-card"
            )}
          >
            {plan.featured && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full gradient-bg px-4 py-1 text-xs font-semibold text-primary-foreground">
                Most Popular
              </div>
            )}
            <h3 className="font-display text-lg font-bold text-foreground">{plan.name}</h3>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-3xl font-bold text-foreground">{plan.price}</span>
              <span className="text-sm text-muted-foreground">{plan.period}</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{plan.description}</p>
            <Button
              variant={plan.featured ? "hero" : "outline"}
              className="mt-6 w-full"
            >
              {plan.cta} {plan.featured && <ArrowRight className="ml-2 h-4 w-4" />}
            </Button>
            <ul className="mt-6 space-y-2.5">
              {plan.features.map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="h-4 w-4 shrink-0 text-accent" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
    <Footer />
  </div>
);

export default PricingPage;
