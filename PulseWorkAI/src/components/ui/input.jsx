import { cn } from '@/lib/utils'

/**
 * Reusable shadcn/ui Input field with focus and error-friendly styling.
 */
function Input({ className, type = 'text', ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-10 w-full rounded-lg border border-[#decdbb] bg-[#fffdf9] px-3 py-2 text-sm text-[#3b2a1e] placeholder:text-[#9b8879] transition-colors focus-visible:outline-none focus-visible:border-[#8a5a35] focus-visible:ring-2 focus-visible:ring-[#8a5a35]/25 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
