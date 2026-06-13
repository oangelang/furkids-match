export const PawLogo = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <g fill="currentColor">
      <ellipse cx="32" cy="40" rx="14" ry="12" />
      <ellipse cx="14" cy="26" rx="6" ry="8" />
      <ellipse cx="50" cy="26" rx="6" ry="8" />
      <ellipse cx="22" cy="12" rx="5" ry="7" />
      <ellipse cx="42" cy="12" rx="5" ry="7" />
    </g>
  </svg>
);