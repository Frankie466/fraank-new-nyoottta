import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

interface LoanOption {
  amount: number;
  withdrawalFee: number;
}

interface ApplicationFormProps {
  selectedLoan: LoanOption | null;
}

const ApplicationForm = ({ selectedLoan }: ApplicationFormProps) => {
  const { toast } = useToast();
  const STORAGE_KEY = "applicationFormDetails";
  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { fullName: "", phone: "", nrc: "", address: "" };
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {}
  }, [form]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoan) return;
    if (!form.fullName || !form.phone || !form.nrc) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      toast({
        title: "Application Submitted!",
        description: `Your loan of Ksh. ${selectedLoan.amount.toLocaleString()} has been submitted. Pay Ksh. ${selectedLoan.withdrawalFee} withdrawal fee to proceed.`,
      });
      setForm({ fullName: "", phone: "", nrc: "", address: "" });
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
    }, 1500);
  };

  if (!selectedLoan) {
    return (
      <Card className="shadow-card">
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground text-lg">Select a loan amount above to continue</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-elevated">
      <CardHeader>
        <CardTitle className="font-heading text-xl">Apply for Ksh. {selectedLoan.amount.toLocaleString()} Loan</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name *</Label>
            <Input id="fullName" placeholder="e.g. Mulenga Banda" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input id="phone" placeholder="e.g. +260 97X XXX XXX" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nrc">NRC Number *</Label>
            <Input id="nrc" placeholder="e.g. 123456/78/1" value={form.nrc} onChange={(e) => setForm({ ...form, nrc: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" placeholder="e.g. Nairobi, Kenya" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>

          <div className="bg-secondary rounded-lg p-4 space-y-2 text-sm">
            <h4 className="font-heading font-semibold text-foreground">Fee Summary</h4>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Withdrawal Fee</span>
              <span className="font-bold text-primary">Ksh. {selectedLoan.withdrawalFee}</span>
            </div>
          </div>

          <Button type="submit" className="w-full text-base py-5" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Application"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default ApplicationForm;
