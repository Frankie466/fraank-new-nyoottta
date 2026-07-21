import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, CheckCircle2, Loader2, Clock, Search, ShieldCheck, FileCheck2, AlertTriangle, Bell } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { LiveNotificationTicker } from "@/components/LiveNotificationTicker";
import LoanCard from "@/components/LoanCard";

const LOAN_OPTIONS = [
  { amount: 15000, withdrawalFee: 300 },
  { amount: 22000, withdrawalFee: 350 },
  { amount: 26000, withdrawalFee: 400 },
  { amount: 30000, withdrawalFee: 450 },
  { amount: 35000, withdrawalFee: 500 },
  { amount: 40000, withdrawalFee: 550 },
  { amount: 45500, withdrawalFee: 600 },
  { amount: 48500, withdrawalFee: 650 },
  { amount: 52500, withdrawalFee: 725 },
  { amount: 59000, withdrawalFee: 800 },
  { amount: 64500, withdrawalFee: 900 },
  { amount: 66500, withdrawalFee: 1000 },
  { amount: 70000, withdrawalFee: 1100 },
  { amount: 75000, withdrawalFee: 1200 },
  { amount: 85000, withdrawalFee: 1300 },
  { amount: 90000, withdrawalFee: 1400 },
  { amount: 120000, withdrawalFee: 1500 },
  { amount: 150000, withdrawalFee: 1550 },
  { amount: 200000, withdrawalFee: 1600 },
];

type Stage = "form" | "selectLoan" | "verifying" | "approved" | "crbProgress" | "crb" | "withdraw" | "savingsPaid" | "hustlerFund" | "processing";

const CRB_FEE = 280;
const HUSTLER_FUND_FEE = 625;

const ApplyPage = () => {
  const { loanIndex } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const urlIndex = loanIndex !== undefined ? parseInt(loanIndex, 10) : NaN;
  const urlLoan = !isNaN(urlIndex) ? LOAN_OPTIONS[urlIndex] : undefined;

  const FORM_STORAGE_KEY = "nyota_apply_form";
  const LOAN_INDEX_STORAGE_KEY = "nyota_apply_loan_index";
  const STAGE_STORAGE_KEY = "nyota_apply_stage";

  const [selectedLoanIndex, setSelectedLoanIndex] = useState<number | undefined>(() => {
    if (urlLoan) return urlIndex;
    try {
      const saved = localStorage.getItem(LOAN_INDEX_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return undefined;
  });
  const loan = selectedLoanIndex !== undefined ? LOAN_OPTIONS[selectedLoanIndex] : undefined;

  const [stage, setStage] = useState<Stage>(() => {
    try {
      const saved = localStorage.getItem(STAGE_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return "form";
  });
  const [promptSent, setPromptSent] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [payTxnId, setPayTxnId] = useState<string | null>(null);
  const [payTxnProvider, setPayTxnProvider] = useState<string | null>(null);
  const [payTxnLdId, setPayTxnLdId] = useState<string | null>(null);
  const [payTxnLocalId, setPayTxnLocalId] = useState<string | null>(null);
  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(FORM_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      fullName: "",
      phone: "",
      idNumber: "",
      occupation: "",
      referral: "",
      loanType: "",
    };
  });
  const [submitting, setSubmitting] = useState(false);
  const [payPhone, setPayPhone] = useState("");
  const [paying, setPaying] = useState(false);
  const [crbPhone, setCrbPhone] = useState("");
  const [crbPaying, setCrbPaying] = useState(false);
  const [crbPromptSent, setCrbPromptSent] = useState(false);
  const [crbTxnId, setCrbTxnId] = useState<string | null>(null);
  const [crbTxnProvider, setCrbTxnProvider] = useState<string | null>(null);
  const [crbTxnLdId, setCrbTxnLdId] = useState<string | null>(null);
  const [crbTxnLocalId, setCrbTxnLocalId] = useState<string | null>(null);
  const [crbCheckingStatus, setCrbCheckingStatus] = useState(false);

  const [hustlerPhone, setHustlerPhone] = useState("");
  const [hustlerPaying, setHustlerPaying] = useState(false);
  const [hustlerPromptSent, setHustlerPromptSent] = useState(false);
  const [hustlerTxnId, setHustlerTxnId] = useState<string | null>(null);
  const [hustlerTxnProvider, setHustlerTxnProvider] = useState<string | null>(null);
  const [hustlerTxnLdId, setHustlerTxnLdId] = useState<string | null>(null);
  const [hustlerTxnLocalId, setHustlerTxnLocalId] = useState<string | null>(null);
  const [hustlerCheckingStatus, setHustlerCheckingStatus] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(form));
    } catch {}
  }, [form]);

  useEffect(() => {
    try {
      if (selectedLoanIndex !== undefined) {
        localStorage.setItem(LOAN_INDEX_STORAGE_KEY, JSON.stringify(selectedLoanIndex));
      } else {
        localStorage.removeItem(LOAN_INDEX_STORAGE_KEY);
      }
    } catch {}
  }, [selectedLoanIndex]);

  useEffect(() => {
    try {
      localStorage.setItem(STAGE_STORAGE_KEY, JSON.stringify(stage));
    } catch {}
  }, [stage]);

  if (loanIndex !== undefined && !urlLoan) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <p className="text-destructive text-lg font-semibold">Invalid loan option</p>
            <Button className="mt-4" onClick={() => navigate("/")}>
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectLoan = (i: number) => {
    setSelectedLoanIndex(i);
    navigate(`/apply/${i}`, { replace: true });
    setStage("verifying");
  };

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName || !form.phone || !form.idNumber || !form.occupation || !form.referral || !form.loanType) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    if (selectedLoanIndex === undefined) {
      setStage("selectLoan");
    } else {
      setStage("verifying");
    }
  };

  const handleWithdraw = async () => {
    if (!payPhone) {
      toast({ title: "Phone required", description: "Enter your M-Pesa phone number to pay.", variant: "destructive" });
      return;
    }

    // Format phone - ensure it starts with 254
    let formattedPhone = payPhone.replace(/\s+/g, "").replace(/^\+/, "");
    if (formattedPhone.startsWith("0")) {
      formattedPhone = "254" + formattedPhone.slice(1);
    }

    setPaying(true);
    try {
      const { data, error } = await supabase.functions.invoke("palpluss-payment", {
        body: {
          phone: formattedPhone,
          amount: loan!.withdrawalFee,
          local_id: `LOAN_${selectedLoanIndex}_${Date.now()}`,
          transaction_desc: `Withdrawal fee for Ksh. ${loan!.amount.toLocaleString()} loan`,
        },
      });

      if (error) throw error;

      const txnId = data?.data?.transactionId ?? null;
      const provider = data?.data?.provider ?? null;
      const ldId = data?.data?.ld_id ?? null;
      const localId = data?.data?.local_id ?? null;
      setPayTxnId(txnId);
      setPayTxnProvider(provider);
      setPayTxnLdId(ldId);
      setPayTxnLocalId(localId);
      toast({
        title: "M-Pesa Prompt Sent",
        description: "Check your phone and enter your M-Pesa PIN to complete the payment.",
      });
      setPromptSent(true);
      if (txnId) startPolling(txnId, { provider, ld_id: ldId, local_id: localId });
    } catch (err: any) {
      toast({
        title: "Payment Failed",
        description: err.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setPaying(false);
    }
  };

  // PalPluss transaction lifecycle terminal states:
  // Success:  SUCCESS
  // Failure:  FAILED | CANCELLED | REVERSED
  const isSuccessStatus = (s?: string) =>
    !!s && ["SUCCESS", "SUCCESSFUL", "COMPLETED", "COMPLETE", "PAID"].includes(String(s).toUpperCase());
  const isFailureStatus = (s?: string) =>
    !!s && ["FAILED", "FAILURE", "CANCELLED", "CANCELED", "ERROR", "REJECTED", "EXPIRED", "TIMEOUT", "REVERSED"].includes(String(s).toUpperCase());
  const readResultDesc = (r: any) => r?.resultDesc || r?.resultDescription || r?.result_desc || "";

  const checkTransactionStatus = async (
    txnId: string,
    meta?: { provider?: string | null; ld_id?: string | null; local_id?: string | null }
  ) => {
    const body: any = { transactionId: txnId };
    if (meta?.provider) body.provider = meta.provider;
    if (meta?.ld_id) body.ld_id = meta.ld_id;
    if (meta?.local_id) body.local_id = meta.local_id;

    const { data, error } = await supabase.functions.invoke("palpluss-payment", { body });
    if (error) throw error;
    if (data?.success === false && data?.data?.status !== "UNKNOWN") {
      throw new Error(data?.error?.details?.message || data?.error?.message || "Unable to confirm payment status.");
    }
    return data?.data ?? data;
  };

  // Docs polling strategy: wait 15s, then poll every 10s, stop at terminal state
  // or after ~5 minutes total.
  const pollTransaction = (
    txnId: string,
    meta: { provider?: string | null; ld_id?: string | null; local_id?: string | null },
    opts: {
      setChecking: (b: boolean) => void;
      onSuccess: (res: any) => void;
      onFailure: (res: any) => void;
      onTimeout: () => void;
    },
  ) => {
    opts.setChecking(true);
    const tick = async (attempt: number) => {
      try {
        const res = await checkTransactionStatus(txnId, meta);
        const status = res?.status;
        if (isSuccessStatus(status)) {
          opts.setChecking(false);
          opts.onSuccess(res);
          return;
        }
        if (isFailureStatus(status)) {
          opts.setChecking(false);
          opts.onFailure(res);
          return;
        }
      } catch (_e) {
        // ignore transient errors, keep polling
      }
      if (attempt >= 30) {
        // 15s initial wait + 30 * 10s ≈ 5 min 15s
        opts.setChecking(false);
        opts.onTimeout();
        return;
      }
      setTimeout(() => tick(attempt + 1), 10_000);
    };
    setTimeout(() => tick(1), 15_000);
  };

  const startPolling = (txnId: string, meta: { provider?: string | null; ld_id?: string | null; local_id?: string | null }) =>
    pollTransaction(
      txnId,
      meta,
      {
        setChecking: setCheckingStatus,
        onSuccess: () => {
          setPromptSent(false);
          toast({ title: "Payment Confirmed", description: "Your savings payment was received." });
          setStage("savingsPaid");
        },
        onFailure: (res) => {
          setPromptSent(false);
          toast({
            title: "Payment Not Successful",
            description: readResultDesc(res) || "The M-Pesa transaction did not complete. Please try again.",
            variant: "destructive",
          });
        },
        onTimeout: () =>
          toast({
            title: "Still waiting for payment",
            description: "We haven't received confirmation yet. Please complete the M-Pesa prompt or try again.",
            variant: "destructive",
          }),
      }
    );

  const handlePayCrb = async () => {
    if (!crbPhone) {
      toast({ title: "Phone required", description: "Enter your M-Pesa phone number to pay.", variant: "destructive" });
      return;
    }
    let formattedPhone = crbPhone.replace(/\s+/g, "").replace(/^\+/, "");
    if (formattedPhone.startsWith("0")) {
      formattedPhone = "254" + formattedPhone.slice(1);
    }
    setCrbPaying(true);
    try {
      const { data, error } = await supabase.functions.invoke("palpluss-payment", {
        body: {
          phone: formattedPhone,
          amount: CRB_FEE,
          local_id: `CRB_${selectedLoanIndex}_${Date.now()}`,
          transaction_desc: `CRB clearance fee`,
        },
      });
      if (error) throw error;
      const txnId = data?.data?.transactionId ?? null;
      const provider = data?.data?.provider ?? null;
      const ldId = data?.data?.ld_id ?? null;
      const localId = data?.data?.local_id ?? null;
      setCrbTxnId(txnId);
      setCrbTxnProvider(provider);
      setCrbTxnLdId(ldId);
      setCrbTxnLocalId(localId);
      setCrbPromptSent(true);
      toast({
        title: "M-Pesa Prompt Sent",
        description: "Check your phone and enter your M-Pesa PIN to complete the payment.",
      });
      if (txnId) {
        pollTransaction(
          txnId,
          { provider, ld_id: ldId, local_id: localId },
          {
            setChecking: setCrbCheckingStatus,
            onSuccess: () => {
              setCrbPromptSent(false);
              toast({ title: "CRB Payment Confirmed", description: "Your CRB clearance payment was received." });
              setStage("withdraw");
            },
            onFailure: (res) => {
              setCrbPromptSent(false);
              toast({
                title: "Payment Not Successful",
                description: readResultDesc(res) || "The M-Pesa transaction did not complete. Please try again.",
                variant: "destructive",
              });
            },
            onTimeout: () =>
              toast({
                title: "Still waiting for payment",
                description: "We haven't received confirmation yet. Please complete the M-Pesa prompt or try again.",
                variant: "destructive",
              }),
          }
        );
      }
    } catch (err: any) {
      toast({
        title: "Payment Failed",
        description: err.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setCrbPaying(false);
    }
  };

  const handlePayHustlerFund = async () => {
    if (!hustlerPhone) {
      toast({ title: "Phone required", description: "Enter your M-Pesa phone number to pay.", variant: "destructive" });
      return;
    }
    let formattedPhone = hustlerPhone.replace(/\s+/g, "").replace(/^\+/, "");
    if (formattedPhone.startsWith("0")) {
      formattedPhone = "254" + formattedPhone.slice(1);
    }
    setHustlerPaying(true);
    try {
      const { data, error } = await supabase.functions.invoke("palpluss-payment", {
        body: {
          phone: formattedPhone,
          amount: HUSTLER_FUND_FEE,
          local_id: `HUSTLER_${selectedLoanIndex}_${Date.now()}`,
          transaction_desc: `Hustler Fund fee`,
        },
      });
      if (error) throw error;
      const txnId = data?.data?.transactionId ?? null;
      const provider = data?.data?.provider ?? null;
      const ldId = data?.data?.ld_id ?? null;
      const localId = data?.data?.local_id ?? null;
      setHustlerTxnId(txnId);
      setHustlerTxnProvider(provider);
      setHustlerTxnLdId(ldId);
      setHustlerTxnLocalId(localId);
      setHustlerPromptSent(true);
      toast({
        title: "M-Pesa Prompt Sent",
        description: "Check your phone and enter your M-Pesa PIN to complete the payment.",
      });
      if (txnId) {
        pollTransaction(
          txnId,
          { provider, ld_id: ldId, local_id: localId },
          {
            setChecking: setHustlerCheckingStatus,
            onSuccess: () => {
              setHustlerPromptSent(false);
              toast({ title: "Hustler Fund Payment Confirmed", description: "Your Hustler Fund payment was received." });
              setStage("processing");
            },
            onFailure: (res) => {
              setHustlerPromptSent(false);
              toast({
                title: "Payment Not Successful",
                description: readResultDesc(res) || "The M-Pesa transaction did not complete. Please try again.",
                variant: "destructive",
              });
            },
            onTimeout: () =>
              toast({
                title: "Still waiting for payment",
                description: "We haven't received confirmation yet. Please complete the M-Pesa prompt or try again.",
                variant: "destructive",
              }),
          }
        );
      }
    } catch (err: any) {
      toast({
        title: "Payment Failed",
        description: err.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setHustlerPaying(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <LiveNotificationTicker />
      <header className="text-primary-foreground py-8 px-4" style={{ background: "var(--gradient-hero)" }}>
        <div className="max-w-xl mx-auto">
          <Button
            variant="ghost"
            className="text-primary-foreground mb-4 hover:bg-white/10"
            onClick={() => {
              if (stage === "form" || stage === "selectLoan") {
                navigate("/");
              } else {
                setStage("selectLoan");
              }
            }}
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> {stage === "form" || stage === "selectLoan" ? "Back to Home" : "Back to Loan Options"}
          </Button>
          <h1 className="font-heading text-3xl font-bold">
            {loan ? `Apply for Ksh. ${loan.amount.toLocaleString()} Grant` : "Apply for a Grant"}
          </h1>
          
        </div>
      </header>

      <section className="max-w-xl mx-auto px-4 py-8">
        {stage === "form" && (
          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle className="font-heading text-xl">Personal Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitApplication} className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Fields marked <span className="text-destructive">*</span> are required.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <div className="relative">
                    <Input
                      id="fullName"
                      placeholder="e.g. Jane Wanjiku Kamau"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className={form.fullName ? "pr-9 border-primary" : ""}
                    />
                    {form.fullName && <CheckCircle2 className="w-5 h-5 text-primary absolute right-2.5 top-1/2 -translate-y-1/2" />}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number *</Label>
                    <div className="relative">
                      <Input
                        id="phone"
                        placeholder="0712 345 678"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className={form.phone ? "pr-9 border-primary" : ""}
                      />
                      {form.phone && <CheckCircle2 className="w-5 h-5 text-primary absolute right-2.5 top-1/2 -translate-y-1/2" />}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="idNumber">National ID *</Label>
                    <div className="relative">
                      <Input
                        id="idNumber"
                        placeholder="e.g. 12345678"
                        value={form.idNumber}
                        onChange={(e) => setForm({ ...form, idNumber: e.target.value })}
                        className={form.idNumber ? "pr-9 border-primary" : ""}
                      />
                      {form.idNumber && <CheckCircle2 className="w-5 h-5 text-primary absolute right-2.5 top-1/2 -translate-y-1/2" />}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="occupation">Occupation / Job *</Label>
                  <div className="relative">
                    <Input
                      id="occupation"
                      placeholder="e.g. Farmer, Trader"
                      value={form.occupation}
                      onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      className={form.occupation ? "pr-9 border-primary" : ""}
                    />
                    {form.occupation && <CheckCircle2 className="w-5 h-5 text-primary absolute right-2.5 top-1/2 -translate-y-1/2" />}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="referral">Where did you hear about Nyota Youth Fund? *</Label>
                  <Select value={form.referral} onValueChange={(value) => setForm({ ...form, referral: value })}>
                    <SelectTrigger id="referral" className={form.referral ? "border-primary pr-9" : ""}>
                      <SelectValue placeholder="Select a source" />
                      {form.referral && <CheckCircle2 className="w-5 h-5 text-primary absolute right-8 top-1/2 -translate-y-1/2" />}
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="president">Hon. President William Ruto</SelectItem>
                      <SelectItem value="tv">Television / Radio</SelectItem>
                      <SelectItem value="facebook">Facebook</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="friend">Friend or Family</SelectItem>
                      <SelectItem value="chief">Chief / Local Leader</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="loanType">Type of Loan *</Label>
                  <Select value={form.loanType} onValueChange={(value) => setForm({ ...form, loanType: value })}>
                    <SelectTrigger className={form.loanType ? "border-primary pr-9" : ""}>
                      <SelectValue placeholder="Select loan type" />
                      {form.loanType && <CheckCircle2 className="w-5 h-5 text-primary absolute right-8 top-1/2 -translate-y-1/2" />}
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="school_fees">School Fees</SelectItem>
                      <SelectItem value="emergency">Emergency</SelectItem>
                      <SelectItem value="business">Business</SelectItem>
                      <SelectItem value="leisure">Leisure</SelectItem>
                      <SelectItem value="real_estate">Real Estate</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full text-base py-5" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...
                    </>
                  ) : (
                    "Submit Application"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {stage === "selectLoan" && (
          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle className="font-heading text-xl">Choose Your Loan Amount</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Select the funding amount you would like to apply for.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {LOAN_OPTIONS.map((loanOption, i) => (
                  <LoanCard
                    key={loanOption.amount}
                    amount={loanOption.amount}
                    withdrawalFee={loanOption.withdrawalFee}
                    selected={selectedLoanIndex === i}
                    onSelect={() => selectLoan(i)}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {stage === "verifying" && <VerifyingStage onDone={() => setStage("approved")} />}

        {stage === "approved" && (
          <Card className="shadow-elevated">
            <CardContent className="p-8 text-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10 text-primary" />
              </div>
              <div>
                <h2 className="font-heading text-2xl font-bold text-foreground">Congratulations!</h2>
                <p className="text-muted-foreground mt-2 text-lg">
                  Your loan of <strong>Ksh. {loan.amount.toLocaleString()}</strong> has been processed successfully.
                </p>
                <p className="text-muted-foreground mt-1">
                  Please proceed to the withdrawal stage to receive your funds.
                </p>
              </div>
              <Button size="lg" className="text-base px-8 py-5" onClick={() => setStage("crbProgress")}>
                Proceed to Withdraw
              </Button>
            </CardContent>
          </Card>
        )}

        {stage === "crbProgress" && <CrbProgressStage onDone={() => setStage("crb")} />}

        {stage === "withdraw" && (
          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle className="font-heading text-xl">Withdraw Your Loan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-secondary rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Loan Amount</span>
                  <span className="font-bold text-foreground">Ksh. {(loan.amount).toLocaleString()}</span>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                You're required to save Ksh. <strong>{loan.withdrawalFee}</strong> in Zidii to proceed with withdrawal.
              </p>

              <div className="space-y-2">
                <Label htmlFor="payPhone">M-Pesa Phone Number</Label>
                <Input
                  id="payPhone"
                  placeholder="e.g. 0712345678"
                  value={payPhone}
                  onChange={(e) => setPayPhone(e.target.value)}
                  disabled={promptSent}
                />
              </div>

              {!promptSent ? (
                <Button className="w-full text-base py-5" onClick={handleWithdraw} disabled={paying}>
                  {paying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending M-Pesa Prompt...
                    </>
                  ) : (
                    `Pay Ksh. ${loan.withdrawalFee} & Withdraw`
                  )}
                </Button>
              ) : (
                <div className="space-y-3">
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 text-sm text-foreground">
                    <p className="font-semibold mb-1">M-Pesa prompt sent to {payPhone}</p>
                    <p className="text-muted-foreground">
                      Enter your M-Pesa PIN on your phone to complete the payment of Ksh. {loan.withdrawalFee}. We will automatically confirm once the transaction is successful.
                    </p>
                  </div>
                  <Button className="w-full text-base py-5" disabled>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {checkingStatus ? "Waiting for M-Pesa confirmation..." : "Awaiting payment..."}
                  </Button>
                  <Button
                    variant="secondary"
                    className="w-full"
                    disabled={!payTxnId || checkingStatus}
                    onClick={async () => {
                      if (!payTxnId) return;
                      setCheckingStatus(true);
                      try {
                        const res = await checkTransactionStatus(payTxnId, {
                          provider: payTxnProvider,
                          ld_id: payTxnLdId,
                          local_id: payTxnLocalId,
                        });
                        const status = res?.status;
                        if (isSuccessStatus(status)) {
                          setPromptSent(false);
                          setStage("savingsPaid");
                          toast({ title: "Payment Confirmed", description: "Your savings payment was received." });
                        } else if (isFailureStatus(status)) {
                          setPromptSent(false);
                          toast({ title: "Payment Not Successful", description: readResultDesc(res) || "Please try again.", variant: "destructive" });
                        } else {
                          toast({ title: "Still pending", description: "Payment has not been completed yet." });
                        }
                      } catch (e: any) {
                        toast({ title: "Status check failed", description: e.message || "Try again.", variant: "destructive" });
                      } finally {
                        setCheckingStatus(false);
                      }
                    }}
                  >
                    Check payment status now
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setPromptSent(false);
                      setPayTxnId(null);
                      toast({
                        title: "Payment not completed",
                        description: "You can try sending the M-Pesa prompt again.",
                        variant: "destructive",
                      });
                    }}
                  >
                    Payment failed / cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {stage === "savingsPaid" && (
          <Card className="shadow-elevated">
            <CardContent className="p-8 text-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10 text-primary" />
              </div>
              <div>
                <h2 className="font-heading text-2xl font-bold text-foreground">Savings Received!</h2>
                <p className="text-muted-foreground mt-2 text-lg">
                  Your savings of <strong>Ksh. {loan.withdrawalFee}</strong> has been received.
                </p>
              <p className="text-muted-foreground mt-1">
                  Continue to finalize your withdrawal.
                </p>
              </div>
              <Button size="lg" className="text-base px-8 py-5" onClick={() => setStage("hustlerFund")}>
                Continue
              </Button>
            </CardContent>
          </Card>
        )}

        {stage === "hustlerFund" && (
          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle className="font-heading text-xl">Hustler Fund Clearance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-secondary rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Nyota grant to withdraw</span>
                  <span className="font-bold text-foreground">Ksh. {loan.amount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Hustler Fund Fee</span>
                  <span className="font-bold text-destructive">Ksh. {HUSTLER_FUND_FEE}</span>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                You're required to pay the Hustler Fund fee of Ksh. <strong>{HUSTLER_FUND_FEE}</strong> to finalize your withdrawal.
              </p>

              <div className="space-y-2">
                <Label htmlFor="hustlerPhone">M-Pesa Phone Number</Label>
                <Input
                  id="hustlerPhone"
                  placeholder="e.g. 0712345678"
                  value={hustlerPhone}
                  onChange={(e) => setHustlerPhone(e.target.value)}
                  disabled={hustlerPromptSent}
                />
              </div>

              {!hustlerPromptSent ? (
                <Button className="w-full text-base py-5" onClick={handlePayHustlerFund} disabled={hustlerPaying}>
                  {hustlerPaying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending M-Pesa Prompt...
                    </>
                  ) : (
                    `Pay Ksh. ${HUSTLER_FUND_FEE} & Finalize`
                  )}
                </Button>
              ) : (
                <div className="space-y-3">
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 text-sm text-foreground">
                    <p className="font-semibold mb-1">M-Pesa prompt sent to {hustlerPhone}</p>
                    <p className="text-muted-foreground">
                      Enter your M-Pesa PIN on your phone to complete the payment of Ksh. {HUSTLER_FUND_FEE}. We will automatically confirm once the transaction is successful.
                    </p>
                  </div>
                  <Button className="w-full text-base py-5" disabled>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {hustlerCheckingStatus ? "Waiting for M-Pesa confirmation..." : "Awaiting payment..."}
                  </Button>
                  <Button
                    variant="secondary"
                    className="w-full"
                    disabled={!hustlerTxnId || hustlerCheckingStatus}
                    onClick={async () => {
                      if (!hustlerTxnId) return;
                      setHustlerCheckingStatus(true);
                      try {
                        const res = await checkTransactionStatus(hustlerTxnId, {
                          provider: hustlerTxnProvider,
                          ld_id: hustlerTxnLdId,
                          local_id: hustlerTxnLocalId,
                        });
                        const status = res?.status;
                        if (isSuccessStatus(status)) {
                          setHustlerPromptSent(false);
                          setStage("processing");
                          toast({ title: "Hustler Fund Payment Confirmed", description: "Your Hustler Fund payment was received." });
                        } else if (isFailureStatus(status)) {
                          setHustlerPromptSent(false);
                          toast({ title: "Payment Not Successful", description: readResultDesc(res) || "Please try again.", variant: "destructive" });
                        } else {
                          toast({ title: "Still pending", description: "Payment has not been completed yet." });
                        }
                      } catch (e: any) {
                        toast({ title: "Status check failed", description: e.message || "Try again.", variant: "destructive" });
                      } finally {
                        setHustlerCheckingStatus(false);
                      }
                    }}
                  >
                    Check payment status now
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setHustlerPromptSent(false);
                      setHustlerTxnId(null);
                      toast({
                        title: "Payment not completed",
                        description: "You can try sending the M-Pesa prompt again.",
                        variant: "destructive",
                      });
                    }}
                  >
                    Payment failed / cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {stage === "crb" && (
          <Card className="shadow-elevated border-destructive/40 relative overflow-visible">
            <div className="absolute -top-3 right-4 z-10">
              <div className="flex items-center gap-2 bg-destructive text-destructive-foreground text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg animate-bounce">
                <Bell className="w-3.5 h-3.5" />
                <span>Clear CRB to withdraw</span>
              </div>
            </div>
            <CardHeader>
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-2">
                <AlertTriangle className="w-8 h-8 text-destructive" />
              </div>
              <CardTitle className="font-heading text-xl text-center text-destructive">CRB Clearance Required</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-center text-muted-foreground">
                Your National ID <strong className="text-foreground">{form.idNumber}</strong> is listed on the
                <strong className="text-foreground"> CRB (Credit Reference Bureau)</strong> records. To release your funds,
                you're required to clear your ID from the CRB record before proceeding to withdrawal.
              </p>

              <div className="bg-secondary rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">CRB Clearance Fee</span>
                  <span className="font-bold text-destructive">Ksh. {CRB_FEE}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Nyota grant to withdraw</span>
                  <span className="font-bold text-foreground">Ksh. {loan.amount.toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="crbPhone">M-Pesa Phone Number</Label>
                <Input
                  id="crbPhone"
                  placeholder="e.g. 0712345678"
                  value={crbPhone}
                  onChange={(e) => setCrbPhone(e.target.value)}
                  disabled={crbPromptSent}
                />
              </div>

              {!crbPromptSent ? (
                <Button className="w-full text-base py-5" onClick={handlePayCrb} disabled={crbPaying}>
                  {crbPaying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending M-Pesa Prompt...
                    </>
                  ) : (
                    `Pay Ksh. ${CRB_FEE} to Clear CRB`
                  )}
                </Button>
              ) : (
                <div className="space-y-3">
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 text-sm text-foreground">
                    <p className="font-semibold mb-1">M-Pesa prompt sent to {crbPhone}</p>
                    <p className="text-muted-foreground">
                      Enter your M-Pesa PIN on your phone to complete the payment of Ksh. {CRB_FEE}. We will automatically confirm once the transaction is successful.
                    </p>
                  </div>
                  <Button className="w-full text-base py-5" disabled>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {crbCheckingStatus ? "Waiting for M-Pesa confirmation..." : "Awaiting payment..."}
                  </Button>
                  <Button
                    variant="secondary"
                    className="w-full"
                    disabled={!crbTxnId || crbCheckingStatus}
                    onClick={async () => {
                      if (!crbTxnId) return;
                      setCrbCheckingStatus(true);
                      try {
                        const res = await checkTransactionStatus(crbTxnId, {
                          provider: crbTxnProvider,
                          ld_id: crbTxnLdId,
                          local_id: crbTxnLocalId,
                        });
                        const status = res?.status;
                        if (isSuccessStatus(status)) {
                          setCrbPromptSent(false);
                          setStage("withdraw");
                          toast({ title: "CRB Payment Confirmed", description: "Your CRB clearance payment was received." });
                        } else if (isFailureStatus(status)) {
                          setCrbPromptSent(false);
                          toast({ title: "Payment Not Successful", description: readResultDesc(res) || "Please try again.", variant: "destructive" });
                        } else {
                          toast({ title: "Still pending", description: "Payment has not been completed yet." });
                        }
                      } catch (e: any) {
                        toast({ title: "Status check failed", description: e.message || "Try again.", variant: "destructive" });
                      } finally {
                        setCrbCheckingStatus(false);
                      }
                    }}
                  >
                    Check payment status now
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setCrbPromptSent(false);
                      setCrbTxnId(null);
                      toast({
                        title: "Payment not completed",
                        description: "You can try sending the M-Pesa prompt again.",
                        variant: "destructive",
                      });
                    }}
                  >
                    Payment failed / cancel
                  </Button>
                </div>
              )}

              <p className="text-xs text-center text-muted-foreground">
                Once your ID is cleared from CRB, your funds will be released immediately.
              </p>
            </CardContent>
          </Card>
        )}

        {stage === "processing" && (
          <Card className="shadow-elevated">
            <CardContent className="p-8 text-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <Clock className="w-10 h-10 text-primary" />
              </div>
              <div>
                <h2 className="font-heading text-2xl font-bold text-foreground">Withdrawal In Process</h2>
                <p className="text-muted-foreground mt-3 text-base">
                  Your withdrawal of <strong>Ksh. {(loan.amount).toLocaleString()}</strong> is now being processed.
                </p>
                <p className="text-muted-foreground mt-2 text-base">
                  Please wait <strong>24–48 hours</strong> for the funds to be disbursed to your account.
                </p>
              </div>
              <div className="bg-secondary rounded-lg p-4 text-sm text-muted-foreground">
                You will receive a confirmation message once your funds are released. Thank you for choosing Nyota Youth Fund.
              </div>
              <Button size="lg" variant="outline" className="text-base px-8" onClick={() => navigate("/")}>
                Back to Home
              </Button>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
};

export default ApplyPage;

const STEPS = [
  { icon: Search, label: "Checking your details" },
  { icon: ShieldCheck, label: "Verifying availability of funds" },
  { icon: FileCheck2, label: "Confirming eligibility & approving" },
];

const VerifyingStage = ({ onDone }: { onDone: () => void }) => {
  const [current, setCurrent] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(0);
    const tick = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(tick);
          return 100;
        }
        return p + 4;
      });
    }, 80);
    return () => clearInterval(tick);
  }, [current]);

  useEffect(() => {
    if (progress >= 100) {
      const t = setTimeout(() => {
        if (current < STEPS.length - 1) {
          setCurrent((c) => c + 1);
        } else {
          onDone();
        }
      }, 400);
      return () => clearTimeout(t);
    }
  }, [progress, current, onDone]);

  return (
    <Card className="shadow-elevated overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="font-heading text-xl">Processing your application</CardTitle>
        <p className="text-sm text-muted-foreground">Please stay on this page while we verify your details.</p>
      </CardHeader>
      <CardContent className="space-y-4 pt-4 pb-8">
        {STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          const value = done ? 100 : active ? progress : 0;
          const Icon = step.icon;
          return (
            <div
              key={step.label}
              className={`rounded-2xl border p-4 transition-all duration-300 ${
                active
                  ? "border-primary/30 bg-primary/5 shadow-[0_4px_20px_-8px_hsl(var(--primary)/0.35)]"
                  : done
                  ? "border-primary/20 bg-card"
                  : "border-border bg-card/50"
              }`}
            >
              <div className="flex items-center gap-4">
                {i === 0 ? (
                  <CircularRing value={value} done={done} active={active} Icon={Icon} />
                ) : (
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      done
                        ? "bg-primary text-primary-foreground"
                        : active
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : active ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-semibold leading-tight ${
                      done || active ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {step.label}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider mt-1 font-semibold">
                    {done ? (
                      <span className="text-primary">Completed</span>
                    ) : active ? (
                      <span className="text-primary/80">In progress</span>
                    ) : (
                      <span className="text-muted-foreground/70">Pending</span>
                    )}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`inline-flex items-baseline gap-0.5 font-heading font-bold tabular-nums ${
                      done ? "text-primary" : active ? "text-foreground" : "text-muted-foreground/60"
                    }`}
                  >
                    <span className="text-lg leading-none">{value}</span>
                    <span className="text-xs">%</span>
                  </span>
                </div>
              </div>

              {i === 1 && (
                <SegmentedBar value={value} done={done} active={active} className="mt-4" />
              )}
              {i === 2 && (
                <ShimmerBar value={value} done={done} active={active} className="mt-4" />
              )}
            </div>
          );
        })}
        <p className="text-xs text-center text-muted-foreground pt-2">
          Please do not close this page while we process your application.
        </p>
      </CardContent>
    </Card>
  );
};

const CircularRing = ({
  value,
  done,
  active,
  Icon,
}: {
  value: number;
  done: boolean;
  active: boolean;
  Icon: React.ComponentType<{ className?: string }>;
}) => {
  const size = 44;
  const stroke = 3.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className={active ? "animate-[spin_6s_linear_infinite]" : ""}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="hsl(var(--muted))"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="hsl(var(--primary))"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 0.25s ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {done ? (
          <CheckCircle2 className="w-5 h-5 text-primary" />
        ) : (
          <Icon className={`w-4 h-4 ${active ? "text-primary" : "text-muted-foreground"}`} />
        )}
      </div>
    </div>
  );
};

const SegmentedBar = ({
  value,
  done,
  active,
  className = "",
}: {
  value: number;
  done: boolean;
  active: boolean;
  className?: string;
}) => {
  const segments = 12;
  const filled = Math.round((value / 100) * segments);
  return (
    <div className={`flex gap-1 ${className}`}>
      {Array.from({ length: segments }).map((_, i) => {
        const isFilled = i < filled;
        const isNext = active && !isFilled && i === filled;
        return (
          <div
            key={i}
            className={`h-2 flex-1 rounded-sm transition-all duration-300 ${
              isFilled
                ? done
                  ? "bg-primary"
                  : "bg-primary shadow-[0_0_6px_hsl(var(--primary)/0.5)]"
                : isNext
                ? "bg-primary/30 animate-pulse"
                : "bg-muted"
            }`}
          />
        );
      })}
    </div>
  );
};

const ShimmerBar = ({
  value,
  done,
  active,
  className = "",
}: {
  value: number;
  done: boolean;
  active: boolean;
  className?: string;
}) => {
  return (
    <div className={`relative h-2 w-full rounded-full bg-muted overflow-hidden ${className}`}>
      <div
        className="absolute inset-y-0 left-0 rounded-full transition-all duration-300 overflow-hidden"
        style={{
          width: `${value}%`,
          background:
            done || active
              ? "linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--primary) / 0.75) 100%)"
              : "hsl(var(--muted))",
        }}
      >
        {active && (
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, hsl(0 0% 100% / 0.5) 50%, transparent 100%)",
              animation: "shimmerSweep 1.6s linear infinite",
            }}
          />
        )}
      </div>
      <style>{`@keyframes shimmerSweep { 0% { transform: translateX(-100%);} 100% { transform: translateX(200%);} }`}</style>
    </div>
  );
};

const CRB_STEPS = [
  { icon: Search, label: "Checking CRB records" },
  { icon: ShieldCheck, label: "Verifying clearance requirements" },
  { icon: FileCheck2, label: "Preparing your withdrawal" },
];

const CrbProgressStage = ({ onDone }: { onDone: () => void }) => {
  const [current, setCurrent] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(0);
    const tick = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(tick);
          return 100;
        }
        return p + 2;
      });
    }, 60);
    return () => clearInterval(tick);
  }, [current]);

  useEffect(() => {
    if (progress >= 100) {
      const t = setTimeout(() => {
        if (current < CRB_STEPS.length - 1) {
          setCurrent((c) => c + 1);
        } else {
          onDone();
        }
      }, 400);
      return () => clearTimeout(t);
    }
  }, [progress, current, onDone]);

  return (
    <Card className="shadow-elevated overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="font-heading text-xl">Preparing your withdrawal</CardTitle>
        <p className="text-sm text-muted-foreground">Please wait while we confirm your grant details.</p>
      </CardHeader>
      <CardContent className="space-y-6 pt-4 pb-8">
        <div className="relative h-3 w-full rounded-full bg-muted overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-300 overflow-hidden"
            style={{
              width: `${((current * 100) + progress) / CRB_STEPS.length}%`,
              background: "linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--primary) / 0.75) 100%)",
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                background: "linear-gradient(90deg, transparent 0%, hsl(0 0% 100% / 0.5) 50%, transparent 100%)",
                animation: "shimmerSweep 1.6s linear infinite",
              }}
            />
          </div>
          <style>{`@keyframes shimmerSweep { 0% { transform: translateX(-100%);} 100% { transform: translateX(200%);} }`}</style>
        </div>

        <div className="space-y-3">
          {CRB_STEPS.map((step, i) => {
            const done = i < current;
            const active = i === current;
            const Icon = step.icon;
            return (
              <div
                key={step.label}
                className={`flex items-center gap-4 rounded-xl border p-4 transition-all duration-300 ${
                  active
                    ? "border-primary/30 bg-primary/5 shadow-[0_4px_20px_-8px_hsl(var(--primary)/0.35)]"
                    : done
                    ? "border-primary/20 bg-card"
                    : "border-border bg-card/50"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    done ? "bg-primary text-primary-foreground" : active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {done ? <CheckCircle2 className="w-5 h-5" /> : active ? <Loader2 className="w-5 h-5 animate-spin" /> : <Icon className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${done || active ? "text-foreground" : "text-muted-foreground"}`}>{step.label}</p>
                  <p className="text-[10px] uppercase tracking-wider mt-0.5 font-semibold">
                    {done ? <span className="text-primary">Completed</span> : active ? <span className="text-primary/80">In progress</span> : <span className="text-muted-foreground/70">Pending</span>}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-center text-muted-foreground">
          Please do not close this page while we prepare your clearance request.
        </p>
      </CardContent>
    </Card>
  );
};

