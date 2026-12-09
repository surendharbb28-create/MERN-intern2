import { useMemo, useState } from 'react'
import { ClipboardList, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PriorityBadge } from '@/components/Badges'
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAsync } from '@/hooks/useAsync'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { PRIORITIES, TASK_STATUSES } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { deleteTask, getTasks, updateTaskStatus } from '@/services/taskService'
import { formatDate } from '@/utils/format'
import { PREFERENCE_DEFAULTS, PREFERENCES_KEY } from '@/lib/preferences'
import { useAuth } from '@/context/AuthContext'

const PRIORITY_RANK = { High: 3, Medium: 2, Low: 1 }
const SORTERS = {
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  dueDate: (a, b) => new Date(a.dueDate) - new Date(b.dueDate),
  priority: (a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority],
  title: (a, b) => a.title.localeCompare(b.title),
}
const selectClass = 'h-10 rounded-lg border border-[#decdbb] bg-white px-3 text-sm text-[#3b2a1e]'

export function TasksPage() {
  const { user } = useAuth()
  const canManageTasks = user?.role !== 'Employee'
  const [prefs] = useLocalStorage(PREFERENCES_KEY, PREFERENCE_DEFAULTS)
  const { data, loading, error, retry } = useAsync(() => getTasks(), [])
  const [removed, setRemoved] = useState([])
  const [edits, setEdits] = useState({})
  const [rowError, setRowError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [sort, setSort] = useState(prefs.defaultSort)

  const tasks = useMemo(
    () => (data || []).filter((t) => !removed.includes(t._id)).map((t) => ({ ...t, ...edits[t._id] })),
    [data, removed, edits],
  )

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks
      .filter((t) => !status || t.status === status)
      .filter((t) => !priority || t.priority === priority)
      .filter((t) => !q || [t.title, t.description, t.assignedTo].some((f) => f.toLowerCase().includes(q)))
      .sort(SORTERS[sort])
  }, [tasks, search, status, priority, sort])

  const changeStatus = async (task, next) => {
    setRowError('')
    try {
      const updated = await updateTaskStatus(task._id, next)
      setEdits((e) => ({ ...e, [task._id]: updated }))
    } catch (err) {
      setRowError(err.message)
    }
  }

  const remove = async (task) => {
    if (!window.confirm(`Delete task “${task.title}”?`)) return
    setRowError('')
    try {
      await deleteTask(task._id)
      setRemoved((r) => [...r, task._id])
    } catch (err) {
      setRowError(err.message)
    }
  }

  const clearFilters = () => { setSearch(''); setStatus(''); setPriority('') }
  const cell = prefs.compactTable ? 'px-4 py-2' : 'px-5 py-4'

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-[#755f4e]">Workspace / Tasks</p>
          <h1 className="mt-1 text-2xl font-bold text-[#38281f]">All Tasks</h1>
        </div>
        {canManageTasks && <Button asChild><Link to="/tasks/new"><Plus className="h-4 w-4" />Create New Task</Link></Button>}
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#755f4e]" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, description or employee" aria-label="Search tasks" className="pl-9" />
        </div>
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
          <option value="">All statuses</option>
          {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)} className={selectClass}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select aria-label="Sort tasks" value={sort} onChange={(e) => setSort(e.target.value)} className={selectClass}>
          <option value="newest">Newest first</option>
          <option value="dueDate">Due date</option>
          <option value="priority">Priority</option>
          <option value="title">Title A–Z</option>
        </select>
      </div>

      {rowError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{rowError}</div>}

      {loading && <LoadingState label="Loading tasks…" />}
      {error && <ErrorState message={error} onRetry={retry} />}

      {!loading && !error && (
        <Card className="overflow-hidden border-[#e7d9ca]">
          {tasks.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No tasks yet"
              description={canManageTasks ? 'Create your first task to start tracking work.' : 'Your assigned tasks will appear here.'}
              action={canManageTasks ? <Button asChild variant="outline"><Link to="/tasks/new">Create your first task</Link></Button> : undefined}
            />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No tasks match your filters"
              description="Try a different search term or clear the filters."
              action={<Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead className="bg-[#f4ede3] text-xs font-semibold uppercase tracking-wide text-[#755f4e]">
                  <tr>
                    {['Task Title', 'Assigned Employee', 'Priority', 'Due Date', 'Status', 'Actions'].map((c) => (
                      <th key={c} scope="col" className={cell}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((task) => (
                    <tr key={task._id} className="border-t border-[#efe5d9] hover:bg-[#fbf8f3]">
                      <td className={cn(cell, 'font-medium text-[#38281f]')}>
                        <div className="flex items-center gap-3">
                          {task.imageUrl && <img src={task.imageUrl} alt="" className="h-10 w-10 shrink-0 rounded-md border border-[#e7d9ca] object-cover" />}
                          <Link to={`/tasks/${task._id}`} className="hover:underline">{task.title}</Link>
                        </div>
                      </td>
                      <td className={cn(cell, 'text-[#493629]')}>{task.assignedTo}</td>
                      <td className={cell}><PriorityBadge value={task.priority} /></td>
                      <td className={cn(cell, 'text-[#493629]')}>{formatDate(task.dueDate)}</td>
                      <td className={cell}>
                        <select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          onChange={(e) => changeStatus(task, e.target.value)}
                          className="h-8 rounded-md border border-[#decdbb] bg-white px-2 text-xs"
                        >
                          {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className={cell}>
                        <div className="flex gap-1">
                          <Button asChild variant="ghost" size="icon" aria-label="View task"><Link to={`/tasks/${task._id}`}><Eye /></Link></Button>
                          {canManageTasks && (
                            <>
                              <Button asChild variant="ghost" size="icon" aria-label="Edit task"><Link to={`/tasks/${task._id}/edit`}><Pencil /></Link></Button>
                              <Button type="button" variant="ghost" size="icon" aria-label="Delete task" onClick={() => remove(task)}><Trash2 className="text-rose-600" /></Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
