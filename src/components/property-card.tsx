"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Pencil, Trash2, Check, X } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { Property, Transaction, Reimbursement } from "@/types";
import { buildSurplusInput, calculateSafeSurplus } from "@/lib/calculations";
import { useStore } from "@/lib/store";

interface PropertyCardProps {
  property: Property;
  transactions: Transaction[];
  reimbursements: Reimbursement[];
  taxReservePercent: number;
}

export function PropertyCard({
  property,
  transactions,
  reimbursements,
  taxReservePercent,
}: PropertyCardProps) {
  const updateProperty = useStore((s) => s.updateProperty);
  const deleteProperty = useStore((s) => s.deleteProperty);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(property.nickname || property.name);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const propTxns = transactions.filter((t) => t.property_id === property.id);
  const propReimb = reimbursements.filter((r) => r.property_id === property.id);

  const income = propTxns
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount_pence, 0);
  const expenses = propTxns
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount_pence, 0);

  const surplusInput = buildSurplusInput(propTxns, propReimb, taxReservePercent);
  const surplus = calculateSafeSurplus(surplusInput);

  const handleSaveNickname = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== (property.nickname || property.name)) {
      updateProperty(property.id, { nickname: trimmed });
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditValue(property.nickname || property.name);
    setIsEditing(false);
  };

  const handleDelete = () => {
    deleteProperty(property.id);
    setShowDeleteConfirm(false);
  };

  const hasRent = income > 0;

  return (
    <div className="group/card cs-card p-5 relative">
      {/* Delete confirmation overlay */}
      {showDeleteConfirm && (
        <div className="absolute inset-0 bg-surface/95 rounded flex items-center justify-center z-10 border border-destructive/20">
          <div className="text-center px-6">
            <p className="text-[14px] text-text-primary mb-1">
              Remove {property.nickname || property.name}?
            </p>
            <p className="text-[12px] text-text-muted mb-4">
              This will also remove its transactions and reimbursements.
            </p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 text-[13px] rounded border border-border text-text-secondary hover:bg-surface-elevated transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 text-[13px] rounded bg-destructive text-white hover:bg-destructive/90 transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="flex items-center gap-1.5">
              <input
                ref={inputRef}
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSaveNickname();
                  if (e.key === "Escape") handleCancelEdit();
                }}
                className="cs-heading bg-surface-elevated border border-border rounded px-2 py-0.5 outline-none focus:border-accent w-full max-w-[200px]"
              />
              <button
                onClick={handleSaveNickname}
                className="p-1 rounded text-success hover:bg-success-light transition-colors"
                title="Save"
              >
                <Check size={16} />
              </button>
              <button
                onClick={handleCancelEdit}
                className="p-1 rounded text-text-muted hover:bg-surface-elevated transition-colors"
                title="Cancel"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h3 className="cs-heading">{property.nickname || property.name}</h3>
              <button
                onClick={() => setIsEditing(true)}
                className="p-1 rounded text-text-muted opacity-0 group-hover/card:opacity-100 hover:text-text-primary hover:bg-surface-elevated transition-all"
                title="Rename"
              >
                <Pencil size={14} />
              </button>
            </div>
          )}
          {property.address && (
            <p className="text-text-muted text-sm mt-0.5">
              {property.address}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 ml-2">
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="p-1.5 rounded text-text-muted opacity-0 group-hover/card:opacity-100 hover:text-destructive hover:bg-destructive-light transition-all"
            title="Remove property"
          >
            <Trash2 size={14} />
          </button>
          <Link
            href={`/property/${property.id}`}
            className="p-1.5 rounded text-text-muted hover:text-accent transition-colors"
          >
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>

      <div className="flex gap-6 text-sm text-text-secondary mb-3">
        {property.tenant_name && (
          <span>Tenant: {property.tenant_name}</span>
        )}
        {property.agent_name && <span>Agent: {property.agent_name}</span>}
      </div>

      <div className="grid grid-cols-3 gap-4 pt-3 border-t border-border">
        <div>
          <p className="cs-label text-xs mb-1">Rent In</p>
          <p className="cs-amount text-success">
            {hasRent ? `+${formatCurrency(income)}` : "Not yet received"}
          </p>
        </div>
        <div>
          <p className="cs-label text-xs mb-1">Expenses</p>
          <p className="cs-amount text-destructive">
            {expenses > 0 ? `-${formatCurrency(expenses)}` : formatCurrency(0)}
          </p>
        </div>
        <div>
          <p className="cs-label text-xs mb-1">Safe Surplus</p>
          <p className="cs-amount text-accent">
            {formatCurrency(Math.max(0, surplus.safeSurplusPence))}
          </p>
        </div>
      </div>
    </div>
  );
}
