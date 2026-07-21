import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

interface Props {
  provider: "palpluss" | "nestlink";
}

const PaymentTest = ({ provider }: Props) => {
  const [phone, setPhone] = useState("254");
  const [amount, setAmount] = useState("1");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const submit = async () => {
    setLoading(true);
    setResult(null);
    const { data, error } = await supabase.functions.invoke("palpluss-payment", {
      body: {
        phone,
        amount: Number(amount),
        forceProvider: provider,
        transaction_desc: `Test ${provider}`,
      },
    });
    setResult(error ? { error: error.message, data } : data);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-md p-6 space-y-4">
        <h1 className="text-2xl font-bold capitalize">{provider} payment test</h1>
        <div className="space-y-2">
          <Label>Phone (254XXXXXXXXX)</Label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Amount (Ksh)</Label>
          <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <Button onClick={submit} disabled={loading} className="w-full">
          {loading ? "Sending..." : `Send STK via ${provider}`}
        </Button>
        {result && (
          <pre className="text-xs bg-muted p-3 rounded overflow-auto max-h-96 whitespace-pre-wrap break-all">
            {JSON.stringify(result, null, 2)}
          </pre>
        )}
      </Card>
    </div>
  );
};

export default PaymentTest;