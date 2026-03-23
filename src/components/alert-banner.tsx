"use client";

import { AlertTriangle, Info } from "lucide-react";
import type { Alert } from "@/types";
import { cn } from "@/lib/utils";

interface AlertBannerProps {
  alerts: Alert[];
}

export function AlertBanner({ alerts }: AlertBannerProps) {
  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className={cn(
            "flex items-start gap-3 px-4 py-3 rounded text-[14px]",
            alert.type === "warning" && "bg-warning-light text-warning",
            alert.type === "error" && "bg-destructive-light text-destructive",
            alert.type === "info" && "bg-accent-light text-accent"
          )}
        >
          {alert.type === "info" ? (
            <Info size={16} className="mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          )}
          <span>{alert.message}</span>
        </div>
      ))}
    </div>
  );
}
