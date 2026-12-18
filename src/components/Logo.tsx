/* TaleemBridge brand mark: an open book, a learner rising from it with a graduation cap,
 * and a gold star above — drawn as inline SVG so it stays sharp and costs no network. */

const TEAL = '#0e3f4c';
const GREEN = '#1f8a5b';
const GOLD = '#e0a82e';

export function LogoMark({ className = 'size-10', title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 120 104" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id="tb-page" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3aa776" />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
        <linearGradient id="tb-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b9a69" />
          <stop offset="1" stopColor="#16704a" />
        </linearGradient>
      </defs>
      {/* star */}
      <path d="M60 2l3.1 6.6 7.1.8-5.3 4.9 1.5 7.1L60 17.8l-6.4 3.6 1.5-7.1-5.3-4.9 7.1-.8z" fill={GOLD} />
      {/* book cover */}
      <path d="M3 52c22-8 42-4 57 9 15-13 35-17 57-9v40c-22-7-42-3-57 10C45 89 25 85 3 92z" fill={TEAL} />
      {/* pages */}
      <path d="M10 56c19-6 35-2 47 9v30c-12-10-28-13-47-8z" fill="url(#tb-page)" />
      <path d="M110 56c-19-6-35-2-47 9v30c12-10 28-13 47-8z" fill="url(#tb-page)" />
      <path d="M17 66c12-3 23-1 32 5M17 75c12-3 23-1 32 5M103 66c-12-3-23-1-32 5M103 75c-12-3-23-1-32 5" stroke="#ffffff" strokeOpacity=".55" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      {/* learner: arms raised in a V, rising from the spine */}
      <path d="M60 70c-5-6-8-12-10-18-3-7-9-13-17-17 10 1 18 6 23 13l4 5 4-5c5-7 13-12 23-13-8 4-14 10-17 17-2 6-5 12-10 18z" fill="url(#tb-body)" />
      <circle cx="60" cy="40" r="7" fill={TEAL} />
      {/* graduation cap */}
      <path d="M44 29l16-7 16 7-16 7z" fill={TEAL} />
      <path d="M51 32v5c5 3 13 3 18 0v-5l-9 4z" fill={TEAL} />
      <path d="M74 30v9" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="74" cy="40.5" r="2" fill={GOLD} />
    </svg>
  );
}

/** Mark + "TaleemBridge" wordmark. `tagline` adds "Awareness • Access • Action" (welcome screen only). */
export function Logo({ size = 'md', tagline = false }: { size?: 'sm' | 'md' | 'lg'; tagline?: boolean }) {
  const mark = size === 'lg' ? 'h-16 w-[4.6rem]' : size === 'md' ? 'h-11 w-13' : 'h-8 w-9 min-[420px]:h-9 min-[420px]:w-10';
  const word = size === 'lg' ? 'text-[1.7rem]' : size === 'md' ? 'text-[1.35rem]' : 'text-[1rem] min-[420px]:text-[1.15rem]';
  return (
    <span className="inline-flex items-center gap-2" dir="ltr" aria-label="TaleemBridge — تعلیم برج">
      <LogoMark className={mark} />
      <span className="flex flex-col items-start leading-none">
        <span className={`brand-word ${word}`}>
          <span style={{ color: TEAL }}>Taleem</span>
          <span style={{ color: GREEN }}>Bridge</span>
        </span>
        {tagline && (
          <span className="brand-tag mt-1 text-[0.72rem] text-[#0e3f4c]/80">
            Awareness <span style={{ color: GOLD }}>•</span> Access <span style={{ color: GOLD }}>•</span> Action
          </span>
        )}
      </span>
    </span>
  );
}
