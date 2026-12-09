import api from './api'

const unwrap = (res) => res.data.data

export const getTasks = async (params) => unwrap(await api.get('/tasks', { params }))
export const getTask = async (id) => unwrap(await api.get(`/tasks/${id}`))
export const createTask = async (payload, imageFile) => {
  if (!imageFile) return unwrap(await api.post('/tasks', payload))
  const formData = new FormData()
  Object.entries(payload).forEach(([key, value]) => formData.append(key, value))
  formData.append('image', imageFile)
  return unwrap(await api.post('/tasks', formData, {
    headers: { 'Content-Type': undefined },
  }))
}
export const updateTask = async (id, payload, imageFile) => {
  if (!imageFile) return unwrap(await api.put(`/tasks/${id}`, payload))
  const formData = new FormData()
  Object.entries(payload).forEach(([key, value]) => formData.append(key, value))
  formData.append('image', imageFile)
  return unwrap(await api.put(`/tasks/${id}`, formData, {
    headers: { 'Content-Type': undefined },
  }))
}
export const updateTaskStatus = async (id, status) =>
  unwrap(await api.patch(`/tasks/${id}/status`, { status }))
export const deleteTask = async (id) => unwrap(await api.delete(`/tasks/${id}`))
