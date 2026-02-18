import axios from 'axios'

const client = axios.create({
  baseURL: '/api',
})

client.interceptors.request.use((config) => {
  const user = localStorage.getItem('rv_user')
  const pass = localStorage.getItem('rv_pass')
  if (user && pass) {
    config.headers.Authorization = `Basic ${btoa(user + ':' + pass)}`
  }
  return config
})

export default client
