import axios from 'axios'
import { ENV } from '@/shared/config/env'

export const anthropicClient = axios.create({
  baseURL: 'https://api.anthropic.com/v1',
  headers: {
    'Content-Type': 'application/json',
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  },
})

anthropicClient.interceptors.request.use((config) => {
  config.headers['x-api-key'] = ENV.ANTHROPIC_API_KEY
  return config
})

export interface AnthropicMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AnthropicRequest {
  model: string
  max_tokens: number
  system?: string
  messages: AnthropicMessage[]
  tools?: object[]
}
