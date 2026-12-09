import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-16 text-[#755f4e]">
      <Loader2 className="h-7 w-7 animate-spin text-[#754a2a]" />
      <p className="text-sm">{label}</p>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
      <AlertTriangle className="h-7 w-7 text-rose-600" />
      <p className="max-w-md text-sm text-rose-800">{message}</p>
      {onRetry && (
        <Button type="button" variant="outline" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      )}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f3e8da] text-[#754a2a]">
          <Icon className="h-6 w-6" />
        </span>
      )}
      <p className="mt-4 font-semibold text-[#493629]">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-[#755f4e]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
