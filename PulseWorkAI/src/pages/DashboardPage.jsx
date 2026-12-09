import { ArrowRight, CheckCircle2, Clock, ListChecks, Loader, Plus, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PriorityBadge, StatusBadge } from '@/components/Badges'
import { AITaskSummarizer } from '@/components/AITaskSummarizer'
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'
import { ActivityFeed } from '@/components/notifications/ActivityFeed'
import { useAsync } from '@/hooks/useAsync'
import { fetchDummyTodos } from '@/services/dummyService'
import { getTasks } from '@/services/taskService'
import { formatDate } from '@/utils/format'

function Stat({ label, value, icon: Icon, tone }) {
  return (
    <Card className="border-[#e7d9ca] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#755f4e]">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}><Icon className="h-4 w-4" /></span>
      </div>
      <p className="mt-3 text-3xl font-bold text-[#38281f]">{value}</p>
    </Card>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  const tasksState = useAsync(() => getTasks(), [])
  const todosState = useAsync(() => fetchDummyTodos({ limit: 5 }), [])

  const tasks = tasksState.data || []
  const count = (s) => tasks.filter((t) => t.status === s).length
  const recent = [...tasks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-3xl border border-[#dfcbb5] bg-gradient-to-br from-white via-[#f7efe5] to-[#efe2d3] p-6 sm:p-9">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#dfcbb5] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#754a2a]">
          <Sparkles className="h-3.5 w-3.5" />WORKSPACE OVERVIEW
        </p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#38281f] sm:text-4xl">Welcome back, {user.fullName.split(' ')[0]}.</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#755f4e] sm:text-base">Here is where your team’s work stands today.</p>
        {user.role !== 'Employee' && (
          <Button asChild className="mt-6"><Link to="/tasks/new"><Plus className="h-4 w-4" />Create a task</Link></Button>
        )}
      </section>

      {tasksState.loading && <LoadingState label="Loading your tasks…" />}
      {tasksState.error && <ErrorState message={tasksState.error} onRetry={tasksState.retry} />}

      <AITaskSummarizer />

      {!tasksState.loading && !tasksState.error && (
        <>
          <section aria-label="Task statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Total tasks" value={tasks.length} icon={ListChecks} tone="bg-[#f3e8da] text-[#754a2a]" />
            <Stat label="Pending" value={count('Pending')} icon={Clock} tone="bg-stone-100 text-stone-700" />
            <Stat label="In progress" value={count('In Progress')} icon={Loader} tone="bg-sky-50 text-sky-700" />
            <Stat label="Completed" value={count('Completed')} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-700" />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-[#e7d9ca]">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-base">Recent tasks</CardTitle>
                <Link to="/tasks" className="inline-flex items-center gap-1 text-sm font-semibold text-[#754a2a] hover:text-[#38281f]">View all<ArrowRight className="h-4 w-4" /></Link>
              </CardHeader>
              <CardContent className="p-0">
                {recent.length === 0 ? (
                  <EmptyState title="No tasks yet" description={user.role === 'Employee' ? 'Your assigned tasks will appear here.' : 'Create a task and it will show up here.'} />
                ) : (
                  <ul className="divide-y divide-[#efe5d9]">
                    {recent.map((t) => (
                      <li key={t._id} className="flex items-center justify-between gap-3 px-6 py-3">
                        <div className="min-w-0">
                          <Link to={`/tasks/${t._id}`} className="block truncate text-sm font-medium text-[#38281f] hover:underline">{t.title}</Link>
                          <p className="text-xs text-[#755f4e]">{t.assignedTo} · due {formatDate(t.dueDate)}</p>
                        </div>
                        <div className="flex shrink-0 gap-2"><PriorityBadge value={t.priority} /><StatusBadge value={t.status} /></div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="border-[#e7d9ca]">
              <CardHeader><CardTitle className="text-base">Recent activity</CardTitle></CardHeader>
              <CardContent className="p-0">
                <ActivityFeed />
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-[#e7d9ca]">
          <CardHeader><CardTitle className="text-base">Your account</CardTitle></CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-semibold text-[#38281f]">{user.fullName}</p>
            <p className="text-[#755f4e]">{user.email}</p>
            <p className="capitalize text-[#755f4e]">Role: {user.role}</p>
            <Link to="/profile" className="mt-2 inline-flex items-center gap-1 font-semibold text-[#754a2a] hover:text-[#38281f]">Open profile<ArrowRight className="h-4 w-4" /></Link>
          </CardContent>
        </Card>

        <Card className="border-[#e7d9ca]">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">Sample todos (DummyJSON)</CardTitle>
            <Link to="/explorer" className="inline-flex items-center gap-1 text-sm font-semibold text-[#754a2a] hover:text-[#38281f]">Explore<ArrowRight className="h-4 w-4" /></Link>
          </CardHeader>
          <CardContent className="p-0">
            {todosState.loading && <LoadingState label="Loading todos…" />}
            {todosState.error && <div className="p-4"><ErrorState message={todosState.error} onRetry={todosState.retry} /></div>}
            {todosState.data && (
              <ul className="divide-y divide-[#efe5d9]">
                {todosState.data.todos.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 px-6 py-3 text-sm">
                    <span className="truncate text-[#493629]">{t.todo}</span>
                    <span className={`shrink-0 text-xs font-semibold ${t.completed ? 'text-emerald-700' : 'text-amber-700'}`}>{t.completed ? 'Done' : 'Open'}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
