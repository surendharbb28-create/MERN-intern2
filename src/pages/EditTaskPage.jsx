import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ErrorState, LoadingState } from '@/components/StateViews'
import { TaskForm } from '@/components/TaskForm'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAsync } from '@/hooks/useAsync'
import { useEmployees } from '@/hooks/useEmployees'
import { getTask, updateTask } from '@/services/taskService'
import { toDateInputValue } from '@/utils/format'

export function EditTaskPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const baseEmployees = useEmployees()
  const { data: task, loading, error, retry } = useAsync(() => getTask(id), [id])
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

  if (loading) return <LoadingState label="Loading task…" />
  if (error) return <ErrorState message={error} onRetry={retry} />

  // Make sure the task's current assignee is selectable even if not in the employee list.
  const employees = baseEmployees.includes(task.assignedTo) ? baseEmployees : [task.assignedTo, ...baseEmployees]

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
      <Card className="border-[#e7d9ca]">
        <CardHeader><CardTitle>Task details</CardTitle></CardHeader>
        <CardContent>
          <TaskForm
            employees={employees}
            allowPast
            defaultValues={{
              title: task.title,
              description: task.description,
              assignedTo: task.assignedTo,
              priority: task.priority,
              dueDate: toDateInputValue(task.dueDate),
              status: task.status,
              imageUrl: task.imageUrl,
            }}
            onSubmit={handleValid}
            submitLabel="Save Changes"
            submitting={submitting}
            onCancel={() => navigate(`/tasks/${id}`)}
          />
        </CardContent>
      </Card>
    </div>
  )
}
