"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "./sidebar";
import { useStore } from "@/lib/store";
import { ChatButton } from "@/components/chat/chat-button";
import { ChatDrawer } from "@/components/chat/chat-drawer";

export function AppShell({ children }: { children: React.ReactNode }) {
  const loadAll = useStore((s) => s.loadAll);
  const isLoading = useStore((s) => s.isLoading);
  const [chatOpen, setChatOpen] = useState(false);
  const [assistantName, setAssistantName] = useState("Clearsight");
  const [assistantColor, setAssistantColor] = useState("#2D6A4F");

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Cmd+J / Ctrl+J to toggle chat
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "j") {
        e.preventDefault();
        setChatOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="ml-60 min-h-screen">
        <div className="max-w-5xl mx-auto px-8 py-8">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-text-muted text-[15px]">Loading...</p>
            </div>
          ) : (
            children
          )}
        </div>
      </main>
      <ChatButton
        isOpen={chatOpen}
        onClick={() => setChatOpen(true)}
        assistantName={assistantName}
        assistantColor={assistantColor}
      />
      <ChatDrawer
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        assistantName={assistantName}
        assistantColor={assistantColor}
        onNameChange={setAssistantName}
        onColorChange={setAssistantColor}
      />
    </div>
  );
}
