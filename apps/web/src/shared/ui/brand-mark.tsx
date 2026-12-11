import { useId } from 'react';

/** The brand mark: a straight forward arrow in three tones. */
export function BrandMark() {
  const gradientId = useId();
  return (
    <span className="brand__mark brand__mark--posmo" aria-hidden="true">
      <svg width="30" height="30" viewBox="0 0 100 100" fill="none">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#ED1B4D" />
            <stop offset="55%" stopColor="#F7941D" />
            <stop offset="100%" stopColor="#FFD400" />
          </linearGradient>
        </defs>
        <path d="M6 36 L62 36 L62 14 L94 50 L62 86 L62 64 L6 64 Z" fill={`url(#${gradientId})`} />
      </svg>
    </span>
  );
}
