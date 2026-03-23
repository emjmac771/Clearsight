"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  List,
  FileText,
  Receipt,
  Download,
  Building2,
  Pencil,
  Check,
  X,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";

const navItems = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/transactions", label: "Ledger", icon: List },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/reimbursements", label: "Reimbursements", icon: Receipt },
  { href: "/export", label: "Export", icon: Download },
];

function SidebarPropertyItem({
  property,
  isActive,
}: {
  property: { id: string; nickname: string; name: string };
  isActive: boolean;
}) {
  const updateProperty = useStore((s) => s.updateProperty);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(property.nickname || property.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== (property.nickname || property.name)) {
      updateProperty(property.id, { nickname: trimmed });
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(property.nickname || property.name);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-1 px-3 py-1.5">
        <Building2 size={18} strokeWidth={1.5} className="text-text-muted shrink-0" />
        <input
          ref={inputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSave();
            if (e.key === "Escape") handleCancel();
          }}
          onBlur={handleSave}
          className="flex-1 min-w-0 bg-surface-elevated border border-border rounded px-1.5 py-0.5 text-[14px] text-text-primary outline-none focus:border-accent"
        />
        <button
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleSave}
          className="p-0.5 rounded text-success hover:bg-success-light transition-colors"
        >
          <Check size={14} />
        </button>
        <button
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleCancel}
          className="p-0.5 rounded text-text-muted hover:bg-surface-elevated transition-colors"
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="group/prop flex items-center">
      <Link
        href={`/property/${property.id}`}
        className={cn(
          "flex-1 flex items-center gap-3 px-3 py-2.5 rounded text-[15px] transition-colors",
          isActive
            ? "bg-accent-light text-accent font-medium border-l-2 border-accent"
            : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
        )}
      >
        <Building2 size={18} strokeWidth={1.5} />
        {property.nickname || property.name}
      </Link>
      <button
        onClick={() => setIsEditing(true)}
        className="p-1.5 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors opacity-0 group-hover/prop:opacity-100"
        title="Rename"
      >
        <Pencil size={12} />
      </button>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const properties = useStore((s) => s.properties);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-60 border-r border-border bg-background flex flex-col z-30">
      <div className="px-6 py-6">
        <Link href="/" className="block">
          <span
            className="text-xl tracking-wide"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Clearsight
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-3">
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded text-[15px] transition-colors",
                  isActive
                    ? "bg-accent-light text-accent font-medium border-l-2 border-accent"
                    : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                )}
              >
                <item.icon size={18} strokeWidth={1.5} />
                {item.label}
              </Link>
            );
          })}
        </div>

        {properties.length > 0 && (
          <>
            <div className="mt-8 mb-2 px-3">
              <span className="cs-label">Properties</span>
            </div>
            <div className="space-y-0.5">
              {properties.map((property) => {
                const isActive = pathname === `/property/${property.id}`;
                return (
                  <SidebarPropertyItem
                    key={property.id}
                    property={property}
                    isActive={isActive}
                  />
                );
              })}
            </div>
          </>
        )}
      </nav>

      <div className="px-3 py-4 border-t border-border">
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex items-center gap-3 px-3 py-2.5 rounded text-[15px] text-text-muted hover:bg-surface-elevated hover:text-text-primary transition-colors w-full"
        >
          <LogOut size={18} strokeWidth={1.5} />
          {loggingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </aside>
  );
}
