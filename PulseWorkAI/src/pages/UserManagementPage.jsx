import { useCallback, useEffect, useState } from 'react'
import { Check, CheckCircle2, Loader2, ShieldCheck, UserPlus, Users, X } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { createUser, getUsers, setUserStatus } from '@/services/userService'

const ACCOUNT_TYPES = [
  { role: 'Employee', title: 'Create Employee', description: 'Add a team member account.' },
  { role: 'Admin', title: 'Create Admin', description: 'Grant administrative access to a trusted colleague.' },
]

function AccountForm({ role, title, description, onCreated }) {
  const [values, setValues] = useState({ fullName: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (values.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (values.password !== values.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSaving(true)
    try {
      const user = await createUser({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        role,
        accountStatus: 'Active',
      })
      setValues({ fullName: '', email: '', password: '', confirmPassword: '' })
      setSuccess(`${user.fullName} was created as an ${role}.`)
      onCreated(user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const field = (name, label, type, autoComplete) => (
    <div className="space-y-2">
      <Label htmlFor={`${role}-${name}`}>{label}</Label>
      <Input
        id={`${role}-${name}`}
        type={type}
        autoComplete={autoComplete}
        required
        minLength={type === 'password' ? 6 : undefined}
        value={values[name]}
        onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
      />
    </div>
  )

  return (
    <Card className="border-[#e7d9ca]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          {role === 'Admin' ? <ShieldCheck className="h-5 w-5 text-[#754a2a]" /> : <UserPlus className="h-5 w-5 text-[#754a2a]" />}
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          {field('fullName', 'Full name', 'text', 'name')}
          {field('email', 'Email', 'email', 'email')}
          {field('password', 'Temporary password', 'password', 'new-password')}
          {field('confirmPassword', 'Confirm password', 'password', 'new-password')}
          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
          {success && <p role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4 shrink-0" />{success}</p>}
          <Button type="submit" disabled={saving} className="w-full">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? 'Creating account…' : title}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function AccountList({ title, users, loading, icon: Icon, onDecision, busyUserId }) {
  return (
    <Card className="border-[#e7d9ca]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Icon className="h-4 w-4 text-[#754a2a]" />{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? <p className="px-6 pb-6 text-sm text-[#755f4e]">Loading accounts…</p> : users.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-[#755f4e]">No accounts created yet.</p>
        ) : (
          <ul className="divide-y divide-[#efe5d9]">
            {users.map((user) => (
              <li key={user._id} className="flex items-center justify-between gap-3 px-6 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#38281f]">{user.fullName}</p>
                  <p className="truncate text-xs text-[#755f4e]">{user.email}</p>
                </div>
                {user.accountStatus === 'Pending' ? (
                  <div className="flex shrink-0 gap-2">
                    <Button type="button" size="sm" disabled={busyUserId === user._id} onClick={() => onDecision(user, 'Active')} aria-label={`Approve ${user.fullName}`}>
                      <Check className="h-4 w-4" /> Approve
                    </Button>
                    <Button type="button" size="sm" variant="outline" disabled={busyUserId === user._id} onClick={() => onDecision(user, 'Inactive')} aria-label={`Deny ${user.fullName}`}>
                      <X className="h-4 w-4" /> Deny
                    </Button>
                  </div>
                ) : (
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${user.accountStatus === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                    {user.accountStatus}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

export function UserManagementPage() {
  const [accounts, setAccounts] = useState({ Admin: [], Employee: [], Pending: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyUserId, setBusyUserId] = useState('')

  const loadAccounts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [admins, employees, pendingEmployees] = await Promise.all([
        getUsers({ role: 'Admin', limit: 100 }),
        getUsers({ role: 'Employee', limit: 100 }),
        getUsers({ role: 'Employee', status: 'Pending', limit: 100 }),
      ])
      setAccounts({
        Admin: admins,
        Employee: employees.filter((user) => user.accountStatus !== 'Pending'),
        Pending: pendingEmployees,
      })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    queueMicrotask(loadAccounts)
  }, [loadAccounts])

  const addAccount = (user) => {
    if (!ACCOUNT_TYPES.some((type) => type.role === user.role)) return
    setAccounts((current) => ({
      ...current,
      [user.role]: [user, ...current[user.role].filter((item) => item._id !== user._id)],
    }))
  }

  const decidePendingAccount = async (user, accountStatus) => {
    setBusyUserId(user._id)
    setError('')
    try {
      await setUserStatus(user._id, accountStatus)
      await loadAccounts()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyUserId('')
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="text-sm text-[#755f4e]">Workspace / User Management</p>
        <h1 className="mt-1 text-2xl font-bold text-[#38281f]">Create accounts</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#755f4e]">Create Employee and Admin accounts separately. Admin account creation is available only to signed-in Admins.</p>
      </header>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}

      <section aria-label="Create an account" className="grid gap-6 lg:grid-cols-2">
        {ACCOUNT_TYPES.map((type) => (
          <AccountForm key={type.role} {...type} onCreated={addAccount} />
        ))}
      </section>

      <section aria-label="Pending employee approvals">
        <AccountList
          title="Pending employee approvals"
          users={accounts.Pending}
          loading={loading}
          icon={Users}
          onDecision={decidePendingAccount}
          busyUserId={busyUserId}
        />
      </section>

      <section aria-label="Existing accounts" className="grid gap-6 lg:grid-cols-2">
        <AccountList title="Admin accounts" users={accounts.Admin} loading={loading} icon={ShieldCheck} />
        <AccountList title="Employee accounts" users={accounts.Employee} loading={loading} icon={Users} />
      </section>
    </div>
  )
}
