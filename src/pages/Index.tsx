import { useState } from "react";
import { useNavigate } from "react-router-dom";
import LoanCard from "@/components/LoanCard";
import { LiveNotificationTicker } from "@/components/LiveNotificationTicker";
import { Banknote, ShieldCheck, Clock, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const LOAN_OPTIONS = [
  { amount: 5000, withdrawalFee: 99 },
  { amount: 10000, withdrawalFee: 350 },
  { amount: 20000, withdrawalFee: 450 },
  { amount: 30000, withdrawalFee: 550 },
  { amount: 50000, withdrawalFee: 700 },
  { amount: 75000, withdrawalFee: 850 },
  { amount: 100000, withdrawalFee: 1000 },
  { amount: 150000, withdrawalFee: 1250 },
  { amount: 200000, withdrawalFee: 1500 },
  { amount: 250000, withdrawalFee: 1750 },
];

const NOTIFICATIONS = [
  { name: "David", amount: 5000, time: "3 minutes ago" },
  { name: "Grace", amount: 10000, time: "5 minutes ago" },
  { name: "Peter", amount: 20000, time: "7 minutes ago" },
  { name: "Mary", amount: 30000, time: "12 minutes ago" },
  { name: "John", amount: 50000, time: "15 minutes ago" },
  { name: "Lucy", amount: 75000, time: "18 minutes ago" },
  { name: "Samuel", amount: 100000, time: "21 minutes ago" },
  { name: "Alice", amount: 150000, time: "24 minutes ago" },
  { name: "Daniel", amount: 200000, time: "29 minutes ago" },
  { name: "Joy", amount: 250000, time: "32 minutes ago" },
];

const features = [
  { icon: Clock, title: "Fast Approval", desc: "Get your loan approved within 24 hours" },
  { icon: ShieldCheck, title: "Secure Process", desc: "Your data is protected with encryption" },
  { icon: Banknote, title: "Low Fees", desc: "Transparent fees with no hidden charges" },
];

const Index = () => {
  const navigate = useNavigate();
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [declined, setDeclined] = useState(false);
  const [noticeIndex, setNoticeIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setNoticeIndex((i) => (i + 1) % NOTIFICATIONS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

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
              <Button className="w-full" onClick={() => setWelcomeOpen(false)}>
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

      {/* Live notification ticker */}
      <div className="bg-secondary border-b border-border py-2 px-4">
        <div className="max-w-5xl mx-auto flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Bell className="w-4 h-4 text-primary shrink-0" />
          <span className="truncate">
            <strong className="text-foreground font-medium">{NOTIFICATIONS[noticeIndex].name}</strong>{" "}
            just received{" "}
            <strong className="text-foreground font-medium">
              Ksh. {NOTIFICATIONS[noticeIndex].amount.toLocaleString()}
            </strong>{" "}
            — {NOTIFICATIONS[noticeIndex].time}
          </span>
        </div>
      </div>

      {/* Hero */}
      <header
        className="text-primary-foreground py-16 px-4"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="font-heading text-4xl md:text-5xl font-bold mb-4">
            Nyota Youth Fund
          </h1>
          <p className="text-lg md:text-xl opacity-90 max-w-2xl mx-auto">
            Empowering young people with quick, affordable funding. Choose your amount, pay the fee, and get funded.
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
      </section>

      {/* Loan Options */}
      <section className="max-w-5xl mx-auto px-4 py-12">
        <h2 className="font-heading text-2xl md:text-3xl font-bold text-foreground mb-2">Choose Your Loan</h2>
        <p className="text-muted-foreground mb-6">
          Select a funding amount. Enjoy quick withdrawal on every disbursement.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {LOAN_OPTIONS.map((loan, i) => (
            <LoanCard
              key={loan.amount}
              {...loan}
              selected={false}
              onSelect={() => navigate(`/apply/${i}`)}
            />
          ))}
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
