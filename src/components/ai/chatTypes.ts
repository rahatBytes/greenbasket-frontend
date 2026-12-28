import type { AiProduct, Role } from '@/types/api';

export type ChatRole = Role | 'guest';

export type ChatHistoryEntry = { role: 'user' | 'assistant'; content: string };

export type ChatItemStatus = 'complete' | 'streaming' | 'error' | 'stopped';

export type ChatAction = {
  type: 'login';
  label: string;
  href: string;
};

export type ChatItem = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: AiProduct[];
  action?: ChatAction;
  status: ChatItemStatus;
  errorMessage?: string;
  retryable?: boolean;
};

export type ChatPhase = 'idle' | 'thinking' | 'searching' | 'streaming';

export const QUICK_PROMPTS_BY_ROLE: Record<ChatRole, readonly string[]> = {
  guest: [
    'Weekly grocery list',
    '৫০০ টাকার বাজার',
    'Chicken biryani ingredients',
    'How to create an account?',
  ],
  customer: [
    'আমার অর্ডার স্ট্যাটাস',
    'How to update my profile?',
    '৫০০ টাকার বাজার',
    'Weekly grocery list',
  ],
  manager: [
    'আমার স্টোরের অর্ডার',
    'Low stock products',
    'Delivered sales summary',
    'Pending orders',
  ],
  admin: [
    'Platform overview',
    'Pending approvals',
    'Order status breakdown',
    'Total revenue',
  ],
};

export const WELCOME_TEXT_BY_ROLE: Record<ChatRole, string> = {
  guest:
    'Hi! Ask me for budget grocery lists, meal ideas or help using GreenBasket — in Bangla, English or Banglish.',
  customer:
    'Hi! Ask me about your orders, profile help or groceries under your budget — in Bangla, English or Banglish.',
  manager:
    'Hi! Ask me about your store orders, low stock or sales — in Bangla, English or Banglish.',
  admin:
    'Hi! Ask me about platform orders, revenue, stores or pending approvals — in Bangla, English or Banglish.',
};

export const QUICK_PROMPTS = QUICK_PROMPTS_BY_ROLE.guest;
export const WELCOME_TEXT = WELCOME_TEXT_BY_ROLE.guest;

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
