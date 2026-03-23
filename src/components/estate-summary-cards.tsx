"use client";

import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

interface SummaryCard {
  label: string;
  amountPence: number;
  variant?: "neutral" | "success" | "destructive" | "accent";
}

interface EstateSummaryCardsProps {
  cards: SummaryCard[];
}

export function EstateSummaryCards({ cards }: EstateSummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {cards.map((card) => (
        <div key={card.label} className="cs-card p-5">
          <p className="cs-label mb-2">{card.label}</p>
          <p
            className={cn(
              "cs-amount-lg",
              card.variant === "success" && "text-success",
              card.variant === "destructive" && "text-destructive",
              card.variant === "accent" && "text-accent"
            )}
          >
            {formatCurrency(card.amountPence)}
          </p>
        </div>
      ))}
    </div>
  );
}
