export default function BrandMark({ size = 34, className = '' }) {
  return (
    <svg className={'brand-mark ' + className} width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <g transform="rotate(-7 17 18)">
        <rect x="7.5" y="4.5" width="19" height="27.5" rx="3.2" fill="var(--teal, #114c5a)" />
        <g stroke="var(--paper, #f1f6f4)" strokeWidth="0.95" strokeLinecap="round">
          <line x1="7.5" y1="8.2" x2="9.6" y2="8.2" />
          <line x1="7.5" y1="10.8" x2="10.2" y2="10.8" />
          <line x1="7.5" y1="13.4" x2="9.6" y2="13.4" />
          <line x1="7.5" y1="16" x2="10.2" y2="16" />
          <line x1="7.5" y1="18.6" x2="9.6" y2="18.6" />
          <line x1="7.5" y1="21.2" x2="10.2" y2="21.2" />
          <line x1="7.5" y1="23.8" x2="9.6" y2="23.8" />
          <line x1="7.5" y1="26.4" x2="10.2" y2="26.4" />
          <line x1="7.5" y1="29" x2="9.6" y2="29" />
        </g>
        <rect x="11.2" y="7.5" width="12.6" height="10" rx="1.6" fill="var(--paper, #f1f6f4)" />
        <path d="M12.5 11.2h3.8c.2 1.8-.6 2.7-1.9 2.7-1.3 0-2-.9-1.9-2.7Zm4.9 0h3.8c.2 1.8-.6 2.7-1.9 2.7-1.3 0-2-.9-1.9-2.7Z" fill="var(--teal, #114c5a)" />
        <path d="M12.2 11.2h9.2" stroke="var(--teal, #114c5a)" strokeWidth="1.05" strokeLinecap="round" />
        <path d="M14.7 15c.9 1.1 2.7 1.3 3.9.2" stroke="var(--teal, #114c5a)" strokeWidth="1.1" strokeLinecap="round" />
        <rect x="11.2" y="19" width="12.6" height="10" rx="1.6" fill="var(--paper, #f1f6f4)" />
        <path d="M13.5 22.8c.6-.7 1.5-.7 2 0" stroke="var(--teal, #114c5a)" strokeWidth="1.1" strokeLinecap="round" />
        <ellipse cx="19.6" cy="22.6" rx="0.95" ry="1.25" fill="var(--teal, #114c5a)" />
        <path d="M15 26.2c1.4.8 3.6.2 4.5-1.4" stroke="var(--teal, #114c5a)" strokeWidth="1.15" strokeLinecap="round" />
      </g>
      <path d="M27.6 1.8c.35 3.1 1.45 4.2 4.55 4.55-3.1.35-4.2 1.45-4.55 4.55-.35-3.1-1.45-4.2-4.55-4.55 3.1-.35 4.2-1.45 4.55-4.55Z" fill="var(--yellow, #ffc801)" stroke="var(--teal, #114c5a)" strokeWidth="0.7" strokeLinejoin="round" />
    </svg>
  )
}
