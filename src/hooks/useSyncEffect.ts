/**
 * Sync Hook
 * 登录后从服务器加载全量记录（一次性）
 * 注：每次修改记录时，useRecordsStore 已通过防抖自动落库，无需定期同步。
 */

'use client'

import { useEffect, useRef } from 'react'
import { useUserStore } from '@/store/user-store'
import { useRecordsStore } from '@/store/records-store'

export function useSyncEffect() {
  const { isAuthenticated, user, _hasHydrated } = useUserStore()
  const { loadAllRecords } = useRecordsStore()
  const hasLoadedRef = useRef(false)

  useEffect(() => {
    // 必须等 Zustand persist 水化完成后再判断登录态
    if (!_hasHydrated) return

    if (isAuthenticated && user && !hasLoadedRef.current) {
      // 再次确认 localStorage 中有 token（双保险）
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('access_token')
        if (!token) {
          console.warn('[useSyncEffect] Token not found in localStorage, skipping data load')
          return
        }
      }

      hasLoadedRef.current = true
      loadAllRecords().catch((error) => {
        if (!error?.silent) {
          console.error('[useSyncEffect] 加载数据失败:', error)
        }
      })
    }

    // 退出登录时重置，允许下次登录后重新加载
    if (!isAuthenticated) {
      hasLoadedRef.current = false
    }
  }, [_hasHydrated, isAuthenticated, user, loadAllRecords])
}
