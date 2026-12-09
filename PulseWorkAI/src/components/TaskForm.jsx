import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ImagePlus, Loader2 } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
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
function buildTaskSchema(projects, teams, { allowPast = false } = {}) {
  return z.object({
    title: z.string().trim().min(3, 'Task title must be at least 3 characters long.').max(120, 'Task title cannot exceed 120 characters.'),
    description: z.string().trim().min(1, 'Please enter a task description.').max(2000, 'Description cannot exceed 2000 characters.'),
    project: z.string().min(1, 'Please select a project.').refine((id) => projects.some((project) => String(project._id) === id), 'Please select a valid project.'),
    team: z.string().min(1, 'Please select a team.').refine((id) => teams.some((team) => String(team._id) === id), 'Please select a valid team.'),
    assignedEmployee: z
      .string()
      .min(1, 'Please select an employee.')
      .refine((id) => teams.some((team) => team.members.some((employee) => String(employee._id) === id && employee.role === 'Employee' && employee.accountStatus === 'Active')), 'Please select an active employee from this team.'),
    priority: z.enum(PRIORITIES, { error: 'Priority must be Low, Medium or High.' }),
    dueDate: z
      .string()
      .min(1, 'Please select a due date.')
      .refine(isRealDate, 'Please enter a valid due date.')
      .refine((v) => allowPast || v >= localDateString(), 'Due date cannot be in the past.'),
    status: z.enum(TASK_STATUSES, { error: 'Status must be Pending, In Progress or Completed.' }),
  }).superRefine((values, context) => {
    const project = projects.find((item) => String(item._id) === values.project)
    if (project && !(project.assignedTeams || []).some((team) => String(team._id || team) === values.team)) {
      context.addIssue({ code: 'custom', path: ['team'], message: 'Select a team assigned to this project.' })
    }
    const team = teams.find((item) => String(item._id) === values.team)
    if (team && !team.members.some((employee) => String(employee._id) === values.assignedEmployee && employee.role === 'Employee' && employee.accountStatus === 'Active')) {
      context.addIssue({ code: 'custom', path: ['assignedEmployee'], message: 'Select an active employee who belongs to this team.' })
    }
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
export function TaskForm({ projects, teams, defaultValues, onSubmit, submitLabel, submitting, allowPast = false, onCancel }) {
  const schema = useMemo(() => buildTaskSchema(projects, teams, { allowPast }), [projects, teams, allowPast])
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(defaultValues?.imageUrl || '')
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '', project: '', team: '', assignedEmployee: '', priority: 'Medium', dueDate: '', status: 'Pending', ...defaultValues },
  })

  const selectedProjectId = useWatch({ control, name: 'project' })
  const selectedTeamId = useWatch({ control, name: 'team' })
  const selectedProject = projects.find((project) => String(project._id) === selectedProjectId)
  const projectTeamIds = (selectedProject?.assignedTeams || []).map((team) => String(team._id || team))
  const availableTeams = teams.filter((team) => projectTeamIds.includes(String(team._id)))
  const selectedTeam = availableTeams.find((team) => String(team._id) === selectedTeamId)
  const availableEmployees = (selectedTeam?.members || []).filter((employee) =>
    employee.role === 'Employee' && employee.accountStatus === 'Active',
  )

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

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="project" label="Project" error={errors.project?.message}>
          <select
            id="project"
            className={cn(selectClass, invalid('project'))}
            {...register('project', {
              onChange: () => {
                setValue('team', '')
                setValue('assignedEmployee', '')
              },
            })}
          >
            <option value="">Select a project</option>
            {projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}
          </select>
        </Field>

        <Field id="team" label="Team" error={errors.team?.message}>
          <select
            id="team"
            disabled={!selectedProjectId}
            className={cn(selectClass, invalid('team'))}
            {...register('team', {
              onChange: () => setValue('assignedEmployee', ''),
            })}
          >
            <option value="">{selectedProjectId ? 'Select a team' : 'Select a project first'}</option>
            {availableTeams.map((team) => <option key={team._id} value={team._id}>{team.name}</option>)}
          </select>
          {selectedProjectId && availableTeams.length === 0 && (
            <p className="text-xs text-[#9b8879]">This project has no teams available to assign.</p>
          )}
        </Field>
      </div>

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
        <Field id="assignedEmployee" label="Assigned Employee" error={errors.assignedEmployee?.message}>
          <select
            id="assignedEmployee"
            disabled={!selectedTeamId}
            className={cn(selectClass, invalid('assignedEmployee'))}
            {...register('assignedEmployee')}
          >
            <option value="">{selectedTeamId ? 'Select an employee' : 'Select a team first'}</option>
            {availableEmployees.map((employee) => (
              <option key={employee._id} value={employee._id}>{employee.fullName}</option>
            ))}
          </select>
          {selectedTeamId && availableEmployees.length === 0 && (
            <p className="text-xs text-[#9b8879]">This team has no active employees available for assignment.</p>
          )}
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
