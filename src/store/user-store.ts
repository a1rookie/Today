/**
 * User Store
 * 用户状态管理 (Zustand)
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { apiClient, type User } from '@/lib/api-client'

interface UserState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  /** Zustand persist 水化完成标志，水化前不能做登录判断 */
  _hasHydrated: boolean

  // Actions
  login: (phone: string, password?: string, sms_code?: string) => Promise<void>
  register: (phone: string, sms_code: string, password?: string, nickname?: string) => Promise<void>
  logout: () => void
  fetchCurrentUser: () => Promise<void>
  clearError: () => void
  setHasHydrated: (v: boolean) => void
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      _hasHydrated: false,

      login: async (phone: string, password?: string, sms_code?: string) => {
        set({ isLoading: true, error: null })
        try {
          const response = await apiClient.login({ phone, password, sms_code })
          set({
            user: response.user,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '登录失败',
            isLoading: false,
          })
          throw error
        }
      },

      register: async (phone: string, sms_code: string, password?: string, nickname?: string) => {
        set({ isLoading: true, error: null })
        try {
          const response = await apiClient.register({ phone, sms_code, password, nickname })
          set({
            user: response.user,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '注册失败',
            isLoading: false,
          })
          throw error
        }
      },

      logout: () => {
        apiClient.logout()
        set({
          user: null,
          isAuthenticated: false,
          error: null,
        })
      },

      fetchCurrentUser: async () => {
        set({ isLoading: true })
        try {
          const user = await apiClient.getCurrentUser()
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (error: any) {
          // 如果是401错误，清除用户状态
          if (error?.status === 401 || error?.silent) {
            set({
              user: null,
              isAuthenticated: false,
              isLoading: false,
            })
            // 清除token
            apiClient.setToken(null)
            return
          }
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
          })
        }
      },

      clearError: () => set({ error: null }),

      setHasHydrated: (v: boolean) => set({ _hasHydrated: v }),
    }),
    {
      name: 'user-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        // persist 从 localStorage 恢复完成后将标志置为 true
        state?.setHasHydrated(true)
      },
    }
  )
)
