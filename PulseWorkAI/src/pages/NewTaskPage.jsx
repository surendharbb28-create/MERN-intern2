import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { TaskForm } from '@/components/TaskForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useEmployees } from '@/hooks/useEmployees'
import { createTask } from '@/services/taskService'

export function NewTaskPage() {
  const navigate = useNavigate()
  const employees = useEmployees()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)

  const handleValid = async (values, imageFile) => {
    console.log('Task submitted:', values) // Task 3: visible in the browser console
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

      <Card className="border-[#e7d9ca]">
        <CardHeader>
          <CardTitle>Task details</CardTitle>
          <CardDescription>All fields are required.</CardDescription>
        </CardHeader>
        <CardContent>
          <TaskForm
            employees={employees}
            onSubmit={handleValid}
            submitLabel="Create Task"
            submitting={submitting || Boolean(created)}
            onCancel={() => navigate('/tasks')}
          />
        </CardContent>
      </Card>
    </div>
  )
}
