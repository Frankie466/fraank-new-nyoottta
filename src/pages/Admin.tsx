import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const Admin = () => {
  const { toast } = useToast();
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [provider, setProvider] = useState<"payhero-payment" | "palpluss-payment" | "nestlink-payment">("palpluss-payment");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);

  const handleTest = async () => {
    if (!phone || !amount) {
      toast({ title: "Missing fields", description: "Enter phone and amount.", variant: "destructive" });
      return;
    }

    let formattedPhone = phone.replace(/\s+/g, "").replace(/^\+/, "");
    if (formattedPhone.startsWith("0")) formattedPhone = "254" + formattedPhone.slice(1);

    setLoading(true);
    setResponse(null);
    try {
      const { data, error } = await supabase.functions.invoke(provider, {
        body: {
          phone: formattedPhone,
          amount: Number(amount),
          local_id: `ADMIN_TEST_${Date.now()}`,
          transaction_desc: `Admin test payment`,
        },
      });
      if (error) throw error;
      setResponse(data);
      toast({ title: "Request sent", description: "Check response below and your phone." });
    } catch (err: any) {
      setResponse({ error: err.message });
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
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
              <Select value={provider} onValueChange={(v) => setProvider(v as typeof provider)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="palpluss-payment">Palpluss</SelectItem>
                  <SelectItem value="payhero-payment">PayHero</SelectItem>
                  <SelectItem value="nestlink-payment">NestLink</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" placeholder="0712345678" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" type="number" placeholder="10" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <Button className="w-full" onClick={handleTest} disabled={loading}>
              {loading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</>) : "Send STK Push"}
            </Button>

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
