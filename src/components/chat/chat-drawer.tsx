"use client";

import { useRef, useEffect, useState, useMemo, useCallback } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { X, Loader2, Send, AlertCircle, Paperclip, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { ChatMessage } from "./chat-message";

interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  assistantName: string;
  assistantColor: string;
  onNameChange: (name: string) => void;
  onColorChange: (color: string) => void;
}

const SUGGESTIONS = [
  "How much rent came in this month?",
  "What's owed back to me?",
  "What's the safe surplus across all properties?",
  "Show me this month's expenses for Flat A",
];

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
const PDF_TYPES = ["application/pdf"];
const CSV_TYPES = ["text/csv", "text/plain"];

export function ChatDrawer({
  isOpen,
  onClose,
  assistantName,
  assistantColor,
  onNameChange,
  onColorChange,
}: ChatDrawerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadAll = useStore((s) => s.loadAll);
  const [inputValue, setInputValue] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsName, setSettingsName] = useState("");
  const [settingsTone, setSettingsTone] = useState("");

  const AVATAR_COLORS = [
    { hex: "#2D6A4F", label: "Forest" },
    { hex: "#1B4965", label: "Navy" },
    { hex: "#7B2D8B", label: "Plum" },
    { hex: "#B5651D", label: "Amber" },
    { hex: "#C2185B", label: "Rose" },
    { hex: "#455A64", label: "Slate" },
  ];

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat" }),
    []
  );

  const { messages, sendMessage, status, error } = useChat({
    id: "clearsight-assistant",
    transport,
    onFinish: ({ message }) => {
      const needsSync = message.parts?.some(
        (part) => {
          if (part.type === "dynamic-tool" && part.state === "output-available") {
            const output = part.output as Record<string, unknown> | undefined;
            // Check if persona was updated — update header name
            if (output?.persona_updated) {
              const p = output.persona_updated as Record<string, string>;
              if (p.name) onNameChange(p.name);
            }
            return output?.sync_needed === true;
          }
          return false;
        }
      );
      if (needsSync) {
        loadAll();
      }
    },
    onError: (err) => {
      console.error("[chat onError]", err);
      setApiError(
        err.message?.includes("API_KEY") || err.message?.includes("not configured")
          ? "Add ANTHROPIC_API_KEY to .env.local to enable the assistant."
          : `Error: ${err.message || err.name || "Unknown"}`
      );
    },
  });

  const isStreaming = status === "streaming" || status === "submitted";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const handleSend = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;
      setInputValue("");
      setApiError(null);
      sendMessage({ text: trimmed });
    },
    [isStreaming, sendMessage]
  );

  const handleFormSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      handleSend(inputValue);
    },
    [inputValue, handleSend]
  );

  const handleFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const isCSV = CSV_TYPES.includes(file.type) || file.name.endsWith(".csv") || file.name.endsWith(".txt");
      const isImage = IMAGE_TYPES.includes(file.type);
      const isPdf = PDF_TYPES.includes(file.type);

      if (isCSV) {
        // CSV: read as text, send inline
        const reader = new FileReader();
        reader.onload = (event) => {
          const csvText = event.target?.result as string;
          if (!csvText?.trim()) return;

          const lines = csvText.trim().split("\n").filter((l) => l.trim());
          const rowCount = Math.max(0, lines.length - 1);

          const message = `I've uploaded a bank statement CSV (${file.name}, ${rowCount} rows). Please review these transactions, categorise them, match them to the correct properties, and show me a summary before importing.\n\n\`\`\`csv\n${csvText}\n\`\`\``;
          handleSend(message);
        };
        reader.readAsText(file);
      } else if (isImage || isPdf) {
        // Image/PDF: send to parse-document API, then relay extraction to chat
        setIsUploading(true);
        setApiError(null);
        try {
          const base64 = await fileToBase64(file);
          const res = await fetch("/api/parse-document", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              file: base64,
              filename: file.name,
              mimeType: file.type,
            }),
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || `Upload failed (${res.status})`);
          }

          const { extracted, filename } = await res.json();

          // Build a message with the extracted data so the agent can review and file it
          const lines = [
            `I've uploaded a receipt/invoice (${filename}). Here's what was extracted:`,
            "",
            `- **Amount**: ${extracted.amount != null ? `£${Number(extracted.amount).toFixed(2)}` : "not found"}`,
            `- **Date**: ${extracted.date || "not found"}`,
            `- **Supplier**: ${extracted.supplier || "not found"}`,
            `- **Description**: ${extracted.description || "not found"}`,
            `- **Suggested category**: ${extracted.category_suggestion || "unknown"}`,
            `- **Expense**: ${extracted.is_expense ? "yes" : "no"}`,
            `- **Confidence**: ${extracted.confidence || "unknown"}`,
            "",
            "Please review this and suggest which property it belongs to. I'll confirm before you file it.",
          ];

          handleSend(lines.join("\n"));
        } catch (err) {
          setApiError(
            err instanceof Error ? err.message : "Could not process the document."
          );
        } finally {
          setIsUploading(false);
        }
      } else {
        setApiError("Unsupported file type. Please upload a CSV, image, or PDF.");
      }

      // Reset file input
      e.target.value = "";
    },
    [handleSend]
  );

  const handleSaveSettings = useCallback(() => {
    const parts: string[] = [];
    if (settingsName.trim()) {
      parts.push(`Please change your name to "${settingsName.trim()}".`);
      // Optimistic update for header + floating button
      onNameChange(settingsName.trim());
    }
    if (settingsTone.trim()) {
      parts.push(`And adjust your tone to be: ${settingsTone.trim()}.`);
    }
    // Colour is applied instantly (client-only, no AI call needed)
    if (parts.length > 0) {
      handleSend(parts.join(" "));
    }
    setShowSettings(false);
    setSettingsName("");
    setSettingsTone("");
  }, [settingsName, settingsTone, handleSend]);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-40 md:bg-transparent md:pointer-events-none"
          onClick={onClose}
        />
      )}

      <div
        className={cn(
          "fixed top-0 right-0 h-full w-full md:w-[400px] z-50 bg-surface border-l border-border shadow-xl flex flex-col transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-[14px] font-semibold text-white shrink-0"
              style={{ backgroundColor: assistantColor }}
            >
              {(assistantName || "C")[0].toUpperCase()}
            </div>
            <div>
              <p className="text-[15px] font-medium text-text-primary">
                {assistantName}
              </p>
              <p className="text-[11px] text-text-muted">Estate Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className="p-1.5 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
              title="Assistant settings"
            >
              <Settings size={16} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Settings panel (slides in below header) */}
        {showSettings && (
          <div className="border-b border-border px-5 py-4 bg-surface-elevated space-y-3">
            <p className="text-[13px] font-medium text-text-primary">
              Personalise your assistant
            </p>
            <div>
              <label className="text-[12px] text-text-muted block mb-1">Name</label>
              <input
                value={settingsName}
                onChange={(e) => setSettingsName(e.target.value)}
                placeholder={assistantName}
                className="w-full bg-surface border border-border rounded px-3 py-2 text-[13px] text-text-primary placeholder:text-text-muted outline-none focus:border-border-strong"
              />
            </div>
            <div>
              <label className="text-[12px] text-text-muted block mb-1">Personality</label>
              <input
                value={settingsTone}
                onChange={(e) => setSettingsTone(e.target.value)}
                placeholder="e.g. warm and friendly, like a trusted aunt"
                className="w-full bg-surface border border-border rounded px-3 py-2 text-[13px] text-text-primary placeholder:text-text-muted outline-none focus:border-border-strong"
              />
            </div>
            <div>
              <label className="text-[12px] text-text-muted block mb-1.5">Colour</label>
              <div className="flex gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => onColorChange(c.hex)}
                    title={c.label}
                    className={cn(
                      "w-7 h-7 rounded-full border-2 transition-all",
                      assistantColor === c.hex
                        ? "border-text-primary scale-110"
                        : "border-transparent hover:scale-110"
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={!settingsName.trim() && !settingsTone.trim()}
                className="px-3 py-1.5 text-[13px] bg-accent text-white rounded hover:bg-accent/90 disabled:opacity-50 transition-colors"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-3 py-1.5 text-[13px] text-text-muted hover:text-text-primary transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4">
          {messages.length === 0 && !apiError && (
            <div className="flex flex-col items-center justify-center h-full">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center text-[20px] font-semibold text-white mb-3"
                style={{ backgroundColor: assistantColor }}
              >
                {(assistantName || "C")[0].toUpperCase()}
              </div>
              <p className="text-[13px] text-text-muted mb-4">
                How can I help with the estate today?
              </p>
              <div className="space-y-2 w-full max-w-[300px]">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSend(s)}
                    className="block w-full border border-border rounded px-4 py-2.5 text-left text-[13px] text-text-secondary hover:bg-surface-elevated hover:text-text-primary transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              assistantName={assistantName}
              assistantColor={assistantColor}
            />
          ))}

          {isStreaming &&
            messages.length > 0 &&
            messages[messages.length - 1]?.role === "user" && (
              <div className="flex items-center gap-2 py-2">
                <Loader2 size={14} className="animate-spin text-text-muted" />
                <span className="text-[13px] text-text-muted">Thinking...</span>
              </div>
            )}

          {isUploading && (
            <div className="flex items-center gap-2 py-2">
              <Loader2 size={14} className="animate-spin text-text-muted" />
              <span className="text-[13px] text-text-muted">
                Reading document...
              </span>
            </div>
          )}

          {(apiError || error) && (
            <div className="mt-2 border border-destructive/20 bg-destructive-light rounded p-3 flex items-start gap-2">
              <AlertCircle size={14} className="text-destructive mt-0.5 shrink-0" />
              <span className="text-[13px] text-destructive">
                {apiError || error?.message || "Something went wrong."}
              </span>
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleFormSubmit} className="border-t border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt,.jpg,.jpeg,.png,.webp,.pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming || isUploading}
              title="Upload CSV, receipt, or invoice"
              className="p-2 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated disabled:opacity-50 transition-colors"
            >
              <Paperclip size={18} />
            </button>
            <input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask about the estate..."
              disabled={isStreaming || isUploading}
              className="flex-1 bg-surface-elevated border border-border rounded px-4 py-2.5 text-[14px] text-text-primary placeholder:text-text-muted outline-none focus:border-border-strong disabled:opacity-50 transition-colors"
            />
            <button
              type="submit"
              disabled={isStreaming || isUploading || !inputValue.trim()}
              className="p-2 rounded text-accent hover:bg-accent-light disabled:text-text-muted disabled:hover:bg-transparent transition-colors"
            >
              <Send size={18} />
            </button>
          </div>
          <p className="text-[11px] text-text-muted mt-2 ml-1">
            Attach a CSV, receipt, or invoice with the paperclip.
          </p>
        </form>
      </div>
    </>
  );
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
