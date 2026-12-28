import axios from 'axios'
import { env } from '@/config/env.config'

export function gateway() {
  return axios.create({
    baseURL: env.apiUrl, timeout: 15000, withCredentials: true,
    allowAbsoluteUrls: false, headers: { Accept: 'application/json' },
  })
}
