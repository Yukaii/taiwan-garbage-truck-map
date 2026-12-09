// Same mark as public/favicon.svg (a map pin carrying the trucks' melody), inlined so the
// navbar doesn't wait on a request. The app icon (public/logo.svg) is the truck version.
export function Logo({ className = '', size = 120 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#FFC400" />
      <path d="M16 29.5C12.5 25 6 19.5 6 13a10 10 0 0 1 20 0c0 6.5-6.5 12-10 16.5z" fill="#141414" />
      <g fill="#FFC400">
        <ellipse cx="14" cy="16.6" rx="3.1" ry="2.3" transform="rotate(-22 14 16.6)" />
        <path d="M15.6 7h1.7c.5 2.4 4.2 3.2 3.2 7-.6-2-1.8-2.8-3.2-3.1v5.6h-1.7z" />
      </g>
    </svg>
  );
}
