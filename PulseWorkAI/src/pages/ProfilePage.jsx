import { useEffect, useState, useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Loader2, Mail, ShieldCheck, Camera } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import { getUser, updateUser, uploadAvatar } from '@/services/userService'
import { formatDate } from '@/utils/format'

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
  email: z.string().trim().email('Please enter a valid email address.'),
})

export function ProfilePage() {
  const { user, updateStoredUser } = useAuth()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const fileInputRef = useRef(null)

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: user.fullName, email: user.email },
  })

  useEffect(() => {
    let active = true

    getUser(user._id)
      .then((latestUser) => {
        if (!active) return
        updateStoredUser({ ...latestUser, token: user.token })
        reset({ fullName: latestUser.fullName, email: latestUser.email })
      })
      .catch(() => {
        // Keep the cached profile usable when the API is temporarily unavailable.
      })

    return () => {
      active = false
    }
  }, [user._id, user.token, reset, updateStoredUser])

  const initials = user.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

  const onSave = async (values) => {
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      updateStoredUser(await updateUser(user._id, values))
      setSaved(true)
      setEditing(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be less than 5MB')
      return
    }

    setUploading(true)
    setError('')
    try {
      const updatedUser = await uploadAvatar(user._id, file)
      updateStoredUser(updatedUser)
      setSaved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const cancel = () => {
    reset({ fullName: user.fullName, email: user.email })
    setError('')
    setEditing(false)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-[#755f4e]">Workspace / Profile</p>
        <h1 className="mt-1 text-2xl font-bold text-[#38281f]">Your Profile</h1>
      </div>

      {saved && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Profile updated.
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <Card className="border-[#e7d9ca]">
        <CardHeader className="flex-row items-center gap-4">
          <div className="relative group">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.fullName}
                className="h-16 w-16 rounded-2xl object-cover border border-[#e7d9ca]"
              />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f3e8da] text-xl font-bold text-[#754a2a]">
                {initials}
              </span>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="h-5 w-5 text-white animate-spin" />
              ) : (
                <Camera className="h-5 w-5 text-white" />
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>

          <div>
            <CardTitle className="text-xl">{user.fullName}</CardTitle>
            <CardDescription className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />{user.email}
              </span>
              <span className="inline-flex items-center gap-1 capitalize">
                <ShieldCheck className="h-3.5 w-3.5" />{user.role}
              </span>
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          {!editing ? (
            <div className="space-y-4">
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[#755f4e]">Full name</dt>
                  <dd className="text-sm font-medium text-[#38281f]">{user.fullName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#755f4e]">Email</dt>
                  <dd className="text-sm font-medium text-[#38281f]">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#755f4e]">Role</dt>
                  <dd className="text-sm font-medium capitalize text-[#38281f]">{user.role}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#755f4e]">Member since</dt>
                  <dd className="text-sm font-medium text-[#38281f]">{formatDate(user.createdAt)}</dd>
                </div>
              </dl>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSaved(false)
                  setEditing(true)
                }}
              >
                Edit profile
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSave)} noValidate className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full name</Label>
                <Input id="fullName" {...register('fullName')} />
                {errors.fullName && (
                  <p role="alert" className="text-xs text-[#a12f37]">
                    {errors.fullName.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" {...register('email')} />
                {errors.email && (
                  <p role="alert" className="text-xs text-[#a12f37]">
                    {errors.email.message}
                  </p>
                )}
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
                </Button>
                <Button type="button" variant="outline" onClick={cancel} disabled={saving}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
