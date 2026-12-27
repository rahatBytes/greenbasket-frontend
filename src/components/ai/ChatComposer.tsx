'use client';

import { ArrowUp, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MAX_MESSAGE_LENGTH } from '@/components/ai/chatTypes';
import { cn } from '@/lib/utils';

type ChatComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  busy: boolean;
  disabled: boolean;
  remaining: number;
};

export default function ChatComposer({
  value,
  onChange,
  onSend,
  onStop,
  busy,
  disabled,
  remaining,
}: ChatComposerProps) {
  const canSend = value.trim().length > 0 && !busy && !disabled;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (canSend) onSend();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSend) onSend();
    }
  };

  return (
    <div className="shrink-0 border-t border-border/70 bg-card px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
      {remaining > 0 && (
        <p
          role="status"
          className="mb-2 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
        >
          Too many requests for now. You can send again in {remaining}s.
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <Textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={remaining > 0 ? 'Please wait a moment…' : 'Ask for recipes or groceries…'}
          aria-label="Message the AI Grocery Assistant"
          disabled={remaining > 0}
          className="max-h-28 min-h-11 flex-1 resize-none overflow-y-auto rounded-xl border-border/80 bg-background px-3 py-2.5 text-sm"
        />
        {busy ? (
          <Button
            type="button"
            size="icon"
            onClick={onStop}
            aria-label="Stop response"
            title="Stop response"
            className="size-11 shrink-0 rounded-xl bg-foreground text-background hover:bg-foreground/85"
          >
            <Square className="size-4" fill="currentColor" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            disabled={!canSend}
            aria-label="Send message"
            title="Send message"
            className="size-11 shrink-0 rounded-xl bg-primary text-primary-foreground"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </Button>
        )}
      </form>

      <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
        <span>Powered by Gemini · live prices</span>
        <span
          className={cn(
            'tabular-nums',
            value.length >= MAX_MESSAGE_LENGTH && 'font-semibold text-amber-600 dark:text-amber-400'
          )}
        >
          {value.length}/{MAX_MESSAGE_LENGTH}
        </span>
      </div>
    </div>
  );
}
