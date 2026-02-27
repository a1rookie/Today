/**
 * Records Store
 * 每日记录状态管理 - 直接与后端数据库交互 (Zustand)
 * 每次 updateRecord 均防抖落库，登录后通过 loadAllRecords 从服务器拉取全量数据。
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { apiClient, type DailyRecord, type DailyRecordCreate } from '@/lib/api-client'

// 防抖定时器（按日期键）
const saveTimers: Record<string, ReturnType<typeof setTimeout>> = {}
const DEBOUNCE_MS = 800

function makeDefaultRecord(date: string): DailyRecord {
  return {
    id: 0,
    user_id: 0,
    date,
    worth_living: null,
    observation: null,
    regret: null,
    is_worth_remembering: null,
    ai_message: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

interface RecordsState {
  records: Record<string, DailyRecord>
  lastSyncTime: string | null
  isSyncing: boolean
  error: string | null

  // 获取/创建记录
  getOrDefaultRecord: (date: string) => DailyRecord
  /** 立即更新本地状态，防抖后自动同步到后端 */
  updateRecord: (date: string, data: Partial<DailyRecord>) => void
  /** 登录后一次性从服务器拉取全量数据 */
  loadAllRecords: () => Promise<void>
  /** 保留兼容性 */
  syncWithServer: () => Promise<void>
  clearError: () => void

  // 统计/日历（纯本地计算）
  getMonthRecords: (year: number, month: number) => DailyRecord[]
  getStats: (year: number, month: number) => {
    totalDays: number
    worthRememberingDays: number
    plainDays: number
    worthRate: number
    keywords: { word: string; count: number }[]
  }
  getCalendarData: (
    year: number,
    month: number
  ) => Record<string, { hasRecord: boolean; isWorth: boolean | null }>
}

export const useRecordsStore = create<RecordsState>()(
  persist(
    (set, get) => ({
      records: {},
      lastSyncTime: null,
      isSyncing: false,
      error: null,

      getOrDefaultRecord: (date: string) => get().records[date] ?? makeDefaultRecord(date),

      updateRecord: (date: string, data: Partial<DailyRecord>) => {
        const existing = get().getOrDefaultRecord(date)
        const updated: DailyRecord = {
          ...existing,
          ...data,
          updated_at: new Date().toISOString(),
        }
        set({ records: { ...get().records, [date]: updated } })

        // 防抖 800ms 后自动落库
        if (saveTimers[date]) clearTimeout(saveTimers[date])
        saveTimers[date] = setTimeout(async () => {
          try {
            const payload: DailyRecordCreate = {
              date,
              worth_living: updated.worth_living,
              observation: updated.observation,
              regret: updated.regret,
              is_worth_remembering: updated.is_worth_remembering,
              ai_message: updated.ai_message,
            }
            // POST /daily-records/ 后端做 upsert
            const saved = await apiClient.createRecord(payload)
            // 回写服务器生成的真实 id
            set(state => ({
              records: {
                ...state.records,
                [date]: { ...state.records[date], id: saved.id, user_id: saved.user_id },
              },
            }))
          } catch (err: any) {
            if (!err?.silent) console.error('[records-store] 自动落库失败:', err)
          }
        }, DEBOUNCE_MS)
      },

      loadAllRecords: async () => {
        set({ isSyncing: true, error: null })
        try {
          const records = await apiClient.getAllRecords()
          const recordsMap: Record<string, DailyRecord> = {}
          records.forEach(r => { recordsMap[r.date] = r })
          set({ records: recordsMap, lastSyncTime: new Date().toISOString(), isSyncing: false })
        } catch (err: any) {
          if (err?.status === 401 || err?.silent) { set({ isSyncing: false }); return }
          set({ error: err instanceof Error ? err.message : '加载记录失败', isSyncing: false })
        }
      },

      syncWithServer: async () => get().loadAllRecords(),

      clearError: () => set({ error: null }),

      // ─── 纯本地统计计算 ──────────────────────────────────────────────────

      getMonthRecords: (year: number, month: number) => {
        const daysInMonth = new Date(year, month, 0).getDate()
        const results: DailyRecord[] = []
        for (let d = 1; d <= daysInMonth; d++) {
          const key = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
          if (get().records[key]) results.push(get().records[key])
        }
        return results
      },

      getStats: (year: number, month: number) => {
        const filtered = get().getMonthRecords(year, month)
        const totalDays = filtered.length
        const worthRememberingDays = filtered.filter(r => r.is_worth_remembering === true).length
        const plainDays = filtered.filter(r => r.is_worth_remembering === false).length

        const keywords: Record<string, number> = {}
        filtered.forEach(r => {
          const text = `${r.worth_living ?? ''} ${r.observation ?? ''} ${r.regret ?? ''}`
          const words = text.match(/[\u4e00-\u9fa5]{2,}/g) || []
          words.forEach(w => { keywords[w] = (keywords[w] || 0) + 1 })
        })
        const sortedKeywords = Object.entries(keywords)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 20)
          .map(([word, count]) => ({ word, count }))

        return { totalDays, worthRememberingDays, plainDays, worthRate: totalDays > 0 ? Math.round((worthRememberingDays / totalDays) * 100) : 0, keywords: sortedKeywords }
      },

      getCalendarData: (year: number, month: number) => {
        const daysInMonth = new Date(year, month, 0).getDate()
        const data: Record<string, { hasRecord: boolean; isWorth: boolean | null }> = {}
        for (let d = 1; d <= daysInMonth; d++) {
          const key = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
          const r = get().records[key]
          data[key] = {
            hasRecord: !!r && !!(r.worth_living || r.observation || r.regret),
            isWorth: r?.is_worth_remembering ?? null,
          }
        }
        return data
      },
    }),
    { name: 'records-storage' }
  )
)
