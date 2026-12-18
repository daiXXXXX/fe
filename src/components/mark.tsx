import { cn } from '@/lib/utils'

export function Mark({ className }: { className?: string }) {
  return (
    <span className={cn('daix-mark', className)} aria-hidden="true">
      <span className="daix-face" />
    </span>
  )
}
