import { useState } from 'react'
import { ArrowRight, Lock, Mail, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/AuthLayout'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'
import { validateRegisterForm } from '@/utils/validation'

/**
 * Registration page matching Login styling with password confirmation validation.
 */
export function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Employee',
    adminRegistrationCode: '',
  })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const handleChange = (e) => {
    const { name, value } = e.target
    const nextData = { ...formData, [name]: value }
    setFormData(nextData)
    if (touched[name] || (name === 'password' && touched.confirmPassword)) {
      const nextErrors = validateRegisterForm(nextData)
      setErrors((prev) => ({
        ...prev,
        [name]: nextErrors[name] || '',
        ...(name === 'password' && touched.confirmPassword
          ? { confirmPassword: nextErrors.confirmPassword || '' }
          : {}),
      }))
    }
  }

  const handleBlur = (e) => {
    const { name } = e.target
    setTouched((prev) => ({ ...prev, [name]: true }))
    const nextErrors = validateRegisterForm(formData)
    setErrors((prev) => ({ ...prev, [name]: nextErrors[name] || '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    setTouched({
      fullName: true,
      email: true,
      password: true,
      confirmPassword: true,
    })

    const validationErrors = validateRegisterForm(formData)
    if (formData.role === 'Admin' && !formData.adminRegistrationCode.trim()) {
      validationErrors.adminRegistrationCode = 'Admin registration code is required.'
    }
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) return

    setSubmitting(true)
    try {
      await register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
        adminRegistrationCode: formData.role === 'Admin' ? formData.adminRegistrationCode : undefined,
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setSubmitError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      imageSrc="/images/team-planning.jpg"
      imageAlt="Colleagues collaborating around a shared plan"
      imageTitle="Great work starts together."
      imageDescription="Create your workspace and turn the next big idea into a team effort."
    >
      <Card className="border-[#e7d9ca] shadow-[#5b3920]/10">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-2xl font-bold">
            Create your account
          </CardTitle>
          <CardDescription>
            Choose an Employee account or register an Admin account with an Admin registration code.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="register-role" className="text-sm font-medium text-[#493629]">Account type</label>
              <select
                id="register-role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="h-10 w-full rounded-lg border border-[#decdbb] bg-white px-3 text-sm text-[#3b2a1e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80"
              >
                <option value="Employee">Employee</option>
                <option value="Admin">Admin</option>
              </select>
              {formData.role === 'Admin' && (
                <p className="text-xs text-[#755f4e]">Admin registration requires a code configured by the workspace owner.</p>
              )}
            </div>

            <FormField
              id="register-full-name"
              name="fullName"
              label="Full Name"
              type="text"
              value={formData.fullName}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Alex Morgan"
              autoComplete="name"
              icon={User}
              error={errors.fullName}
            />

            <FormField
              id="register-email"
              name="email"
              label="Email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="you@company.com"
              autoComplete="email"
              icon={Mail}
              error={errors.email}
            />

            <FormField
              id="register-password"
              name="password"
              label="Password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="At least 6 characters"
              autoComplete="new-password"
              icon={Lock}
              error={errors.password}
            />

            <FormField
              id="register-confirm-password"
              name="confirmPassword"
              label="Confirm Password"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              icon={Lock}
              error={errors.confirmPassword}
            />

            {formData.role === 'Admin' && (
              <FormField
                id="register-admin-code"
                name="adminRegistrationCode"
                label="Admin registration code"
                type="password"
                value={formData.adminRegistrationCode}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter your Admin invite code"
                autoComplete="off"
                icon={Lock}
                error={errors.adminRegistrationCode}
              />
            )}

            {submitError && (
              <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {submitError}
              </div>
            )}

            <Button type="submit" size="lg" className="mt-2 w-full" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center border-t border-[#e7d9ca] pt-5">
          <p className="text-sm text-[#755f4e]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-[#754a2a] transition-colors hover:text-[#4a2d1d] hover:underline"
            >
              Login
            </Link>
            <span className="mx-2 text-[#b8a797]">·</span>
            <Link
              to="/"
              className="font-medium text-[#754a2a] transition-colors hover:text-[#4a2d1d] hover:underline"
            >
              Return home
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
