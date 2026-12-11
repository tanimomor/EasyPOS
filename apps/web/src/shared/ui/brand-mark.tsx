import { useId } from 'react';

/** The brand mark: a rounded triangle in three flat tones, with a notch cut into the red band. */
export function BrandMark() {
  const clipId = useId();
  return (
    <span className="brand__mark brand__mark--posmo" aria-hidden="true">
      <svg width="30" height="30" viewBox="0 0 100 100" fill="none">
        <defs>
          <clipPath id={clipId}>
            <path d="M54.11 16.01 L85.89 77.99 Q90 86 81 86 L19 86 Q10 86 14.11 77.99 L45.89 16.01 Q50 8 54.11 16.01 Z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <path d="M50 8 L47 86 L73 86 Z" fill="#F7941D" />
          <path d="M50 8 L73 86 L90 86 Z" fill="#FFD400" />
          <path d="M22 48 L40 62 L22 76 Z" fill="#F7941D" />
          <path fillRule="evenodd" d="M50 8 L10 86 L47 86 Z M22 48 L40 62 L22 76 Z" fill="#ED1B4D" />
        </g>
      </svg>
    </span>
  );
}
