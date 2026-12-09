import externalApi from './externalApi'

// https://dummyjson.com/users
export async function fetchDummyUsers({ limit = 12, skip = 0 } = {}) {
  const { data } = await externalApi.get('/users', {
    params: { limit, skip, select: 'firstName,lastName,email,age,image,company' },
  })
  return data // { users, total, skip, limit }
}

// https://dummyjson.com/todos
export async function fetchDummyTodos({ limit = 12, skip = 0 } = {}) {
  const { data } = await externalApi.get('/todos', { params: { limit, skip } })
  return data // { todos, total, skip, limit }
}
