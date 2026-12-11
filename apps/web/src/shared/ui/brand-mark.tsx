import { useId } from 'react';

/** The Posmo mark: a paper-plane flag in three tones, slowly flipping in place. */
export function BrandMark() {
  const gradientId = useId();
  return (
    <span className="brand__mark brand__mark--posmo" aria-hidden="true">
      <svg width="30" height="30" viewBox="0 0 100 100" fill="none">
        <defs>
          <linearGradient id={gradientId} x1="15%" y1="100%" x2="95%" y2="0%">
            <stop offset="0%" stopColor="#ED1B4D" />
            <stop offset="55%" stopColor="#F7941D" />
            <stop offset="100%" stopColor="#FFD400" />
          </linearGradient>
        </defs>
        <path d="M88 8 L38 6 L6 38 L46 52 L34 64 L62 94 Z" fill={`url(#${gradientId})`} />
      </svg>
    </span>
  );
}
