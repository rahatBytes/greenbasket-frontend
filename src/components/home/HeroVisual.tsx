import { cn } from '@/lib/utils';

export type HeroVariant = 'veggies' | 'fruits' | 'dairy';

const PANEL_CLASS: Record<HeroVariant, string> = {
  veggies:
    'from-[#e6f4d3] via-[#f6faee] to-[#d3ebbb] dark:from-[#14281b] dark:via-[#0f1f16] dark:to-[#193420]',
  fruits:
    'from-[#fff0dc] via-[#fbfbf2] to-[#ffdfc2] dark:from-[#2a1a0c] dark:via-[#161f15] dark:to-[#34210e]',
  dairy:
    'from-[#e7f3ff] via-[#f6faf5] to-[#f3efe1] dark:from-[#0f1f2c] dark:via-[#111d16] dark:to-[#24271a]',
};

const LABELS: Record<HeroVariant, string> = {
  veggies: 'A paper bag full of fresh vegetables, milk and greens',
  fruits: 'A paper bag full of fresh seasonal fruits',
  dairy: 'Fresh milk, eggs, bread and breakfast essentials',
};

function PaperBag() {
  return (
    <g>
      <ellipse cx="262" cy="382" rx="122" ry="14" fill="#14532d" opacity="0.14" />
      <path
        d="M158 214h208l-18 160q-1.5 12-14 12H190q-12.5 0-14-12z"
        fill="url(#gb-bag)"
      />
      <path d="M158 214h208l-3 26H161z" fill="#000000" opacity="0.10" />
      <path d="M196 240l-8 128" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="7" strokeLinecap="round" />
      <path d="M322 240l9 128" stroke="#7a5527" strokeOpacity="0.18" strokeWidth="7" strokeLinecap="round" />
      <path
        d="M262 330v-30"
        stroke="#14532d"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M262 312c-16-2-26-11-28-24 15 0 26 7 28 24z"
        fill="#14532d"
      />
      <path
        d="M262 318c15-2 24-11 26-23-14 0-24 8-26 23z"
        fill="#166534"
      />
    </g>
  );
}

function FloatingLeaves() {
  return (
    <g>
      <path d="M84 126c-24-6-36-22-36-44 22 2 36 16 36 44z" fill="#84cc16" opacity="0.8" />
      <path d="M438 320c22-6 34-21 35-42-21 2-34 15-35 42z" fill="#166534" opacity="0.35" />
      <path d="M96 340c-15-4-23-14-23-28 14 1 23 10 23 28z" fill="#f97316" opacity="0.55" />
      <circle cx="452" cy="146" r="7" fill="#f97316" opacity="0.55" />
      <circle cx="70" cy="220" r="5" fill="#166534" opacity="0.3" />
      <circle cx="418" cy="62" r="9" fill="#a3e635" opacity="0.7" />
    </g>
  );
}

function Veggies() {
  return (
    <g>
      {/* Leafy greens */}
      <g transform="rotate(-14 196 168)">
        <ellipse cx="196" cy="168" rx="58" ry="46" fill="#3f8f39" />
        <circle cx="168" cy="156" r="26" fill="#5fbb4a" />
        <circle cx="212" cy="146" r="30" fill="#52a943" />
        <circle cx="232" cy="178" r="24" fill="#6cc653" />
        <path d="M176 166c10-10 22-14 36-14" stroke="#2f7a2c" strokeWidth="3" strokeLinecap="round" fill="none" />
      </g>
      {/* Broccoli */}
      <rect x="336" y="196" width="20" height="60" rx="9" fill="#65a30d" />
      <circle cx="326" cy="172" r="26" fill="#2f7d32" />
      <circle cx="362" cy="170" r="25" fill="#35893a" />
      <circle cx="346" cy="146" r="26" fill="#3d9a42" />
      <circle cx="318" cy="148" r="18" fill="#46a84b" />
      {/* Carrot */}
      <g transform="rotate(26 250 195)">
        <path d="M240 148h20l-6 112q-1 8-8 0z" fill="#f97316" />
        <path d="M248 176l4 0M248 198l4 0M248 220l4 0" stroke="#c2410c" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M250 150c-12-12-12-24-6-34 6 10 10 18 10 30 4-14 10-22 20-28-2 14-10 26-24 32z" fill="#3f8f39" />
      </g>
      {/* Milk bottle */}
      <rect x="392" y="118" width="54" height="144" rx="18" fill="#ffffff" stroke="#dbe5dc" strokeWidth="2" />
      <rect x="405" y="102" width="28" height="20" rx="7" fill="#3b82f6" />
      <rect x="397" y="186" width="44" height="42" rx="8" fill="#dbeafe" />
      <path d="M419 214c-7-1-11-5-12-11 7 0 11 4 12 11z" fill="#166534" />
      <path d="M419 216c6-1 10-5 11-10-6 0-10 4-11 10z" fill="#22c55e" />
      <path d="M406 132v40" stroke="#eef2ee" strokeWidth="5" strokeLinecap="round" />
      {/* Yellow bell pepper */}
      <ellipse cx="384" cy="300" rx="38" ry="42" fill="#facc15" />
      <path d="M384 260c-2-10 0-16 6-22" stroke="#65a30d" strokeWidth="6" strokeLinecap="round" />
      <path d="M366 282c-2 16 2 30 10 40M402 282c2 16-2 30-10 40" stroke="#eab308" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M366 292c4-10 10-16 18-18" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" fill="none" />
      <PaperBag />
      {/* Tomatoes in front */}
      <circle cx="152" cy="306" r="36" fill="#e23d28" />
      <circle cx="142" cy="294" r="10" fill="#ffffff" opacity="0.28" />
      <path d="M152 276l-12-8 14-2 6-9 4 10 13 1-10 8 3 12-12-7-12 8z" fill="#3f8f39" />
      <circle cx="190" cy="344" r="24" fill="#d9301c" />
      <circle cx="183" cy="336" r="6" fill="#ffffff" opacity="0.22" />
    </g>
  );
}

function Fruits() {
  return (
    <g>
      {/* Grapes */}
      <g>
        <circle cx="168" cy="150" r="13" fill="#7c3aed" />
        <circle cx="188" cy="140" r="13" fill="#8b5cf6" />
        <circle cx="180" cy="164" r="13" fill="#6d28d9" />
        <circle cx="202" cy="160" r="13" fill="#7c3aed" />
        <circle cx="164" cy="176" r="13" fill="#8b5cf6" />
        <path d="M184 126c0-12 6-20 18-24" stroke="#65a30d" strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* Banana */}
      <path d="M300 138c44-6 74 14 78 58" stroke="#facc15" strokeWidth="26" strokeLinecap="round" fill="none" />
      <path d="M300 134c44-8 78 12 84 56" stroke="#fde047" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.7" />
      <path d="M378 196l8 6" stroke="#854d0e" strokeWidth="6" strokeLinecap="round" />
      {/* Whole apple */}
      <circle cx="238" cy="172" r="44" fill="#e23d28" />
      <path d="M232 132c0-10 4-18 12-24" stroke="#7c2d12" strokeWidth="5" strokeLinecap="round" />
      <path d="M244 128c10-8 22-8 32 0-10 8-22 8-32 0z" fill="#3f8f39" />
      <ellipse cx="222" cy="158" rx="10" ry="14" fill="#ffffff" opacity="0.25" />
      {/* Green apple */}
      <circle cx="302" cy="180" r="36" fill="#84cc16" />
      <ellipse cx="292" cy="168" rx="8" ry="11" fill="#ffffff" opacity="0.3" />
      <path d="M300 146c2-8 7-13 14-16" stroke="#4d7c0f" strokeWidth="4" strokeLinecap="round" />
      {/* Orange */}
      <circle cx="364" cy="182" r="38" fill="#fb923c" />
      <circle cx="352" cy="170" r="14" fill="#fdba74" opacity="0.7" />
      <path d="M364 146c4-8 10-12 18-13" stroke="#7c2d12" strokeWidth="4" strokeLinecap="round" />
      <PaperBag />
      {/* Oranges and strawberry in front */}
      <circle cx="146" cy="320" r="32" fill="#fb923c" />
      <path d="M144 290c3-8 9-12 17-14" stroke="#7c2d12" strokeWidth="4" strokeLinecap="round" />
      <path d="M156 306c8 0 14 4 18 10" stroke="#fdba74" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M372 310c0-20 16-32 34-32s34 12 34 32c0 26-24 44-34 46-10-2-34-20-34-46z" fill="#e11d48" transform="translate(-8 6) scale(0.86)" />
      <path d="M364 322l-10-8 12-2 4-10 6 10 12 0-9 8 3 11-11-6-11 7z" fill="#3f8f39" transform="translate(10 -6)" />
      <circle cx="384" cy="318" r="3" fill="#fde68a" />
      <circle cx="394" cy="334" r="3" fill="#fde68a" />
      <circle cx="378" cy="336" r="3" fill="#fde68a" />
    </g>
  );
}

function Dairy() {
  return (
    <g>
      {/* Bread loaf */}
      <g transform="rotate(-6 362 186)">
        <rect x="286" y="136" width="164" height="96" rx="46" fill="#d99a4e" />
        <rect x="286" y="136" width="164" height="44" rx="22" fill="#e7b069" opacity="0.75" />
        <path d="M318 160c10-8 22-8 32 0M356 160c10-8 22-8 32 0M394 160c10-8 22-8 32 0" stroke="#b97a32" strokeWidth="5" strokeLinecap="round" fill="none" />
      </g>
      {/* Milk bottle */}
      <rect x="194" y="104" width="58" height="158" rx="20" fill="#ffffff" stroke="#dbe5dc" strokeWidth="2" />
      <rect x="208" y="86" width="30" height="22" rx="8" fill="#3b82f6" />
      <rect x="199" y="176" width="48" height="46" rx="9" fill="#dbeafe" />
      <text x="223" y="206" textAnchor="middle" fontSize="16" fontWeight="800" fill="#166534" fontFamily="sans-serif">GB</text>
      <path d="M208 120v42" stroke="#eef2ee" strokeWidth="6" strokeLinecap="round" />
      {/* Orange juice glass */}
      <rect x="392" y="150" width="48" height="124" rx="14" fill="#ffffff" stroke="#dbe5dc" strokeWidth="2" />
      <rect x="398" y="176" width="36" height="92" rx="9" fill="#fdba74" />
      <path d="M414 142l10-54" stroke="#f97316" strokeWidth="6" strokeLinecap="round" />
      {/* Eggs */}
      <g>
        <ellipse cx="112" cy="170" rx="24" ry="30" fill="#fde8c8" />
        <ellipse cx="158" cy="160" rx="24" ry="30" fill="#fff3df" />
        <ellipse cx="136" cy="194" rx="24" ry="30" fill="#fbe3bd" />
        <ellipse cx="124" cy="180" rx="6" ry="9" fill="#ffffff" opacity="0.6" />
      </g>
      <PaperBag />
      {/* Butter dish in front */}
      <rect x="120" y="306" width="92" height="44" rx="12" fill="#ffffff" stroke="#dbe5dc" strokeWidth="2" />
      <rect x="130" y="296" width="72" height="22" rx="8" fill="#fde68a" />
      <path d="M130 318c18-10 36-10 54 0s36 8 54 0" stroke="#facc15" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.6" />
      {/* Honey jar */}
      <rect x="352" y="310" width="60" height="58" rx="14" fill="#fbbf24" />
      <rect x="360" y="296" width="44" height="18" rx="6" fill="#92400e" />
      <rect x="364" y="328" width="36" height="22" rx="6" fill="#fef3c7" />
    </g>
  );
}

export default function HeroVisual({
  variant,
  className,
}: {
  variant: HeroVariant;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[2rem] border border-primary/10 bg-linear-to-br shadow-xl shadow-primary/10',
        PANEL_CLASS[variant],
        className
      )}
    >
      <svg viewBox="0 0 520 420" className="h-full w-full" role="img" aria-label={LABELS[variant]} preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="gb-bag" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e3c08d" />
            <stop offset="100%" stopColor="#c99c64" />
          </linearGradient>
        </defs>
        <circle cx="268" cy="212" r="170" fill="#a3e635" opacity="0.26" />
        <circle cx="420" cy="92" r="54" fill="#166534" opacity="0.09" />
        <circle cx="96" cy="312" r="44" fill="#f97316" opacity="0.10" />
        {variant === 'veggies' && <Veggies />}
        {variant === 'fruits' && <Fruits />}
        {variant === 'dairy' && <Dairy />}
        <FloatingLeaves />
      </svg>
    </div>
  );
}
