import { useCallback, useEffect, useState } from 'react'

/**
 * Runs an async loader with loading/error state and a retry function.
 * The loader is called on mount and whenever `deps` change.
 */
export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: '' }))
    ;(async () => {
      try {
        const data = await loader()
        if (!cancelled) setState({ data, loading: false, error: '' })
      } catch (err) {
        if (!cancelled) setState({ data: null, loading: false, error: err.message })
      } finally {
        /* loading flag is cleared in both branches above */
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...state, retry }
}
