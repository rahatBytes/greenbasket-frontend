'use client';

import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';

const TEASER_KEY = 'gb-ai-teaser-dismissed';

export default function ChatLauncher({ onOpen }: { onOpen: () => void }) {
  const [teaserVisible, setTeaserVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(TEASER_KEY) !== '1') setTeaserVisible(true);
    } catch {
      setTeaserVisible(true);
    }
  }, []);

  const dismissTeaser = () => {
    setTeaserVisible(false);
    try {
      window.localStorage.setItem(TEASER_KEY, '1');
    } catch {
      // Storage unavailable; the hint just hides for this visit.
    }
  };

  return (
    <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-2.5 sm:bottom-6 sm:right-6">
      {teaserVisible && (
        <div className="relative flex max-w-[240px] items-start gap-2 rounded-2xl border border-border/80 bg-card p-3 pr-7 text-xs leading-relaxed text-foreground shadow-xl shadow-black/10">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>Need meal ideas or grocery recommendations? Ask me!</span>
          <button
            type="button"
            onClick={dismissTeaser}
            aria-label="Dismiss assistant hint"
            className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onOpen}
        aria-label="Open AI Grocery Assistant"
        title="AI Grocery Assistant"
        className="relative flex size-14 items-center justify-center rounded-full bg-[#166534] text-white shadow-xl shadow-primary/30 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50 sm:size-[60px] dark:bg-primary dark:text-primary-foreground"
      >
        <Sparkles className="size-6" aria-hidden="true" />
        <span
          className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-lime text-[9px] font-extrabold text-[#14532d]"
          aria-hidden="true"
        >
          AI
        </span>
      </button>
    </div>
  );
}
