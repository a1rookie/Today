'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { CalendarHeatmap } from './CalendarHeatmap'
import { DatePicker } from './DatePicker'
import { TrendingUp, BookOpen, Heart } from 'lucide-react'
import type { DailyRecord } from '@/lib/api-client'

interface StatViewProps {
  calendarData: Record<string, { hasRecord: boolean; isWorth: boolean | null }>
  stats: {
    totalDays: number
    worthRememberingDays: number
    plainDays: number
    worthRate: number
    keywords: { word: string; count: number }[]
  }
  monthRecords: DailyRecord[]
  currentYear: number
  currentMonth: number
  onMonthChange: (year: number, month: number) => void
  onSelectDate?: (date: string) => void
  selectedDate?: string
}

export function StatView({
  calendarData,
  stats,
  monthRecords,
  currentYear,
  currentMonth,
  onMonthChange,
  onSelectDate,
  selectedDate
}: StatViewProps) {
  const [viewMode, setViewMode] = useState<'month' | 'year'>('month')

  return (
    <div className="space-y-6">
      {/* 视图切换 */}
      <div className="flex justify-center">
        <div className="bg-white/70 backdrop-blur-sm rounded-xl p-1 flex gap-1 border border-white/50 shadow-md">
          <button
            onClick={() => setViewMode('month')}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              viewMode === 'month'
                ? "bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md"
                : "text-slate-600 hover:bg-white/50"
            )}
          >
            月度视图
          </button>
          <button
            onClick={() => setViewMode('year')}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              viewMode === 'year'
                ? "bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md"
                : "text-slate-600 hover:bg-white/50"
            )}
          >
            年度视图
          </button>
        </div>
      </div>

      {viewMode === 'month' ? (
        <>
          {/* 日期选择器 */}
          <DatePicker
            currentYear={currentYear}
            currentMonth={currentMonth}
            onMonthChange={onMonthChange}
          />

          {/* 日历热力图 */}
          <CalendarHeatmap
            year={currentYear}
            month={currentMonth}
            data={calendarData}
            onSelectDate={onSelectDate}
            selectedDate={selectedDate}
          />

          {/* 月度统计卡片 */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/50 text-center">
              <div className="w-10 h-10 rounded-xl bg-cyan-100 flex items-center justify-center mx-auto mb-2">
                <BookOpen className="w-5 h-5 text-cyan-600" />
              </div>
              <div className="text-2xl font-bold text-slate-700">{stats.totalDays}</div>
              <div className="text-xs text-slate-500">记录天数</div>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/50 text-center">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center mx-auto mb-2">
                <Heart className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-indigo-600">{stats.worthRememberingDays}</div>
              <div className="text-xs text-slate-500">值得记住</div>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/50 text-center">
              <div className="w-10 h-10 rounded-xl bg-pink-100 flex items-center justify-center mx-auto mb-2">
                <TrendingUp className="w-5 h-5 text-pink-600" />
              </div>
              <div className="text-2xl font-bold text-pink-600">{stats.worthRate}%</div>
              <div className="text-xs text-slate-500">没白活率</div>
            </div>
          </div>

          {/* 关键词标签云 */}
          {stats.keywords.length > 0 && (
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/50">
              <h3 className="text-sm font-medium text-slate-600 mb-3">本月关键词</h3>
              <div className="flex flex-wrap gap-2">
                {stats.keywords.slice(0, 12).map((kw, i) => (
                  <span
                    key={kw.word}
                    className={cn(
                      "px-3 py-1 rounded-full text-sm transition-all cursor-default",
                      "hover:scale-105",
                      i === 0 && "bg-gradient-to-r from-indigo-400 to-purple-400 text-white",
                      i === 1 && "bg-gradient-to-r from-cyan-400 to-teal-400 text-white",
                      i === 2 && "bg-gradient-to-r from-pink-400 to-rose-400 text-white",
                      i > 2 && "bg-slate-100 text-slate-600"
                    )}
                    style={{ fontSize: `${Math.max(12, 16 - i)}px` }}
                  >
                    {kw.word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* 年度统计 */}
          <div className="text-center mb-6">
            <h2 className="text-xl font-semibold text-slate-700">{currentYear}年度报告</h2>
          </div>

          {/* 年度核心数据 */}
          <div className="bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-2xl p-6 text-white shadow-xl">
            <div className="text-center">
              <div className="text-lg opacity-90 mb-1">没白活率</div>
              <div className="text-5xl font-bold mb-4">{stats.worthRate}%</div>
              <div className="flex justify-center gap-6 text-sm opacity-80">
                <span>记录 {stats.totalDays} 天</span>
                <span>值得记住 {stats.worthRememberingDays} 天</span>
              </div>
            </div>
            
            {/* 进度条 */}
            <div className="mt-6 bg-white/20 rounded-full h-3 overflow-hidden">
              <div 
                className="h-full bg-white rounded-full transition-all duration-1000"
                style={{ width: `${stats.worthRate}%` }}
              />
            </div>
          </div>

          {/* 年度关键词 */}
          {stats.keywords.length > 0 && (
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/50">
              <h3 className="text-sm font-medium text-slate-600 mb-3">年度关键词</h3>
              <div className="flex flex-wrap gap-2 justify-center">
                {stats.keywords.slice(0, 15).map((kw, i) => (
                  <span
                    key={kw.word}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-sm transition-all",
                      i < 3 && "bg-gradient-to-r text-white",
                      i === 0 && "from-indigo-400 to-purple-400",
                      i === 1 && "from-cyan-400 to-teal-400",
                      i === 2 && "from-pink-400 to-rose-400",
                      i >= 3 && "bg-slate-100 text-slate-600"
                    )}
                    style={{ 
                      fontSize: `${Math.max(12, 18 - i)}px`,
                      fontWeight: i < 3 ? '600' : '400'
                    }}
                  >
                    {kw.word}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 年度成就 */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/50">
              <div className="text-2xl mb-2">🌟</div>
              <div className="text-sm font-medium text-slate-700">
                {stats.worthRememberingDays >= 30 ? '月度之星' : '积累中...'}
              </div>
              <div className="text-xs text-slate-500">
                {stats.worthRememberingDays >= 30 
                  ? '本月值得记住超过30天' 
                  : `还需要${30 - stats.worthRememberingDays}天`}
              </div>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-white/50">
              <div className="text-2xl mb-2">📝</div>
              <div className="text-sm font-medium text-slate-700">
                {stats.totalDays >= 100 ? '百日记达人' : '坚持记录中'}
              </div>
              <div className="text-xs text-slate-500">
                {stats.totalDays >= 100 
                  ? '已记录超过100天' 
                  : `已记录${stats.totalDays}天`}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
