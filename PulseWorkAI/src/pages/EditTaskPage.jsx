import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ErrorState, LoadingState } from '@/components/StateViews'
import { TaskForm } from '@/components/TaskForm'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAsync } from '@/hooks/useAsync'
import { useTaskFormOptions } from '@/hooks/useTaskFormOptions'
import { getTask, updateTask } from '@/services/taskService'
import { toDateInputValue } from '@/utils/format'
import { useAuth } from '@/context/AuthContext'

export function EditTaskPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: task, loading, error, retry } = useAsync(() => getTask(id), [id])
  const { projects, teams, loading: optionsLoading, error: optionsError } = useTaskFormOptions()
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const handleValid = async (values, imageFile) => {
    setSubmitError('')
    setSubmitting(true)
    try {
      await updateTask(id, values, imageFile)
      navigate(`/tasks/${id}`)
    } catch (err) {
      setSubmitError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || optionsLoading) return <LoadingState label="Loading task and assignment options…" />
  if (error) return <ErrorState message={error} onRetry={retry} />
  if (user?.role === 'Employee') return <Navigate to="/tasks" replace />

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-[#755f4e]">
          <Link to="/tasks" className="hover:underline">Tasks</Link> / <Link to={`/tasks/${id}`} className="hover:underline">{task.title}</Link> / Edit
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#38281f]">Edit Task</h1>
      </div>
      {submitError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{submitError}</div>
      )}
      {optionsError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{optionsError}</div>
      )}
      <Card className="border-[#e7d9ca]">
        <CardHeader><CardTitle>Task details</CardTitle></CardHeader>
        <CardContent>
          <TaskForm
            projects={projects}
            teams={teams}
            allowPast
            defaultValues={{
              title: task.title,
              description: task.description,
              project: String(task.project?._id || task.project || ''),
              team: String(task.team?._id || task.team || ''),
              assignedEmployee: String(task.assignedEmployee?._id || task.assignedEmployee || ''),
              priority: task.priority,
              dueDate: toDateInputValue(task.dueDate),
              status: task.status,
              imageUrl: task.imageUrl,
            }}
            onSubmit={handleValid}
            submitLabel="Save Changes"
            submitting={submitting || Boolean(optionsError)}
            onCancel={() => navigate(`/tasks/${id}`)}
          />
        </CardContent>
      </Card>
    </div>
  )
}
