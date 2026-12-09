import { useEffect, useState } from 'react'
import { FALLBACK_EMPLOYEES } from '@/lib/constants'
import { getEmployees } from '@/services/userService'

// Employee names for the "Assigned Employee" dropdown, from the backend with a safe fallback.
export function useEmployees() {
  const [employees, setEmployees] = useState(FALLBACK_EMPLOYEES)
  useEffect(() => {
    let cancelled = false
    getEmployees()
      .then((list) => {
        const names = list.map((e) => e.name).filter(Boolean)
        if (!cancelled && names.length) setEmployees(names)
      })
      .catch(() => {}) // fallback list stays in place
    return () => {
      cancelled = true
    }
  }, [])
  return employees
}
