import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ImagePlus, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PRIORITIES, TASK_STATUSES } from '@/lib/constants'
import { cn } from '@/lib/utils'

function localDateString(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

// Zod schema. `allowPast` is true when editing so existing overdue tasks can still be saved.
export function buildTaskSchema(employees, { allowPast = false } = {}) {
  return z.object({
    title: z.string().trim().min(3, 'Task title must be at least 3 characters long.').max(120, 'Task title cannot exceed 120 characters.'),
    description: z.string().trim().min(1, 'Please enter a task description.').max(2000, 'Description cannot exceed 2000 characters.'),
    assignedTo: z
      .string()
      .min(1, 'Please select an employee.')
      .refine((v) => employees.includes(v), 'Please select a valid employee.'),
    priority: z.enum(PRIORITIES, { error: 'Priority must be Low, Medium or High.' }),
    dueDate: z
      .string()
      .min(1, 'Please select a due date.')
      .refine(isRealDate, 'Please enter a valid due date.')
      .refine((v) => allowPast || v >= localDateString(), 'Due date cannot be in the past.'),
    status: z.enum(TASK_STATUSES, { error: 'Status must be Pending, In Progress or Completed.' }),
  })
}

const selectClass =
  'h-10 w-full rounded-lg border border-[#decdbb] bg-white px-3 text-sm text-[#3b2a1e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80'

function Field({ id, label, error, children }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="flex items-center gap-1.5 text-xs text-[#a12f37]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Shared create/edit task form built with React Hook Form (register + handleSubmit) and Zod.
 */
export function TaskForm({ employees, defaultValues, onSubmit, submitLabel, submitting, allowPast = false, onCancel }) {
  const schema = useMemo(() => buildTaskSchema(employees, { allowPast }), [employees, allowPast])
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(defaultValues?.imageUrl || '')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '', assignedTo: '', priority: 'Medium', dueDate: '', status: 'Pending', ...defaultValues },
  })

  const invalid = (name) => cn(errors[name] && 'border-rose-500/80 focus-visible:ring-rose-500/30')

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setSelectedImage(file)
    setImagePreview(URL.createObjectURL(file))
  }

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(values, selectedImage))} noValidate className="space-y-5">
      <Field id="title" label="Task Title" error={errors.title?.message}>
        <Input id="title" placeholder="e.g. Prepare sprint report" aria-invalid={Boolean(errors.title)} className={invalid('title')} {...register('title')} />
      </Field>

      <Field id="description" label="Description" error={errors.description?.message}>
        <textarea
          id="description"
          rows={4}
          placeholder="Describe what needs to be done"
          aria-invalid={Boolean(errors.description)}
          className={cn('w-full rounded-lg border border-[#decdbb] bg-white px-3 py-2 text-sm text-[#3b2a1e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80', invalid('description'))}
          {...register('description')}
        />
      </Field>

      <Field id="image" label="Task Image (optional)">
        <div className="flex items-center gap-4">
          {imagePreview ? (
            <img src={imagePreview} alt="Task preview" className="h-20 w-20 rounded-lg border border-[#decdbb] object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-dashed border-[#decdbb] bg-[#fbf8f3]">
              <ImagePlus className="h-6 w-6 text-[#755f4e]" />
            </div>
          )}
          <Input id="image" type="file" accept="image/*" onChange={handleImageChange} className="cursor-pointer file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[#754a2a]" />
        </div>
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="assignedTo" label="Assigned Employee" error={errors.assignedTo?.message}>
          <select id="assignedTo" className={cn(selectClass, invalid('assignedTo'))} {...register('assignedTo')}>
            <option value="">Select an employee</option>
            {employees.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </Field>

        <Field id="dueDate" label="Due Date" error={errors.dueDate?.message}>
          <Input id="dueDate" type="date" aria-invalid={Boolean(errors.dueDate)} className={invalid('dueDate')} {...register('dueDate')} />
        </Field>

        <Field id="priority" label="Priority" error={errors.priority?.message}>
          <select id="priority" className={cn(selectClass, invalid('priority'))} {...register('priority')}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </Field>

        <Field id="status" label="Task Status" error={errors.status?.message}>
          <select id="status" className={cn(selectClass, invalid('status'))} {...register('status')}>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="flex flex-wrap justify-end gap-3 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
