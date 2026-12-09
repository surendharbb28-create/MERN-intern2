import { useState } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, ListTodo, Users } from 'lucide-react'
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useAsync } from '@/hooks/useAsync'
import { cn } from '@/lib/utils'
import { fetchDummyTodos, fetchDummyUsers } from '@/services/dummyService'

const PAGE_SIZE = 12

function Pager({ skip, total, onChange }) {
  return (
    <div className="flex items-center justify-between pt-2 text-sm text-[#755f4e]">
      <span>{total ? `${skip + 1}–${Math.min(skip + PAGE_SIZE, total)} of ${total}` : ''}</span>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" disabled={skip === 0} onClick={() => onChange(Math.max(0, skip - PAGE_SIZE))}><ChevronLeft className="h-4 w-4" />Prev</Button>
        <Button type="button" variant="outline" size="sm" disabled={skip + PAGE_SIZE >= total} onClick={() => onChange(skip + PAGE_SIZE)}>Next<ChevronRight className="h-4 w-4" /></Button>
      </div>
    </div>
  )
}

function UsersPanel() {
  const [skip, setSkip] = useState(0)
  const { data, loading, error, retry } = useAsync(() => fetchDummyUsers({ limit: PAGE_SIZE, skip }), [skip])

  if (loading) return <LoadingState label="Loading users…" />
  if (error) return <ErrorState message={error} onRetry={retry} />
  if (!data?.users?.length) return <Card><EmptyState icon={Users} title="No users found" description="The mock API returned no users." action={<Button variant="outline" onClick={retry}>Reload</Button>} /></Card>

  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.users.map((u) => (
          <Card key={u.id} className="flex items-center gap-4 border-[#e7d9ca] p-4">
            <img src={u.image} alt={`${u.firstName} ${u.lastName}`} loading="lazy" className="h-14 w-14 shrink-0 rounded-full bg-[#f3e8da] object-cover" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#38281f]">{u.firstName} {u.lastName}</p>
              <p className="truncate text-xs text-[#755f4e]">{u.email}</p>
              <p className="mt-1 text-xs text-[#493629]">Age {u.age} · {u.company?.name || '—'}</p>
            </div>
          </Card>
        ))}
      </div>
      <Pager skip={skip} total={data.total} onChange={setSkip} />
    </div>
  )
}

function TodosPanel() {
  const [skip, setSkip] = useState(0)
  const { data, loading, error, retry } = useAsync(() => fetchDummyTodos({ limit: PAGE_SIZE, skip }), [skip])

  if (loading) return <LoadingState label="Loading todos…" />
  if (error) return <ErrorState message={error} onRetry={retry} />
  if (!data?.todos?.length) return <Card><EmptyState icon={ListTodo} title="No todos found" description="The mock API returned no todos." action={<Button variant="outline" onClick={retry}>Reload</Button>} /></Card>

  return (
    <div className="space-y-3">
      <Card className="divide-y divide-[#efe5d9] border-[#e7d9ca]">
        {data.todos.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-4 px-5 py-3">
            <div className="flex min-w-0 items-center gap-3">
              {t.completed ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <Circle className="h-5 w-5 shrink-0 text-[#b8a797]" />}
              <p className={cn('truncate text-sm text-[#38281f]', t.completed && 'text-[#9b8879] line-through')}>{t.todo}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs">
              <span className="text-[#755f4e]">User #{t.userId}</span>
              <span className={cn('rounded-full border px-2 py-0.5 font-semibold', t.completed ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>
                {t.completed ? 'Completed' : 'Pending'}
              </span>
            </div>
          </div>
        ))}
      </Card>
      <Pager skip={skip} total={data.total} onChange={setSkip} />
    </div>
  )
}

export function ExplorerPage() {
  const [tab, setTab] = useState('users')
  const tabs = [['users', 'Users', Users], ['todos', 'Todos', ListTodo]]
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[#755f4e]">Workspace / Mock API</p>
        <h1 className="mt-1 text-2xl font-bold text-[#38281f]">Mock API Explorer</h1>
        <p className="mt-2 text-sm text-[#755f4e]">Live data from dummyjson.com fetched with Axios.</p>
      </div>
      <div role="tablist" className="inline-flex rounded-xl border border-[#e7d9ca] bg-white p-1">
        {tabs.map(([key, label, Icon]) => (
          <button key={key} role="tab" aria-selected={tab === key} type="button" onClick={() => setTab(key)}
            className={cn('inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors', tab === key ? 'bg-[#efe5d9] text-[#38281f]' : 'text-[#755f4e] hover:text-[#38281f]')}>
            <Icon className="h-4 w-4" />{label}
          </button>
        ))}
      </div>
      {tab === 'users' ? <UsersPanel /> : <TodosPanel />}
    </div>
  )
}
