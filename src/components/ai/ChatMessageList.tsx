'use client';

import { useEffect, useRef } from 'react';
import ChatMessage from '@/components/ai/ChatMessage';
import QuickPrompts from '@/components/ai/QuickPrompts';
import {
  QUICK_PROMPTS_BY_ROLE,
  WELCOME_TEXT_BY_ROLE,
  type ChatItem,
  type ChatPhase,
  type ChatRole,
} from '@/components/ai/chatTypes';

type ChatMessageListProps = {
  open: boolean;
  role: ChatRole;
  messages: ChatItem[];
  phase: ChatPhase;
  onRetry: () => void;
  retryDisabled: boolean;
  onQuickPrompt: (prompt: string) => void;
  quickDisabled: boolean;
  onNavigate: () => void;
};

export default function ChatMessageList({
  open,
  role,
  messages,
  phase,
  onRetry,
  retryDisabled,
  onQuickPrompt,
  quickDisabled,
  onNavigate,
}: ChatMessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const lastCountRef = useRef(messages.length);

  useEffect(() => {
    if (messages.length > lastCountRef.current) stickRef.current = true;
    lastCountRef.current = messages.length;
    if (stickRef.current) {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [open, messages, phase]);

  useEffect(() => {
    if (open && stickRef.current) {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [open]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const searching = phase === 'searching';

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#F8FAF4] px-3.5 py-4 dark:bg-background"
      aria-live="polite"
      aria-label="Conversation"
    >
      <div className="mr-auto w-fit max-w-[92%] rounded-2xl rounded-bl-md border border-primary/15 bg-gradient-to-br from-[#E7F3EC] to-[#F6FBF8] px-3.5 py-3 text-sm leading-relaxed text-foreground shadow-sm dark:from-secondary dark:to-secondary/60">
        {WELCOME_TEXT_BY_ROLE[role]}
      </div>

      <QuickPrompts
        prompts={QUICK_PROMPTS_BY_ROLE[role]}
        onSelect={onQuickPrompt}
        disabled={quickDisabled}
      />

      {messages.map((item, index) => (
        <ChatMessage
          key={item.id}
          item={item}
          searching={searching}
          showRetry={index === messages.length - 1 && Boolean(item.retryable)}
          retryDisabled={retryDisabled}
          onRetry={onRetry}
          onNavigate={onNavigate}
        />
      ))}
    </div>
  );
}
