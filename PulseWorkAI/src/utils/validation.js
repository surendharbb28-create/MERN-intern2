const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Validates an email address string and returns an error message or empty string.
 */
export function validateEmail(email) {
  const trimmed = email.trim()
  if (!trimmed) return 'Email address is required.'
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.'
  return ''
}

/**
 * Validates a password string with minimum length rules.
 */
export function validatePassword(password, minLength = 6) {
  if (!password) return 'Password is required.'
  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters.`
  }
  return ''
}

/**
 * Validates login form fields and returns an errors map.
 */
export function validateLoginForm({ email, password }) {
  const errors = {}
  const emailError = validateEmail(email)
  if (emailError) errors.email = emailError

  const passwordError = validatePassword(password)
  if (passwordError) errors.password = passwordError

  return errors
}

/**
 * Validates registration form fields and ensures passwords match.
 */
export function validateRegisterForm({
  fullName,
  email,
  password,
  confirmPassword,
}) {
  const errors = {}

  if (!fullName.trim()) {
    errors.fullName = 'Full name is required.'
  } else if (fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  }

  const emailError = validateEmail(email)
  if (emailError) errors.email = emailError

  const passwordError = validatePassword(password)
  if (passwordError) errors.password = passwordError

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}
