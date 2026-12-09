import { useEffect, useState } from 'react'
import { Activity, CalendarClock, Server } from 'lucide-react'
import { checkHealth } from '@/services/authService'
import { APP_NAME } from '@/lib/constants'
import { formatDateTime } from '@/utils/format'
import { cn } from '@/lib/utils'

const STATUS_STYLES = {
  checking: { label: 'Checking…', dot: 'bg-amber-400', text: 'text-amber-200' },
  operational: { label: 'All systems operational', dot: 'bg-emerald-400', text: 'text-emerald-200' },
  degraded: { label: 'API unreachable', dot: 'bg-rose-400', text: 'text-rose-200' },
  offline: { label: 'You are offline', dot: 'bg-rose-400', text: 'text-rose-200' },
}

const ENVIRONMENT = import.meta.env.MODE === 'production' ? 'Production' : 'Development'

/**
 * Reusable banner showing app name, environment, live system status and the current date/time.
 * Status is rendered conditionally from the browser's online state and a backend health check.
 */
export function SystemBanner({ className }) {
  const [now, setNow] = useState(() => new Date())
  const [online, setOnline] = useState(() => navigator.onLine)
  const [apiState, setApiState] = useState('checking')

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const ping = async () => {
      try {
        await checkHealth()
        if (!cancelled) setApiState('ok')
      } catch {
        if (!cancelled) setApiState('down')
      }
    }
    ping()
    const timer = setInterval(ping, 30000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  let statusKey = 'checking'
  if (!online) statusKey = 'offline'
  else if (apiState === 'ok') statusKey = 'operational'
  else if (apiState === 'down') statusKey = 'degraded'
  const status = STATUS_STYLES[statusKey]

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-[#38281f] px-4 py-2 text-xs text-[#f3e8da] sm:px-6 lg:px-8',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Activity className="h-3.5 w-3.5" />
          {APP_NAME}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Server className="h-3.5 w-3.5" />
          {ENVIRONMENT}
        </span>
        <span className={cn('inline-flex items-center gap-1.5 font-medium', status.text)}>
          <span className={cn('h-2 w-2 rounded-full', status.dot, statusKey === 'checking' && 'animate-pulse')} />
          {status.label}
        </span>
      </div>
      <span className="inline-flex items-center gap-1.5">
        <CalendarClock className="h-3.5 w-3.5" />
        {formatDateTime(now)}
      </span>
    </div>
  )
}
