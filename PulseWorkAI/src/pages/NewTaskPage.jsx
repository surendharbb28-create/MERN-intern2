import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { TaskForm } from '@/components/TaskForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LoadingState } from '@/components/StateViews'
import { useTaskFormOptions } from '@/hooks/useTaskFormOptions'
import { createTask } from '@/services/taskService'
import { useAuth } from '@/context/AuthContext'

export function NewTaskPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { projects, teams, loading: optionsLoading, error: optionsError } = useTaskFormOptions()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)

  const handleValid = async (values, imageFile) => {
    setError('')
    setSubmitting(true)
    try {
      const task = await createTask(values, imageFile)
      setCreated(task)
      setTimeout(() => navigate('/tasks'), 1200)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (user?.role === 'Employee') return <Navigate to="/tasks" replace />

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-[#755f4e]">
          <Link to="/tasks" className="hover:underline">Tasks</Link> / New
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#38281f]">Create New Task</h1>
      </div>

      {created && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          Task “{created.title}” was created. Redirecting to your task list…
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
      )}
      {optionsError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{optionsError}</div>
      )}

      <Card className="border-[#e7d9ca]">
        <CardHeader>
          <CardTitle>Task details</CardTitle>
          <CardDescription>All fields are required.</CardDescription>
        </CardHeader>
        <CardContent>
          {optionsLoading ? <LoadingState label="Loading your projects and teams…" /> : (
            <TaskForm
              projects={projects}
              teams={teams}
              onSubmit={handleValid}
              submitLabel="Create Task"
              submitting={submitting || Boolean(created) || Boolean(optionsError)}
              onCancel={() => navigate('/tasks')}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
