import api from './api'

const unwrap = (res) => res.data.data

export const getUsers = async (params) => unwrap(await api.get('/users', { params }))
export const getUser = async (id) => unwrap(await api.get(`/users/${id}`))
export const createUser = async (payload) => unwrap(await api.post('/users', payload))
export const updateUser = async (id, payload) => unwrap(await api.put(`/users/${id}`, payload))
export const setUserStatus = async (id, accountStatus) =>
  unwrap(await api.patch(`/users/${id}/status`, { accountStatus, expectedStatus: 'Pending' }))
export const deleteUser = async (id) => unwrap(await api.delete(`/users/${id}`))
export const getEmployees = async () => unwrap(await api.get('/employees'))

export const uploadAvatar = async (userId, file) => {
  const formData = new FormData()
  formData.append('avatar', file)

  const res = await api.post(`/users/${userId}/avatar`, formData, {
    headers: { 'Content-Type': undefined },
  })
  return res.data.data
}
