import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const RULES = [
  { label: 'At least 6 characters', test: (value: string) => value.length >= 6 },
  { label: 'One uppercase letter (A–Z)', test: (value: string) => /[A-Z]/.test(value) },
  { label: 'One lowercase letter (a–z)', test: (value: string) => /[a-z]/.test(value) },
];

export default function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="mt-2 grid gap-1.5" aria-live="polite" aria-label="Password requirements">
      {RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.label} className="flex items-center gap-1.5 text-xs">
            <span
              className={cn(
                'flex size-4 items-center justify-center rounded-full',
                met ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
              )}
            >
              {met ? <Check className="size-2.5" aria-hidden="true" /> : <X className="size-2.5" aria-hidden="true" />}
            </span>
            <span className={met ? 'text-foreground' : 'text-muted-foreground'}>{rule.label}</span>
          </li>
        );
      })}
    </ul>
  );
}
