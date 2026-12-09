import api from './api'

export const loginRequest = async (email, password) =>
  (await api.post('/auth/login', { email, password })).data.data

export const registerRequest = async ({ fullName, email, password, role, adminRegistrationCode }) =>
  (await api.post('/auth/register', { fullName, email, password, role, adminRegistrationCode })).data.data

export const logoutRequest = async () => api.post('/auth/logout')

export const checkHealth = async () => (await api.get('/health', { timeout: 4000 })).data
