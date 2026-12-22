import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Provider = "zetupay-payment" | "nestlink-payment" | "palpluss-payment" | "paynecta-payment";

const PROVIDERS: { value: Provider; label: string }[] = [
  { value: "zetupay-payment", label: "ZetuPay" },
  { value: "nestlink-payment", label: "NestLink" },
  { value: "palpluss-payment", label: "Palpluss (legacy)" },
  { value: "paynecta-payment", label: "Paynecta (legacy)" },
];

const Admin = () => {
  const { toast } = useToast();
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [provider, setProvider] = useState<Provider>("zetupay-payment");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [txnId, setTxnId] = useState("");

  const formatPhone = (raw: string) => {
    let p = raw.replace(/\s+/g, "").replace(/^\+/, "");
    if (p.startsWith("0")) p = "254" + p.slice(1);
    return p;
  };

  const handleTest = async () => {
    if (!phone || !amount) {
      toast({ title: "Missing fields", description: "Enter phone and amount.", variant: "destructive" });
      return;
    }

    setLoading(true);
    setResponse(null);
    try {
      const { data, error } = await supabase.functions.invoke(provider, {
        body: {
          phone: formatPhone(phone),
          amount: Number(amount),
          local_id: `ADMIN_TEST_${Date.now()}`,
          transaction_desc: `Admin test payment`,
        },
      });
      if (error) throw error;
      setResponse(data);
      // Try to capture a transaction id for status checks
      const id =
        data?.paymentKey || data?.transactionId || data?.transaction_id || data?.ld_id ||
        data?.data?.paymentKey ||
        data?.data?.ld_id || data?.data?.transactionId || data?.data?.id || "";
      if (id) setTxnId(String(id));
      toast({ title: "Request sent", description: "Check response below and your phone." });
    } catch (err: any) {
      setResponse({ error: err.message });
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!txnId) {
      toast({ title: "No transaction", description: "Send a test payment first.", variant: "destructive" });
      return;
    }
    setChecking(true);
    try {
      const { data, error } = await supabase.functions.invoke(provider, {
        body: { action: "status", transactionId: txnId },
      });
      if (error) throw error;
      setResponse(data);
      toast({ title: "Status fetched", description: "See response below." });
    } catch (err: any) {
      setResponse({ error: err.message });
      toast({ title: "Status check failed", description: err.message, variant: "destructive" });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-xl mx-auto">
        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle className="font-heading text-2xl">Admin · Payment Test</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Payment Provider</Label>
              <Select value={provider} onValueChange={(v) => setProvider(v as Provider)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PROVIDERS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Customer payments try ZetuPay first, then NestLink after a safe rejection.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" placeholder="0712345678" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" type="number" placeholder="10" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={handleTest} disabled={loading || checking}>
                {loading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</>) : "Send STK Push"}
              </Button>
              <Button variant="outline" onClick={handleCheckStatus} disabled={loading || checking || !txnId}>
                {checking ? (<Loader2 className="w-4 h-4 animate-spin" />) : (<><RefreshCw className="w-4 h-4 mr-2" /> Check Status</>)}
              </Button>
            </div>

            {txnId && (
              <p className="text-xs text-muted-foreground break-all">Transaction ID: {txnId}</p>
            )}

            {response && (
              <pre className="bg-secondary p-4 rounded-lg text-xs overflow-auto max-h-96">
                {JSON.stringify(response, null, 2)}
              </pre>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Admin;
