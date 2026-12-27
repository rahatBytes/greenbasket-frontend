import type { AiProduct } from '@/types/api';

export type ChatHistoryEntry = { role: 'user' | 'assistant'; content: string };

export type ChatItemStatus = 'complete' | 'streaming' | 'error' | 'stopped';

export type ChatItem = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: AiProduct[];
  status: ChatItemStatus;
  errorMessage?: string;
  retryable?: boolean;
};

export type ChatPhase = 'idle' | 'thinking' | 'searching' | 'streaming';

export const QUICK_PROMPTS = [
  'Weekly grocery list',
  'Chicken biryani ingredients',
  'Healthy breakfast',
  'Under ৳500',
] as const;

export const WELCOME_TEXT =
  'Hi! I can help with meal ideas, grocery lists and products available at GreenBasket.';

export const MAX_MESSAGE_LENGTH = 500;

export type SseFrame = { event: string; data: string };

/**
 * Parse one Server-Sent Events frame (one block separated by a blank line).
 * Supports multi-line `data:` fields and ignores comments.
 */
export function parseSseFrame(frame: string): SseFrame | null {
  let event = 'message';
  const dataLines: string[] = [];

  for (const rawLine of frame.split(/\r?\n/)) {
    if (!rawLine || rawLine.startsWith(':')) continue;
    const separator = rawLine.indexOf(':');
    const field = separator === -1 ? rawLine : rawLine.slice(0, separator);
    let value = separator === -1 ? '' : rawLine.slice(separator + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') event = value;
    else if (field === 'data') dataLines.push(value);
  }

  if (dataLines.length === 0) return null;
  return { event, data: dataLines.join('\n') };
}
