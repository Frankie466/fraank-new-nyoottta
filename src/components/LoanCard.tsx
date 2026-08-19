import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";

interface LoanCardProps {
  amount: number;
  withdrawalFee: number;
  selected: boolean;
  onSelect: () => void;
}

const LoanCard = ({ amount, selected, onSelect }: LoanCardProps) => {
  return (
    <Card
      className={`card-sheen cursor-pointer border-border/70 transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated ${
        selected
          ? "ring-2 ring-accent shadow-gold bg-secondary/60"
          : "hover:ring-1 hover:ring-accent/50"
      }`}
      onClick={onSelect}
    >
      <CardContent className="p-6 relative">
        {selected && (
          <div className="absolute top-3 right-3">
            <CheckCircle className="w-6 h-6 text-accent" />
          </div>
        )}
        <p className="text-xs uppercase tracking-widest font-medium text-muted-foreground mb-1">Grant Amount</p>
        <p className="text-3xl font-heading font-bold text-primary">
          Ksh. {amount.toLocaleString()}
        </p>
        <div className="mt-4">
          <div className="flex items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent/15 text-accent-foreground font-medium">
              ⚡ Quick Withdrawal
            </span>
          </div>
        </div>
        <Button
          variant={selected ? "default" : "outline"}
          className="w-full mt-5 font-medium"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
        >
          {selected ? "Selected" : "Select Grant"}
        </Button>
      </CardContent>
    </Card>
  );
};

export default LoanCard;
