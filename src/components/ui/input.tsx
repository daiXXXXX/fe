import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-12 w-full rounded-xl border border-input bg-white px-3.5 text-base placeholder:text-slate-400 hover:border-slate-300 focus:border-ring focus:ring-3 focus:ring-ring/15 focus:outline-none aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  )
}
