import { useState } from 'react'
import { ArrowLeft, CalendarDays, Pencil, Trash2, UserRound } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PriorityBadge, StatusBadge } from '@/components/Badges'
import { ErrorState, LoadingState } from '@/components/StateViews'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAsync } from '@/hooks/useAsync'
import { deleteTask, getTask, updateTaskStatus } from '@/services/taskService'
import { TASK_STATUSES } from '@/lib/constants'
import { formatDate, formatDateTime } from '@/utils/format'
import { TaskDiscussion } from '@/components/notifications/TaskDiscussion'
import { useAuth } from '@/context/AuthContext'

export function TaskDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const canManageTasks = user?.role !== 'Employee'
  const { data: task, loading, error, retry } = useAsync(() => getTask(id), [id])
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [override, setOverride] = useState(null)
  const current = override || task

  const changeStatus = async (status) => {
    setBusy(true)
    setActionError('')
    try {
      setOverride(await updateTaskStatus(id, status))
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`Delete task “${current.title}”? This cannot be undone.`)) return
    setBusy(true)
    setActionError('')
    try {
      await deleteTask(id)
      navigate('/tasks')
    } catch (err) {
      setActionError(err.message)
      setBusy(false)
    }
  }

  if (loading) return <LoadingState label="Loading task…" />
  if (error) return <ErrorState message={error} onRetry={retry} />

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/tasks" className="inline-flex items-center gap-1.5 text-sm text-[#755f4e] hover:text-[#38281f]">
        <ArrowLeft className="h-4 w-4" /> Back to tasks
      </Link>

      {actionError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{actionError}</div>
      )}

      <Card className="border-[#e7d9ca]">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge value={current.priority} />
            <StatusBadge value={current.status} />
          </div>
          <CardTitle className="text-2xl">{current.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {current.imageUrl && (
            <img src={current.imageUrl} alt={`Image for ${current.title}`} className="max-h-96 w-full rounded-lg border border-[#e7d9ca] object-contain" />
          )}

          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#493629]">{current.description}</p>

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <UserRound className="mt-0.5 h-4 w-4 text-[#754a2a]" />
              <div><dt className="text-xs text-[#755f4e]">Assigned to</dt><dd className="text-sm font-medium text-[#38281f]">{current.assignedTo}</dd></div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 h-4 w-4 text-[#754a2a]" />
              <div><dt className="text-xs text-[#755f4e]">Due date</dt><dd className="text-sm font-medium text-[#38281f]">{formatDate(current.dueDate)}</dd></div>
            </div>
            <div><dt className="text-xs text-[#755f4e]">Created</dt><dd className="text-sm text-[#38281f]">{formatDateTime(current.createdAt)}</dd></div>
            <div><dt className="text-xs text-[#755f4e]">Last updated</dt><dd className="text-sm text-[#38281f]">{formatDateTime(current.updatedAt)}</dd></div>
          </dl>

          <div className="flex flex-col gap-3 border-t border-[#e7d9ca] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-2 text-sm text-[#755f4e]">
              Status
              <select
                value={current.status}
                disabled={busy}
                onChange={(e) => changeStatus(e.target.value)}
                className="h-9 rounded-lg border border-[#decdbb] bg-white px-2 text-sm text-[#3b2a1e]"
              >
                {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            {canManageTasks && (
              <div className="flex gap-2">
                <Button asChild variant="outline"><Link to={`/tasks/${id}/edit`}><Pencil className="h-4 w-4" />Edit</Link></Button>
                <Button type="button" variant="destructive" onClick={handleDelete} disabled={busy}><Trash2 className="h-4 w-4" />Delete</Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      <TaskDiscussion taskId={id} />
    </div>
  )
}
