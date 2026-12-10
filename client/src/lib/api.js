import axios from 'axios'

// In production the API is served from the same origin, so a relative base works.
// Set VITE_API_URL to point the client at a separately hosted API.
const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('webora_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api
