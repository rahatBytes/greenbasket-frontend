'use client';

import { QUICK_PROMPTS } from '@/components/ai/chatTypes';

export default function QuickPrompts({
  onSelect,
  disabled = false,
  prompts = QUICK_PROMPTS,
}: {
  onSelect: (prompt: string) => void;
  disabled?: boolean;
  prompts?: readonly string[];
}) {
  return (
    <div className="flex flex-wrap gap-2" aria-label="Suggested questions">
      {prompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          onClick={() => onSelect(prompt)}
          disabled={disabled}
          className="rounded-full border border-border/80 bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}
