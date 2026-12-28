'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import ChatHeader from '@/components/ai/ChatHeader';
import ChatMessageList from '@/components/ai/ChatMessageList';
import ChatComposer from '@/components/ai/ChatComposer';
import {
  MAX_MESSAGE_LENGTH,
  parseSseFrame,
  type ChatAction,
  type ChatHistoryEntry,
  type ChatItem,
  type ChatPhase,
} from '@/components/ai/chatTypes';
import type { AiProduct } from '@/types/api';
import { useAuth } from '@/hooks/useAuth';
import { queryKeys } from '@/lib/queryKeys';
import { cn } from '@/lib/utils';

type ChatPanelProps = {
  open: boolean;
  onClose: () => void;
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function ChatPanel({ open, onClose }: ChatPanelProps) {
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const chatRole = role ?? 'guest';
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<ChatPhase>('idle');
  const [rateLimitUntil, setRateLimitUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const abortRef = useRef<AbortController | null>(null);
  const lastAttemptRef = useRef<{ message: string; history: ChatHistoryEntry[] } | null>(null);

  // Abort any active stream when the widget unmounts.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Close on Escape while the panel is open.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Lock page scroll behind the full-screen panel on small screens.
  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia('(max-width: 639px)');
    const apply = () => {
      document.body.style.overflow = media.matches ? 'hidden' : '';
    };
    apply();
    media.addEventListener('change', apply);
    return () => {
      media.removeEventListener('change', apply);
      document.body.style.overflow = '';
    };
  }, [open]);

  // Countdown for rate limiting (never auto-retries).
  useEffect(() => {
    if (!rateLimitUntil) return;
    setNow(Date.now());
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= rateLimitUntil) setRateLimitUntil(null);
    }, 500);
    return () => window.clearInterval(timer);
  }, [rateLimitUntil]);

  const rateLimitRemaining = rateLimitUntil ? Math.max(0, Math.ceil((rateLimitUntil - now) / 1000)) : 0;
  const busy = phase !== 'idle';

  const runStream = useCallback(async (message: string, history: ChatHistoryEntry[]) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    lastAttemptRef.current = { message, history };

    const assistantId = makeId('assistant');
    setMessages((previous) => [
      ...previous,
      { id: assistantId, role: 'assistant', content: '', products: [], status: 'streaming' },
    ]);
    setPhase('thinking');

    const updateAssistant = (updater: (item: ChatItem) => ChatItem) => {
      setMessages((previous) => previous.map((item) => (item.id === assistantId ? updater(item) : item)));
    };

    const applyRateLimit = (secondsRaw: number, customMessage?: string) => {
      const seconds = Number.isFinite(secondsRaw) && secondsRaw > 0 ? Math.min(600, Math.ceil(secondsRaw)) : 60;
      setRateLimitUntil(Date.now() + seconds * 1000);
      setNow(Date.now());
      updateAssistant((item) => ({
        ...item,
        status: 'error',
        errorMessage: customMessage || `Too many requests right now. Please try again in ${seconds} seconds.`,
        retryable: true,
      }));
    };

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || '/api/v1';
      const response = await fetch(`${baseUrl}/ai/stream`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({ message, history: history.length > 0 ? history : undefined }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let code: string | undefined;
        let serverMessage = '';
        try {
          const body = (await response.json()) as {
            message?: string;
            code?: string;
            error?: { code?: string; message?: string };
          };
          code = body?.error?.code ?? body?.code;
          serverMessage = body?.message ?? body?.error?.message ?? '';
        } catch {
          // Non-JSON error body.
        }
        if (response.status === 429 || code === 'RATE_LIMITED') {
          const retryAfter = Number(response.headers.get('Retry-After'));
          const seconds = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(600, Math.ceil(retryAfter)) : 60;
          applyRateLimit(seconds, `Too many requests right now. Please try again in ${seconds} seconds.`);
          return;
        }
        throw new Error(serverMessage || 'The assistant is unavailable right now. Please try again.');
      }

      if (!response.body) {
        throw new Error('The assistant did not send a response. Please try again.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finished = false;

      const hasContent = (item: ChatItem) => Boolean(item.content.trim()) || (item.products?.length ?? 0) > 0;

      const handleFrame = (frame: string) => {
        const parsed = parseSseFrame(frame);
        if (!parsed) return;

        let payload: Record<string, unknown> = {};
        try {
          payload = JSON.parse(parsed.data) as Record<string, unknown>;
        } catch {
          return;
        }

        switch (parsed.event) {
          case 'status': {
            const next = String(payload.status ?? '');
            if (next.startsWith('search')) setPhase('searching');
            else if (next === 'streaming') setPhase('streaming');
            else setPhase('thinking');
            break;
          }
          case 'products': {
            const items = Array.isArray(payload.items) ? (payload.items as AiProduct[]) : [];
            updateAssistant((item) => ({ ...item, products: items }));
            break;
          }
          case 'actions':
          case 'action': {
            const rawList = Array.isArray(payload.actions)
              ? (payload.actions as Partial<ChatAction>[])
              : payload.action
                ? [payload.action as Partial<ChatAction>]
                : [];
            const actions: ChatAction[] = rawList
              .filter(
                (raw): raw is ChatAction =>
                  Boolean(raw) &&
                  typeof raw.href === 'string' &&
                  raw.href.startsWith('/') &&
                  typeof raw.label === 'string' &&
                  raw.label.trim().length > 0
              )
              .slice(0, 4)
              .map((raw) => ({
                type: typeof raw.type === 'string' && raw.type ? raw.type : 'link',
                label: raw.label.trim(),
                href: raw.href,
              }));
            if (actions.length > 0) {
              updateAssistant((item) => ({ ...item, actions, action: actions[0] }));
            }
            break;
          }
          case 'cart_updated': {
            if (payload.updated) {
              void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
            }
            break;
          }
          case 'delta': {
            const text = typeof payload.text === 'string' ? payload.text : '';
            if (text) {
              setPhase('streaming');
              updateAssistant((item) => ({ ...item, content: item.content + text }));
            }
            break;
          }
          case 'done': {
            finished = true;
            setPhase('idle');
            updateAssistant((item) => {
              const ok = hasContent(item);
              return {
                ...item,
                status: ok ? 'complete' : 'error',
                errorMessage: ok ? undefined : 'The assistant did not return a reply. Please try again.',
                retryable: !ok,
              };
            });
            break;
          }
          case 'error': {
            finished = true;
            const code = String(payload.code ?? '');
            const messageText = typeof payload.message === 'string' ? payload.message : '';
            if (code === 'RATE_LIMITED') {
              applyRateLimit(60, messageText || undefined);
              setPhase('idle');
            } else {
              setPhase('idle');
              updateAssistant((item) => ({
                ...item,
                status: 'error',
                errorMessage: messageText || 'Something went wrong. Please try again.',
                retryable: true,
              }));
            }
            break;
          }
          default:
            break;
        }
      };

      while (true) {
        const { value, done: streamDone } = await reader.read();
        if (streamDone) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() ?? '';
        for (const frame of frames) {
          if (finished) break;
          if (frame.trim()) handleFrame(frame);
        }
        if (finished) {
          try {
            await reader.cancel();
          } catch {
            // Stream already closed.
          }
          break;
        }
      }

      if (!finished) {
        buffer += decoder.decode();
        if (buffer.trim()) handleFrame(buffer);
      }

      if (!finished && !controller.signal.aborted) {
        setPhase('idle');
        updateAssistant((item) => {
          if (item.status !== 'streaming') return item;
          const ok = hasContent(item);
          return {
            ...item,
            status: ok ? 'complete' : 'error',
            errorMessage: ok ? undefined : 'The assistant did not respond. Please try again.',
            retryable: !ok,
          };
        });
      }
    } catch (error) {
      if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
        updateAssistant((item) => (item.status === 'streaming' ? { ...item, status: 'stopped', retryable: true } : item));
      } else {
        const text =
          error instanceof Error && error.message
            ? error.message
            : 'Could not reach the assistant. Please check your connection and try again.';
        updateAssistant((item) => ({ ...item, status: 'error', errorMessage: text, retryable: true }));
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setPhase('idle');
    }
  }, [queryClient]);

  const sendMessage = useCallback(
    (raw: string) => {
      const text = raw.trim().slice(0, MAX_MESSAGE_LENGTH);
      if (!text || phase !== 'idle' || rateLimitRemaining > 0) return;

      const history: ChatHistoryEntry[] = messages
        .filter((item) => item.content.trim() && (item.role === 'user' || item.status === 'complete'))
        .slice(-6)
        .map((item) => ({ role: item.role, content: item.content.slice(0, 1000) }));

      setMessages((previous) => [
        ...previous,
        { id: makeId('user'), role: 'user', content: text, status: 'complete' },
      ]);
      setInput('');
      void runStream(text, history);
    },
    [phase, rateLimitRemaining, messages, runStream]
  );

  const retryLast = useCallback(() => {
    const attempt = lastAttemptRef.current;
    if (!attempt || phase !== 'idle' || rateLimitRemaining > 0) return;
    setMessages((previous) => {
      const last = previous[previous.length - 1];
      if (last && last.role === 'assistant' && (last.status === 'error' || last.status === 'stopped')) {
        return previous.slice(0, -1);
      }
      return previous;
    });
    setRateLimitUntil(null);
    void runStream(attempt.message, attempt.history);
  }, [phase, rateLimitRemaining, runStream]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const quickDisabled = busy || rateLimitRemaining > 0 || Boolean(input.trim());

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI Grocery Assistant"
      className={cn(
        'fixed inset-0 z-50 flex-col overflow-hidden bg-background shadow-2xl sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[600px] sm:w-[390px] sm:rounded-3xl sm:border sm:border-border/80',
        open ? 'flex' : 'hidden'
      )}
    >
      <ChatHeader onClose={onClose} />

      <ChatMessageList
        open={open}
        role={chatRole}
        messages={messages}
        phase={phase}
        onRetry={retryLast}
        retryDisabled={busy || rateLimitRemaining > 0}
        onQuickPrompt={(prompt) => sendMessage(prompt)}
        quickDisabled={quickDisabled}
        onNavigate={onClose}
      />

      <ChatComposer
        value={input}
        onChange={setInput}
        onSend={() => sendMessage(input)}
        onStop={stop}
        busy={busy}
        disabled={rateLimitRemaining > 0}
        remaining={rateLimitRemaining}
      />
    </div>
  );
}
