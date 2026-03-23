"use client";

interface ChatButtonProps {
  onClick: () => void;
  isOpen: boolean;
  assistantName?: string;
  assistantColor?: string;
}

export function ChatButton({
  onClick,
  isOpen,
  assistantName = "Clearsight",
  assistantColor = "#2D6A4F",
}: ChatButtonProps) {
  if (isOpen) return null;

  const initial = (assistantName || "C")[0].toUpperCase();

  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg hover:opacity-90 transition-opacity"
      style={{ backgroundColor: assistantColor }}
      title={`Open ${assistantName}`}
      aria-label={`Open ${assistantName} assistant`}
    >
      <span className="text-[18px] font-semibold leading-none">{initial}</span>
    </button>
  );
}
