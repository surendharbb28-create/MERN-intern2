import { useEffect, useState } from 'react'
import { getProjects, getTeams } from '@/services/workspaceService'

export function useTaskFormOptions() {
  const [options, setOptions] = useState({ projects: [], teams: [], loading: true, error: '' })

  useEffect(() => {
    let active = true
    Promise.all([getProjects(), getTeams()])
      .then(([projects, teams]) => {
        if (active) setOptions({ projects, teams, loading: false, error: '' })
      })
      .catch((error) => {
        if (active) setOptions({ projects: [], teams: [], loading: false, error: error.message })
      })
    return () => { active = false }
  }, [])

  return options
}
