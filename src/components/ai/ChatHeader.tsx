'use client';

import { Sparkles, X } from 'lucide-react';

export default function ChatHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex shrink-0 items-center gap-3 bg-gradient-to-r from-[#14532d] via-[#166534] to-[#14532d] px-4 py-3.5 text-green-50 shadow-sm dark:from-[#0b2a19] dark:via-[#0f3320] dark:to-[#0b2a19]">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-lime ring-1 ring-white/10">
        <Sparkles className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold leading-tight">AI Grocery Assistant</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-green-100/80">
          <span className="size-1.5 rounded-full bg-lime" aria-hidden="true" />
          Online · Powered by GreenBasket
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close AI Grocery Assistant"
        className="flex size-9 shrink-0 items-center justify-center rounded-xl text-green-50 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
      >
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
