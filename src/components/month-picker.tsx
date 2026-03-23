"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonthLong, getPreviousMonth, getNextMonth } from "@/lib/format";

interface MonthPickerProps {
  value: string;
  onChange: (month: string) => void;
}

export function MonthPicker({ value, onChange }: MonthPickerProps) {
  return (
    <div className="inline-flex items-center gap-2 bg-surface border border-border rounded px-1 py-1">
      <button
        onClick={() => onChange(getPreviousMonth(value))}
        className="p-1.5 rounded hover:bg-surface-elevated transition-colors text-text-secondary hover:text-text-primary"
        aria-label="Previous month"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="text-[15px] font-medium text-text-primary min-w-[140px] text-center">
        {formatMonthLong(value)}
      </span>
      <button
        onClick={() => onChange(getNextMonth(value))}
        className="p-1.5 rounded hover:bg-surface-elevated transition-colors text-text-secondary hover:text-text-primary"
        aria-label="Next month"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
