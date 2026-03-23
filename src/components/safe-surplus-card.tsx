"use client";

import { formatCurrency } from "@/lib/format";
import type { SafeSurplusResult } from "@/lib/calculations";
import { cn } from "@/lib/utils";

interface SafeSurplusCardProps {
  result: SafeSurplusResult;
}

export function SafeSurplusCard({ result }: SafeSurplusCardProps) {
  return (
    <div className="cs-card p-6">
      <h3 className="cs-subheading mb-4">Monthly Breakdown</h3>
      <div className="space-y-2">
        {result.breakdown.map((item) => {
          if (item.amountPence === 0) return null;
          return (
            <div
              key={item.label}
              className="flex items-center justify-between py-1.5"
            >
              <span className="text-text-secondary text-[15px]">
                {item.label}
              </span>
              <span
                className={cn(
                  "cs-amount",
                  item.isDeduction ? "text-destructive" : "text-success"
                )}
              >
                {item.isDeduction ? "-" : "+"}
                {formatCurrency(item.amountPence)}
              </span>
            </div>
          );
        })}

        <div className="border-t border-border pt-3 mt-3">
          <div className="flex items-center justify-between">
            <span className="cs-subheading">Safe Surplus</span>
            <span
              className={cn(
                "cs-amount-lg",
                result.safeSurplusPence >= 0 ? "text-accent" : "text-destructive"
              )}
            >
              {formatCurrency(result.safeSurplusPence)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
