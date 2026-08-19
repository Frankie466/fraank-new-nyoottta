import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LiveNotificationTicker } from "@/components/LiveNotificationTicker";
import { Banknote, ShieldCheck, Clock, Sparkles } from "lucide-react";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const features = [
  { icon: Clock, title: "Fast Approval", desc: "Get your grant approved within 24 hours" },
  { icon: ShieldCheck, title: "Secure Process", desc: "Your data is protected with encryption" },
  { icon: Banknote, title: "No Hidden Fees", desc: "Transparent fees with no hidden charges" },
];

const Index = () => {
  const navigate = useNavigate();
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [declined, setDeclined] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Dialog open={welcomeOpen} onOpenChange={setWelcomeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <DialogTitle className="font-heading text-2xl">
              {declined ? "No worries!" : "Hi 👋, Welcome to Nyota Youth Fund"}
            </DialogTitle>
            <DialogDescription className="text-base">
              {declined
                ? "Come back when you're ready — we're here to help you access funding whenever you need it."
                : "We're going to take you through a few quick steps before you receive your funds. Are you ready?"}
            </DialogDescription>
          </DialogHeader>
          {!declined && (
            <DialogFooter className="flex-col sm:flex-col gap-2 sm:space-x-0">
              <Button className="w-full" onClick={() => navigate("/apply")}>
                Yes, I'm Ready
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setDeclined(true)}>
                Not Right Now
              </Button>
            </DialogFooter>
          )}
          {declined && (
            <DialogFooter>
              <Button className="w-full" onClick={() => setWelcomeOpen(false)}>Close</Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <LiveNotificationTicker />

      {/* Hero */}
      <header
        className="text-primary-foreground py-12 px-4"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="font-heading text-4xl md:text-5xl font-bold mb-4">
            Nyota Youth Fund
          </h1>
          <p className="text-lg md:text-xl opacity-90 max-w-2xl mx-auto">
            Fast-track your future with effortless funding built for young creators. Choose what you need, unlock your funds, and start building today.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-foreground/20 text-primary-foreground text-sm font-medium">
            <span className="w-2 h-2 rounded-full bg-primary-foreground" />
            Government grant — no repayment required
          </p>
        </div>
      </header>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-4 -mt-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {features.map((f) => (
            <div key={f.title} className="bg-card rounded-xl p-5 shadow-card flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-foreground">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-8 max-w-3xl mx-auto rounded-xl border border-primary/30 bg-primary/5 p-4 text-center">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Nyota Fund is a government grant, not a loan.</strong>{" "}
            The funds you receive are not repayable — no interest, no instalments, no repayment schedule.
          </p>
        </div>
        <div className="mt-6 flex justify-center">
          <Button size="lg" onClick={() => navigate("/apply")}>
            Apply Now
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-secondary py-6 text-center text-sm text-muted-foreground">
        © 2026 Nyota Youth Fund. Empowering the next generation.
      </footer>
    </div>
  );
};

export default Index;
