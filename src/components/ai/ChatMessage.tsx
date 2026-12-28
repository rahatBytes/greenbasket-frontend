'use client';

import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogIn,
  Package,
  PlusCircle,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Store,
  TriangleAlert,
  UserRound,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ThinkingIndicator from '@/components/ai/ThinkingIndicator';
import ProductSuggestion from '@/components/ai/ProductSuggestion';
import type { ChatItem } from '@/components/ai/chatTypes';

const ACTION_ICONS: Record<string, LucideIcon> = {
  login: LogIn,
  shop: ShoppingBag,
  cart: ShoppingCart,
  checkout: CreditCard,
  orders: Package,
  dashboard: LayoutDashboard,
  store: Store,
  'add-product': PlusCircle,
  'manager-orders': ClipboardList,
  managers: Users,
  stores: Store,
  transactions: ReceiptText,
  profile: UserRound,
};

type ChatMessageProps = {
  item: ChatItem;
  searching: boolean;
  showRetry: boolean;
  retryDisabled: boolean;
  onRetry: () => void;
  onNavigate: () => void;
};

export default function ChatMessage({
  item,
  searching,
  showRetry,
  retryDisabled,
  onRetry,
  onNavigate,
}: ChatMessageProps) {
  if (item.role === 'user') {
    return (
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-[#14532d] px-3.5 py-2.5 text-sm leading-relaxed text-green-50 dark:bg-primary dark:text-primary-foreground">
        <p className="whitespace-pre-wrap break-words">{item.content}</p>
      </div>
    );
  }

  const isStreaming = item.status === 'streaming';
  const products = item.products ?? [];
  const actions = item.actions?.length ? item.actions : item.action ? [item.action] : [];

  return (
    <div className="mr-auto w-fit max-w-[92%] space-y-2">
      <div className="rounded-2xl rounded-bl-md bg-[#E7F3EC] px-3.5 py-2.5 text-sm leading-relaxed text-foreground dark:bg-secondary">
        {item.content ? (
          <div className="break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children }) => <p className="mb-1.5 leading-relaxed last:mb-0">{children}</p>,
                ul: ({ children }) => (
                  <ul className="mb-1.5 list-disc space-y-1 pl-4 last:mb-0">{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol className="mb-1.5 list-decimal space-y-1 pl-4 last:mb-0">{children}</ol>
                ),
                li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                h1: ({ children }) => <p className="mb-1.5 font-semibold">{children}</p>,
                h2: ({ children }) => <p className="mb-1.5 font-semibold">{children}</p>,
                h3: ({ children }) => <p className="mb-1.5 font-semibold">{children}</p>,
                a: ({ children, href }) => (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary underline underline-offset-2"
                  >
                    {children}
                  </a>
                ),
                code: ({ children }) => (
                  <code className="rounded bg-black/5 px-1 py-0.5 font-mono text-[12px] dark:bg-white/10">
                    {children}
                  </code>
                ),
              }}
            >
              {item.content}
            </ReactMarkdown>
            {isStreaming && (
              <span
                className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-primary align-middle"
                aria-hidden="true"
              />
            )}
          </div>
        ) : isStreaming ? (
          <ThinkingIndicator label={searching ? 'Searching the catalog…' : 'Thinking…'} />
        ) : null}

        {isStreaming && item.content && products.length === 0 && searching && (
          <div className="mt-2">
            <ThinkingIndicator label="Searching the catalog…" />
          </div>
        )}
      </div>

      {actions.length > 0 && item.status === 'complete' && (
        <div className="flex flex-wrap gap-1.5">
          {actions.map((action, index) => {
            const Icon = ACTION_ICONS[action.type] ?? ShoppingBag;
            const primary = index === 0 && (action.type === 'login' || action.type === 'checkout' || action.type === 'cart');
            return (
              <Link
                key={`${item.id}-${action.type}-${action.href}`}
                href={action.href}
                onClick={onNavigate}
                className={
                  primary
                    ? 'inline-flex items-center gap-1.5 rounded-xl bg-[#14532d] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90'
                    : 'inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50'
                }
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {action.label}
              </Link>
            );
          })}
        </div>
      )}

      {products.length > 0 && (
        <div className="space-y-2">
          {products.map((product) => (
            <ProductSuggestion key={`${item.id}-${product.productId}`} product={product} onNavigate={onNavigate} />
          ))}
        </div>
      )}

      {item.status === 'error' && (
        <div className="rounded-2xl rounded-bl-md border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm">
          <p className="flex items-start gap-1.5 leading-relaxed text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{item.errorMessage || 'Something went wrong. Please try again.'}</span>
          </p>
          {showRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              disabled={retryDisabled}
              className="mt-2 h-8 rounded-lg text-xs font-semibold"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Try again
            </Button>
          )}
        </div>
      )}

      {item.status === 'stopped' && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Response stopped.</span>
          {showRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={retryDisabled}
              className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 transition-colors hover:underline disabled:opacity-50"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}
