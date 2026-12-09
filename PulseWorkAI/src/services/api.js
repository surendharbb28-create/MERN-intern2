import axios from 'axios'

// Reusable Axios instance for the PulseWorks Express backend.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// Normalise every failure into an Error with a readable message.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isAuthenticationRequest = /^\/auth\/(login|register)(\?|$)/.test(url)
    if (status === 401 && !isAuthenticationRequest && window.localStorage.getItem('pulseworks_user')) {
      window.localStorage.removeItem('pulseworks_user')
      window.dispatchEvent(new Event('pulseworks:session-expired'))
    }

    let message = 'Something went wrong. Please try again.'
    if (error.response) {
      const data = error.response.data
      message = data?.message || message
      if (Array.isArray(data?.errors) && data.errors.length) {
        message += `: ${data.errors.map((e) => e.message).join(', ')}`
      }
    } else if (error.code === 'ECONNABORTED') {
      message = 'The request timed out. Please try again.'
    } else if (error.request) {
      message = `Cannot reach the server at ${API_BASE_URL}. Is the backend running?`
    }
    const err = new Error(message)
    err.status = status
    return Promise.reject(err)
  },
)

export default api
