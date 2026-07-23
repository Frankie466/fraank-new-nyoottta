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
      className={`cursor-pointer transition-all duration-300 hover:shadow-elevated ${
        selected
          ? "ring-2 ring-primary shadow-elevated"
          : "hover:ring-1 hover:ring-primary/40"
      }`}
      onClick={onSelect}
    >
      <CardContent className="p-6 relative">
        {selected && (
          <div className="absolute top-3 right-3">
            <CheckCircle className="w-6 h-6 text-primary" />
          </div>
        )}
        <p className="text-sm font-medium text-muted-foreground mb-1">Grant Amount</p>
        <p className="text-3xl font-heading font-bold text-foreground">
          Ksh. {amount.toLocaleString()}
        </p>
        <div className="mt-4">
          <div className="flex items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 text-primary font-medium">
              ⚡ Quick Disbursement
            </span>
          </div>
        </div>
        <Button
          variant={selected ? "default" : "outline"}
          className="w-full mt-4"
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
