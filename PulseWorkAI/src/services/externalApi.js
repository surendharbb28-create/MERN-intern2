import axios from 'axios'

// Separate instance for the public DummyJSON mock API (Task 6).
const externalApi = axios.create({
  baseURL: 'https://dummyjson.com',
  timeout: 10000,
})

externalApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response
      ? `Mock API error (${error.response.status}). Please retry.`
      : 'Unable to reach the mock API. Check your internet connection and retry.'
    return Promise.reject(new Error(message))
  },
)

export default externalApi
