/** Respectful, abstract illustration: a woman in a dupatta reading a book under a rising sun. No real people. */
export function WelcomeArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 180" className={className} role="img" aria-label="ایک خاتون کتاب پڑھ رہی ہے">
      <circle cx="170" cy="58" r="30" fill="#fde68a" />
      <path d="M0 150 Q60 120 120 140 T240 135 V180 H0Z" fill="#ccfbf1" />
      {/* dupatta + body */}
      <path d="M78 150 C70 110 82 78 108 70 C134 62 152 84 150 112 L156 150 Z" fill="#0f766e" />
      <path d="M92 86 C92 66 104 54 117 54 C130 54 140 66 139 84 C134 74 126 70 117 70 C106 70 98 76 92 86Z" fill="#115e59" />
      {/* face */}
      <ellipse cx="116" cy="84" rx="15" ry="17" fill="#e8b48a" />
      <path d="M100 80 C102 66 112 62 118 62 C128 62 134 70 132 80 C126 72 110 72 100 80Z" fill="#115e59" />
      {/* book */}
      <path d="M86 118 L116 112 L116 140 L86 146 Z" fill="#fbf7f0" stroke="#0f766e" strokeWidth="2" />
      <path d="M146 118 L116 112 L116 140 L146 146 Z" fill="#fef3c7" stroke="#0f766e" strokeWidth="2" />
      <path d="M92 124 L110 120 M92 130 L110 126 M122 120 L140 124 M122 126 L140 130" stroke="#99f6e4" strokeWidth="2" strokeLinecap="round" />
      {/* hands */}
      <circle cx="88" cy="132" r="5" fill="#e8b48a" />
      <circle cx="144" cy="132" r="5" fill="#e8b48a" />
    </svg>
  );
}
