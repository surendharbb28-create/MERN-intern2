import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { PREFERENCE_DEFAULTS, PREFERENCES_KEY } from '@/lib/preferences'
import { deleteUser, updateUser } from '@/services/userService'

const passwordSchema = z
  .object({
    password: z.string().min(6, 'Password must be at least 6 characters.'),
    confirm: z.string().min(1, 'Please confirm the new password.'),
  })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match.', path: ['confirm'] })

function Toggle({ id, label, description, checked, onChange }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium text-[#38281f]">{label}</span>
        <span className="block text-xs text-[#755f4e]">{description}</span>
      </span>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-[#754a2a]" />
    </label>
  )
}

export function SettingsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [prefs, setPrefs] = useLocalStorage(PREFERENCES_KEY, PREFERENCE_DEFAULTS)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', confirm: '' },
  })

  const changePassword = async ({ password }) => {
    setBusy(true); setError(''); setMessage('')
    try {
      await updateUser(user._id, { password })
      setMessage('Password updated.')
      reset()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const deleteAccount = async () => {
    if (!window.confirm('Permanently delete your account? This cannot be undone.')) return
    setBusy(true); setError('')
    try {
      await deleteUser(user._id)
      logout()
      navigate('/')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-[#755f4e]">Workspace / Settings</p>
        <h1 className="mt-1 text-2xl font-bold text-[#38281f]">Settings</h1>
      </div>

      {message && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4" />{message}</div>}
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}

      <Card className="border-[#e7d9ca]">
        <CardHeader>
          <CardTitle>Application preferences</CardTitle>
          <CardDescription>Saved in this browser and applied immediately.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-[#efe5d9]">
          <Toggle id="emailNotifications" label="Email notifications" description="Receive an email when a task assigned to you changes." checked={prefs.emailNotifications} onChange={(v) => setPrefs((p) => ({ ...p, emailNotifications: v }))} />
          <Toggle id="weeklyDigest" label="Weekly digest" description="Get a weekly summary of task progress." checked={prefs.weeklyDigest} onChange={(v) => setPrefs((p) => ({ ...p, weeklyDigest: v }))} />
          <Toggle id="compactTable" label="Compact task table" description="Use tighter row spacing on the All Tasks page." checked={prefs.compactTable} onChange={(v) => setPrefs((p) => ({ ...p, compactTable: v }))} />
          <div className="flex items-center justify-between gap-4 py-3">
            <label htmlFor="defaultSort" className="text-sm font-medium text-[#38281f]">Default task sorting</label>
            <select id="defaultSort" value={prefs.defaultSort} onChange={(e) => setPrefs((p) => ({ ...p, defaultSort: e.target.value }))} className="h-9 rounded-lg border border-[#decdbb] bg-white px-2 text-sm">
              <option value="newest">Newest first</option>
              <option value="dueDate">Due date</option>
              <option value="priority">Priority</option>
              <option value="title">Title A–Z</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-[#e7d9ca]">
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Signed in as {user.email}.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(changePassword)} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
              {errors.password && <p role="alert" className="text-xs text-[#a12f37]">{errors.password.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirm new password</Label>
              <Input id="confirm" type="password" autoComplete="new-password" {...register('confirm')} />
              {errors.confirm && <p role="alert" className="text-xs text-[#a12f37]">{errors.confirm.message}</p>}
            </div>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Update password</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-rose-200">
        <CardHeader>
          <CardTitle className="text-rose-700">Danger zone</CardTitle>
          <CardDescription>Deleting your account removes it from the database.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="destructive" onClick={deleteAccount} disabled={busy}>Delete account</Button>
        </CardContent>
      </Card>
    </div>
  )
}
