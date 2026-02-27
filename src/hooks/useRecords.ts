'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

export interface DailyRecord {
  date: string // YYYY-MM-DD
  worthLiving: string // 今天哪件事没白活
  observation: string // 今天观察到了什么
  regret: string // 今天有什么遗憾
  isWorthRemembering: boolean | null // 值得记住/平淡/null
  aiMessage: string // AI寄语
  createdAt: string
  updatedAt: string
}

const STORAGE_KEY = 'daily-life-records'

// 获取今天的日期字符串 YYYY-MM-DD
export function getTodayString(): string {
  const now = new Date()
  return now.toISOString().split('T')[0]
}

// 计算人生天数（假设出生日期为1995年1月1日，用户可以自定义）
export function calculateLifeDays(birthDate?: string): number {
  const birth = birthDate ? new Date(birthDate) : new Date('1995-01-01')
  const today = new Date()
  const diffTime = Math.abs(today.getTime() - birth.getTime())
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
}

// 格式化日期显示
export function formatDateDisplay(dateStr: string): { month: string; day: string; weekday: string } {
  const date = new Date(dateStr)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const weekday = weekdays[date.getDay()]
  
  return {
    month: `${month}月`,
    day: `${day}日`,
    weekday
  }
}

// 获取默认记录
function getDefaultRecord(date: string): DailyRecord {
  return {
    date,
    worthLiving: '',
    observation: '',
    regret: '',
    isWorthRemembering: null,
    aiMessage: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
}

// 从localStorage读取数据
function loadRecordsFromStorage(): Record<string, DailyRecord> {
  if (typeof window === 'undefined') return {}
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored) {
    try {
      return JSON.parse(stored)
    } catch (e) {
      console.error('Failed to parse records:', e)
    }
  }
  return {}
}

export function useRecords() {
  const [records, setRecords] = useState<Record<string, DailyRecord>>({})
  const [isLoaded, setIsLoaded] = useState(false)
  const initialLoadDone = useRef(false)

  // 从localStorage加载数据
  useEffect(() => {
    if (initialLoadDone.current) return
    initialLoadDone.current = true
    
    // 使用 setTimeout 来避免同步setState
    const timeoutId = setTimeout(() => {
      const loadedRecords = loadRecordsFromStorage()
      setRecords(loadedRecords)
      setIsLoaded(true)
    }, 0)
    
    return () => clearTimeout(timeoutId)
  }, [])

  // 保存到localStorage
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
    }
  }, [records, isLoaded])

  // 获取某天的记录
  const getRecord = useCallback((date: string): DailyRecord => {
    return records[date] || getDefaultRecord(date)
  }, [records])

  // 更新某天的记录
  const updateRecord = useCallback((date: string, updates: Partial<DailyRecord>) => {
    setRecords(prev => ({
      ...prev,
      [date]: {
        ...getRecord(date),
        ...updates,
        updatedAt: new Date().toISOString()
      }
    }))
  }, [getRecord])

  // 获取月度记录
  const getMonthRecords = useCallback((year: number, month: number): DailyRecord[] => {
    const recordsList: DailyRecord[] = []
    const daysInMonth = new Date(year, month, 0).getDate()
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      if (records[dateStr]) {
        recordsList.push(records[dateStr])
      }
    }
    
    return recordsList
  }, [records])

  // 获取统计数据
  const getStats = useCallback((year: number, month?: number) => {
    let filteredRecords: DailyRecord[] = []
    
    if (month) {
      filteredRecords = getMonthRecords(year, month)
    } else {
      // 年度统计
      Object.values(records).forEach(record => {
        const recordYear = new Date(record.date).getFullYear()
        if (recordYear === year) {
          filteredRecords.push(record)
        }
      })
    }

    const totalDays = filteredRecords.length
    const worthRememberingDays = filteredRecords.filter(r => r.isWorthRemembering === true).length
    const plainDays = filteredRecords.filter(r => r.isWorthRemembering === false).length
    
    // 提取关键词
    const keywords: Record<string, number> = {}
    filteredRecords.forEach(record => {
      const text = `${record.worthLiving} ${record.observation} ${record.regret}`
      // 简单的关键词提取（实际应用中可以使用更复杂的NLP）
      const words = text.match(/[\u4e00-\u9fa5]{2,}/g) || []
      words.forEach(word => {
        keywords[word] = (keywords[word] || 0) + 1
      })
    })
    
    // 排序关键词
    const sortedKeywords = Object.entries(keywords)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word, count]) => ({ word, count }))

    return {
      totalDays,
      worthRememberingDays,
      plainDays,
      worthRate: totalDays > 0 ? Math.round((worthRememberingDays / totalDays) * 100) : 0,
      keywords: sortedKeywords
    }
  }, [records, getMonthRecords])

  // 获取所有记录日历数据
  const getCalendarData = useCallback((year: number, month: number) => {
    const data: Record<string, { hasRecord: boolean; isWorth: boolean | null }> = {}
    const daysInMonth = new Date(year, month, 0).getDate()
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const record = records[dateStr]
      data[dateStr] = {
        hasRecord: !!record && !!(record.worthLiving || record.observation || record.regret),
        isWorth: record?.isWorthRemembering ?? null
      }
    }
    
    return data
  }, [records])

  return {
    records,
    isLoaded,
    getRecord,
    updateRecord,
    getMonthRecords,
    getStats,
    getCalendarData
  }
}
