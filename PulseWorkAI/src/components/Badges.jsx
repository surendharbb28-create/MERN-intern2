import { cn } from '@/lib/utils'

const PRIORITY = {
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  High: 'bg-rose-50 text-rose-700 border-rose-200',
}
const STATUS = {
  Pending: 'bg-stone-100 text-stone-700 border-stone-200',
  'In Progress': 'bg-sky-50 text-sky-700 border-sky-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}
const base = 'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold'

export const PriorityBadge = ({ value }) => (
  <span className={cn(base, PRIORITY[value] || PRIORITY.Low)}>{value}</span>
)
export const StatusBadge = ({ value }) => (
  <span className={cn(base, STATUS[value] || STATUS.Pending)}>{value}</span>
)
