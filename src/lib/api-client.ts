/**
 * API Client
 * 后端 API 客户端封装
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

interface ApiResponse<T> {
  data?: T
  error?: string
  code?: string
  message?: string
}

class ApiClient {
  private baseUrl: string
  private token: string | null = null

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
    // 初始化时检查 localStorage 中的 token
    if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('access_token')
      if (storedToken) {
        this.token = storedToken
      }
    }
  }

  getToken(): string | null {
    // 永远以 localStorage 为主权威来源，不依赖内存缓存
    // 避免 SSR 初始化时 token 为 null、以及 setToken(null) 后的竞态问题
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('access_token')
      if (stored) {
        this.token = stored // 同步内存
        return stored
      }
    }
    return this.token
  }

  setToken(token: string | null) {
    this.token = token
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('access_token', token)
      } else {
        localStorage.removeItem('access_token')
      }
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    // 每次请求时都尝试获取最新的 token
    const token = this.getToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    } else if (process.env.NODE_ENV === 'development') {
      // 开发模式下警告：非登录/注册接口却没有 token
      const noAuthEndpoints = ['/auth/login', '/auth/register', '/auth/send-sms', '/auth/reset-password']
      if (!noAuthEndpoints.some(ep => endpoint.startsWith(ep))) {
        console.warn('[ApiClient] ⚠️  No token for authenticated endpoint:', endpoint)
      }
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      // 对于401错误，特殊处理
      if (response.status === 401) {
        const error = await response.json().catch(() => ({ detail: 'Unauthorized' }))
        // 仅派发事件，不在这里清除 token
        // token 清除由 handleUnauthorized → logout() 统一处理，避免并发请求互相干扰
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('auth:unauthorized'))
        }
        throw { status: 401, message: error.detail || 'Unauthorized', silent: true }
      }
      
      const error = await response.json().catch(() => ({ message: 'Network error' }))
      throw new Error(error.message || error.detail || 'Request failed')
    }

    return response.json()
  }

  // 认证相关
  async sendSms(phone: string, purpose: 'register' | 'login' | 'reset') {
    return this.request<{ message: string; expire_seconds: number }>('/auth/send-sms', {
      method: 'POST',
      body: JSON.stringify({ phone, purpose }),
    })
  }

  async register(data: {
    phone: string
    sms_code: string
    password?: string
    nickname?: string
  }) {
    const response = await this.request<{
      access_token: string
      refresh_token: string
      user: User
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    this.setToken(response.access_token)
    return response
  }

  async login(data: {
    phone: string
    password?: string
    sms_code?: string
  }) {
    const response = await this.request<{
      access_token: string
      refresh_token: string
      user: User
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    this.setToken(response.access_token)
    return response
  }

  async resetPassword(data: {
    phone: string
    sms_code: string
    new_password: string
  }) {
    return this.request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getCurrentUser() {
    return this.request<User>('/auth/me', {
      method: 'GET',
    })
  }

  async updateUser(data: {
    nickname?: string
    birthdate?: string
    avatar?: string
  }) {
    return this.request<User>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  // 每日记录相关
  async getAllRecords() {
    return this.request<DailyRecord[]>('/daily-records/', {
      method: 'GET',
    })
  }

  async getRecordByDate(date: string) {
    return this.request<DailyRecord>(`/daily-records/${date}`, {
      method: 'GET',
    })
  }

  async createRecord(data: DailyRecordCreate) {
    return this.request<DailyRecord>('/daily-records/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateRecord(date: string, data: DailyRecordUpdate) {
    return this.request<DailyRecord>(`/daily-records/${date}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async syncRecords(data: {
    records: DailyRecordCreate[]
    last_sync_time?: string
  }) {
    return this.request<{
      synced_count: number
      records: DailyRecord[]
      sync_time: string
    }>('/daily-records/sync', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // AI 相关
  async generateAIMessage(data: {
    worth_living?: string | null
    observation?: string | null
    regret?: string | null
    is_worth_remembering?: boolean | null
  }) {
    return this.request<{ message: string }>('/ai/daily-message', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  logout() {
    this.setToken(null)
  }
}

// 导出单例
export const apiClient = new ApiClient(API_BASE_URL)

// 类型定义
export interface User {
  id: number
  phone: string
  nickname: string | null
  avatar: string | null
  birthdate: string | null
  bio: string | null
  is_active: boolean
  is_verified: boolean
  created_at: string
  last_login_at: string | null
}

export interface DailyRecord {
  id: number
  user_id: number
  date: string
  worth_living: string | null
  observation: string | null
  regret: string | null
  is_worth_remembering: boolean | null
  ai_message: string | null
  created_at: string
  updated_at: string
}

export interface DailyRecordCreate {
  date: string
  worth_living?: string | null
  observation?: string | null
  regret?: string | null
  is_worth_remembering?: boolean | null
  ai_message?: string | null
}

export interface DailyRecordUpdate {
  worth_living?: string | null
  observation?: string | null
  regret?: string | null
  is_worth_remembering?: boolean | null
  ai_message?: string | null
}
