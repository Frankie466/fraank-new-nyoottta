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

      {/* How it works */}
      <section className="max-w-3xl mx-auto px-4 py-12">
        <h2 className="font-heading text-2xl font-bold text-foreground text-center mb-6">How It Works</h2>
        <ol className="space-y-4">
          {[
            { step: "1", title: "Fill in your details", desc: "Enter your full name, phone number and NRC number in the short application form." },
            { step: "2", title: "Choose a grant amount", desc: "Pick the amount you need from the available options, from Ksh. 2,500 to Ksh. 200,000." },
            { step: "3", title: "Verification", desc: "Your details are verified automatically. This usually takes less than a minute." },
            { step: "4", title: "Activation savings", desc: "You save a small activation amount (from Ksh. 130) into your Zidii Investment account on the M-Pesa One App. This saving stays yours and is withdrawable anytime." },
            { step: "5", title: "Receive your funds", desc: "Once activation is complete, your grant is processed for disbursement to your M-Pesa number." },
          ].map((s) => (
            <li key={s.step} className="flex gap-4 bg-card rounded-xl p-4 shadow-card">
              <span className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold shrink-0">{s.step}</span>
              <div>
                <h3 className="font-heading font-semibold text-foreground">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Eligibility */}
      <section className="bg-secondary py-12 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-heading text-2xl font-bold text-foreground text-center mb-6">Who Can Apply</h2>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-2"><span className="text-primary font-bold">✓</span> Kenyan citizen aged 18–35 years</li>
            <li className="flex gap-2"><span className="text-primary font-bold">✓</span> Holds a valid National ID (NRC number)</li>
            <li className="flex gap-2"><span className="text-primary font-bold">✓</span> Has an active M-Pesa registered phone number</li>
            <li className="flex gap-2"><span className="text-primary font-bold">✓</span> One application per person</li>
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 py-12">
        <h2 className="font-heading text-2xl font-bold text-foreground text-center mb-6">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {[
            { q: "Is Nyota Youth Fund a loan?", a: "No. It is a grant, not a loan. The funds you receive are not repayable — there is no interest, no instalments and no repayment schedule." },
            { q: "What is the activation saving?", a: "Before funds are released, you save a small activation amount into your own Zidii Investment account on the M-Pesa One App. The saving remains your money and can be withdrawn by you at any time." },
            { q: "How long does approval take?", a: "Verification is automated and most applications are approved within 24 hours." },
            { q: "How do I receive the money?", a: "Approved grants are disbursed directly to the M-Pesa phone number you registered with." },
          ].map((f) => (
            <div key={f.q} className="bg-card rounded-xl p-5 shadow-card">
              <h3 className="font-heading font-semibold text-foreground mb-1">{f.q}</h3>
              <p className="text-sm text-muted-foreground">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact */}
      <section className="bg-secondary py-10 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-heading text-2xl font-bold text-foreground mb-3">Contact Us</h2>
          <p className="text-sm text-muted-foreground">Questions about your application? Reach our support team.</p>
          <p className="mt-2 text-sm text-foreground font-medium">Email: support@nyotayouthfund.co.ke &nbsp;•&nbsp; Phone: +254 700 000 000</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-secondary border-t border-border py-6 text-center text-sm text-muted-foreground">
        <p>© 2026 Nyota Youth Fund. Empowering the next generation.</p>
        <p className="mt-2 max-w-2xl mx-auto px-4 text-xs">
          Nyota Youth Fund is a grant programme. Grants are not loans and are not repayable. Activation savings are held in the applicant's own Zidii Investment account and remain the applicant's property, withdrawable at any time.
        </p>
      </footer>
    </div>
  );
};

export default Index;
