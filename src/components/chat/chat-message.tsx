"use client";

import type { UIMessage } from "ai";
import { ToolResultCard } from "./tool-result-card";

interface ChatMessageProps {
  message: UIMessage;
  assistantName?: string;
  assistantColor?: string;
}

function isToolPart(
  part: UIMessage["parts"][number]
): part is UIMessage["parts"][number] & {
  type: string;
  toolName?: string;
  toolCallId: string;
  state: string;
  output?: unknown;
  input?: unknown;
} {
  return (
    part.type === "dynamic-tool" ||
    (typeof part.type === "string" && part.type.startsWith("tool-"))
  );
}

function getToolName(part: { type: string; toolName?: string }): string {
  if (part.type === "dynamic-tool" && part.toolName) return part.toolName;
  if (part.type.startsWith("tool-")) return part.type.slice(5);
  return "unknown";
}

export function ChatMessage({ message, assistantName, assistantColor }: ChatMessageProps) {
  const isUser = message.role === "user";
  const initial = (assistantName || "C")[0].toUpperCase();

  return (
    <div className={`mb-4 ${isUser ? "flex justify-end" : ""}`}>
      {!isUser && (
        <div className="flex items-center gap-2 mb-1.5">
          <div
            className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold text-white shrink-0"
            style={{ backgroundColor: assistantColor || "#2D6A4F" }}
          >
            {initial}
          </div>
          <p className="text-[11px] text-text-muted font-medium">
            {assistantName || "Assistant"}
          </p>
        </div>
      )}
      <div className={isUser ? "max-w-[85%]" : "max-w-[95%] pl-7"}>
        {message.parts.map((part, i) => {
          if (part.type === "text" && part.text) {
            return (
              <div
                key={i}
                className={
                  isUser
                    ? "bg-accent-light text-text-primary px-4 py-2.5 rounded text-[14px] leading-relaxed"
                    : "text-[14px] leading-relaxed text-text-primary whitespace-pre-wrap"
                }
              >
                {part.text}
              </div>
            );
          }
          if (isToolPart(part)) {
            const toolPart = part as {
              type: string;
              toolName?: string;
              state: string;
              output?: unknown;
            };
            const toolName = getToolName(toolPart);
            return (
              <ToolResultCard
                key={i}
                toolName={toolName}
                state={toolPart.state}
                output={
                  toolPart.state === "output-available"
                    ? (toolPart.output as Record<string, unknown>)
                    : undefined
                }
              />
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}
