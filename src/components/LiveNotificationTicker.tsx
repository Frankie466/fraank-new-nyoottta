import { useState, useEffect, useMemo } from "react";

const FIRST_NAMES = [
  "David", "Grace", "Peter", "Mercy", "John", "Lucy", "Samuel", "Alice", "Daniel", "Joy",
  "Brian", "Faith", "Kevin", "Esther", "Dennis", "Nancy", "Collins", "Winnie", "Victor", "Cynthia",
  "Erick", "Purity", "Felix", "Sharon", "Kelvin", "Beatrice", "Moses", "Janet", "Antony", "Caroline",
];

const LAST_INITIALS = ["K.", "M.", "O.", "W.", "N.", "C.", "A.", "B.", "Ch.", "Mw."];

const TOWNS = [
  "Nairobi", "Kisumu", "Nakuru", "Eldoret", "Mombasa", "Thika", "Meru", "Kakamega",
  "Nyeri", "Machakos", "Kericho", "Kitale", "Embu", "Garissa", "Bungoma",
];

const AMOUNTS = [
  7500, 10000, 15000, 17000, 22000, 25000, 30000, 35000, 40000, 46500,
  55000, 70000, 85000, 100000, 120000, 150000, 170000, 185000, 200000,
];

const PREFIXES = ["0712", "0722", "0725", "0733", "0740", "0748", "0759", "0768", "0790", "0110", "0114"];

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

interface Payout {
  id: number;
  name: string;
  town: string;
  amount: number;
  phone: string;
  at: number;
}

let counter = 0;

const makePayout = (ageSeconds: number): Payout => ({
  id: counter++,
  name: `${pick(FIRST_NAMES)} ${pick(LAST_INITIALS)}`,
  town: pick(TOWNS),
  amount: pick(AMOUNTS),
  phone: `${pick(PREFIXES)}*****${Math.floor(Math.random() * 90 + 10)}`,
  at: Date.now() - ageSeconds * 1000,
});

const timeAgo = (at: number) => {
  const s = Math.max(1, Math.floor((Date.now() - at) / 1000));
  if (s < 60) return `${s} sec${s === 1 ? "" : "s"} ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min${m === 1 ? "" : "s"} ago`;
  const h = Math.floor(m / 60);
  return `${h} hr${h === 1 ? "" : "s"} ago`;
};

export const LiveNotificationTicker = () => {
  const initial = useMemo(
    () => Array.from({ length: 6 }, (_, i) => makePayout(40 + i * Math.floor(60 + Math.random() * 240))),
    []
  );
  const [items, setItems] = useState<Payout[]>(initial);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [, setTick] = useState(0);

  // refresh relative timestamps every 10s
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 10000);
    return () => clearInterval(t);
  }, []);

  // rotate items, occasionally injecting a brand-new "just now" payout
  useEffect(() => {
    let cancelled = false;
    const schedule = () => {
      const delay = 4500 + Math.random() * 3500;
      return setTimeout(() => {
        if (cancelled) return;
        setVisible(false);
        setTimeout(() => {
          if (cancelled) return;
          setItems((prev) => {
            if (Math.random() < 0.35) {
              const fresh = makePayout(Math.floor(Math.random() * 25) + 3);
              return [fresh, ...prev].slice(0, 8);
            }
            return prev;
          });
          setIndex((i) => i + 1);
          setVisible(true);
          timer = schedule();
        }, 350);
      }, delay);
    };
    let timer = schedule();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const current = items[index % items.length];
  if (!current) return null;

  return (
    <div className="bg-secondary border-b border-border py-2 px-4 overflow-hidden">
      <div className="max-w-5xl mx-auto flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-70" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
        </span>
        <span
          key={current.id + "-" + index}
          className={`truncate transition-all duration-300 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
          }`}
        >
          <strong className="text-foreground font-medium">{current.name}</strong>
          <span className="hidden sm:inline"> from {current.town}</span>{" "}
          received{" "}
          <strong className="text-foreground font-medium">
            Ksh. {current.amount.toLocaleString()}
          </strong>
          <span className="hidden sm:inline"> on {current.phone}</span> — {timeAgo(current.at)}
        </span>
      </div>
    </div>
  );
};
