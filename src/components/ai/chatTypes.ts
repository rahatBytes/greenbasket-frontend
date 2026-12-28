import type { AiProduct, Role } from '@/types/api';

export type ChatRole = Role | 'guest';

export type ChatHistoryEntry = { role: 'user' | 'assistant'; content: string };

export type ChatItemStatus = 'complete' | 'streaming' | 'error' | 'stopped';

export type ChatAction = {
  type: string;
  label: string;
  href: string;
};

export type ChatItem = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: AiProduct[];
  actions?: ChatAction[];
  action?: ChatAction;
  status: ChatItemStatus;
  errorMessage?: string;
  retryable?: boolean;
};

export type ChatPhase = 'idle' | 'thinking' | 'searching' | 'streaming';

export const QUICK_PROMPTS_BY_ROLE: Record<ChatRole, readonly string[]> = {
  guest: [
    'Show me fresh fish',
    '৫০০ টাকার বাজার',
    'amake 5000 takar bazar cart e add kore daw',
    'How to create an account?',
  ],
  customer: [
    'আমার অর্ডার স্ট্যাটাস',
    'Show me fresh vegetables',
    'amake 5000 takar bazar cart e add kore daw',
    '৫০০ টাকার বাজার',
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
    'Hey there! Tell me what you need for your grocery run — I can check live prices and stock, build a budget basket, or help you find your way around GreenBasket. Bangla, Banglish or English, all good.',
  customer:
    'Hey! Need a hand with your orders or your next grocery run? Tell me what you want and I can check live prices, add items to your cart or build a basket for your budget.',
  manager:
    'Hey! I can look up your store orders, low stock items and sales, or help you get around the dashboard. What do you need?',
  admin:
    'Hey! Ask me about platform orders, revenue, stores or pending approvals — I will pull the latest numbers for you.',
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
