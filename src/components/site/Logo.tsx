import { cn } from '@/lib/utils'

export function ShuttleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn('size-9', className)}>
      <rect width="64" height="64" rx="18" fill="var(--primary)" />
      <g
        fill="none"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 14 L32 40 L42 14" />
        <path d="M27 14 L32 40 L37 14" />
        <path d="M20 22 H44" />
      </g>
      <circle cx="32" cy="46" r="6" fill="white" />
    </svg>
  )
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <ShuttleMark />
      <span className="leading-none">
        <span
          className={cn(
            'block font-display text-xl font-extrabold italic tracking-wide',
            inverted ? 'text-white' : 'text-primary',
          )}
        >
          NYCU BADMINTON
        </span>
        <span
          className={cn(
            'mt-0.5 block text-[11px] font-medium tracking-[0.18em]',
            inverted ? 'text-white/70' : 'text-muted-foreground',
          )}
        >
          交大羽球場線上預約系統
        </span>
      </span>
    </span>
  )
}
