export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#b45309" />
        <path d="M8 19c0-5 3.6-9 8-9s8 4 8 9c0 1.7-1.3 3-3 3H11c-1.7 0-3-1.3-3-3Z" fill="#fde68a" />
        <path d="M12.5 13.5c.8 1.5.8 3.5 0 5M16 12.5c.8 1.8.8 4.2 0 6M19.5 13.5c.8 1.5.8 3.5 0 5" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      </svg>
      <div className="leading-tight">
        <div className="text-sm font-semibold text-stone-900">Crumb &amp; Co.</div>
        <div className="text-[11px] text-stone-500">Orders</div>
      </div>
    </div>
  );
}
