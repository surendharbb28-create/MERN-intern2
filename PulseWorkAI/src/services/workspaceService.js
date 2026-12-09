import api from './api'

export const getProjects = async () => (await api.get('/projects', { params: { limit: 100 } })).data.data
export const getTeams = async () => (await api.get('/teams', { params: { limit: 100 } })).data.data
