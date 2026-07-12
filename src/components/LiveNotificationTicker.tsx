import { useState, useEffect } from "react";
import { Bell } from "lucide-react";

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

export const LiveNotificationTicker = () => {
  const [noticeIndex, setNoticeIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setNoticeIndex((i) => (i + 1) % NOTIFICATIONS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const current = NOTIFICATIONS[noticeIndex];

  return (
    <div className="bg-secondary border-b border-border py-2 px-4">
      <div className="max-w-5xl mx-auto flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Bell className="w-4 h-4 text-primary shrink-0" />
        <span className="truncate">
          <strong className="text-foreground font-medium">{current.name}</strong>{" "}
          just received{" "}
          <strong className="text-foreground font-medium">
            Ksh. {current.amount.toLocaleString()}
          </strong>{" "}
          — {current.time}
        </span>
      </div>
    </div>
  );
};
