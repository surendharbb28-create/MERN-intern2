import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#fbf8f3] disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-[#5b3920] via-[#754a2a] to-[#8a5a35] text-white shadow-lg shadow-[#5b3920]/20 hover:brightness-110 hover:shadow-[#5b3920]/30 active:scale-[0.99]',
        destructive:
          'bg-rose-600 text-white shadow-sm hover:bg-rose-500',
        outline:
          'border border-[#decdbb] bg-white/90 text-[#3b2a1e] backdrop-blur-sm hover:border-amber-400/60 hover:bg-[#e9ddcf] hover:text-[#38281f]',
        secondary:
          'bg-[#efe5d9] text-[#3b2a1e] hover:bg-[#e7d9ca]',
        ghost:
          'text-[#5b4636] hover:bg-[#e9ddcf] hover:text-[#38281f]',
        link:
          'text-[#754a2a] underline-offset-4 hover:text-[#4a2d1d] hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3 text-xs',
        lg: 'h-11 rounded-lg px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

/**
 * Reusable shadcn/ui Button component with gradient and dark-navy variants.
 */
function Button({ className, variant, size, asChild = false, ...props }) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants }
