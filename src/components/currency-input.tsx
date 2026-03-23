"use client";

import { useState } from "react";

interface CurrencyInputProps {
  value: number; // pence
  onChange: (pence: number) => void;
  id?: string;
  placeholder?: string;
  className?: string;
}

export function CurrencyInput({
  value,
  onChange,
  id,
  placeholder = "0.00",
  className = "",
}: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = useState(
    value > 0 ? (value / 100).toFixed(2) : ""
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.]/g, "");
    setDisplayValue(raw);
    const parsed = parseFloat(raw);
    if (!isNaN(parsed)) {
      onChange(Math.round(parsed * 100));
    } else {
      onChange(0);
    }
  };

  const handleBlur = () => {
    if (value > 0) {
      setDisplayValue((value / 100).toFixed(2));
    }
  };

  return (
    <div className={`relative ${className}`}>
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[15px]">
        &pound;
      </span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        className="w-full pl-7 pr-3 py-2.5 min-h-[44px] border border-border rounded bg-surface text-text-primary text-[15px] focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 tabular-nums"
      />
    </div>
  );
}
