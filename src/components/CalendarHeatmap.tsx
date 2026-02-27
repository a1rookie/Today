'use client'

import { cn } from '@/lib/utils'

interface CalendarHeatmapProps {
  year: number
  month: number
  data: Record<string, { hasRecord: boolean; isWorth: boolean | null }>
  onSelectDate?: (date: string) => void
  selectedDate?: string
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export function CalendarHeatmap({
  year,
  month,
  data,
  onSelectDate,
  selectedDate
}: CalendarHeatmapProps) {
  const firstDay = new Date(year, month - 1, 1).getDay()
  const daysInMonth = new Date(year, month, 0).getDate()
  const today = new Date().toISOString().split('T')[0]
  
  // 生成日历格子
  const cells = []
  
  // 添加空白格子
  for (let i = 0; i < firstDay; i++) {
    cells.push(<div key={`empty-${i}`} className="w-8 h-8" />)
  }
  
  // 添加日期格子
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const dayData = data[dateStr]
    const isToday = dateStr === today
    const isSelected = dateStr === selectedDate
    
    cells.push(
      <button
        key={day}
        onClick={() => onSelectDate?.(dateStr)}
        className={cn(
          "w-8 h-8 rounded-lg text-xs font-medium transition-all duration-200",
          "flex items-center justify-center relative",
          "hover:scale-110 hover:shadow-md",
          // 有记录的颜色
          dayData?.hasRecord && dayData.isWorth === true && "bg-gradient-to-br from-indigo-400 to-purple-400 text-white",
          dayData?.hasRecord && dayData.isWorth === false && "bg-slate-200 text-slate-600",
          dayData?.hasRecord && dayData.isWorth === null && "bg-cyan-100 text-cyan-700",
          // 无记录
          !dayData?.hasRecord && "bg-slate-50 text-slate-400 hover:bg-slate-100",
          // 今天
          isToday && "ring-2 ring-indigo-400 ring-offset-1",
          // 选中
          isSelected && "ring-2 ring-offset-1 ring-purple-500 scale-110"
        )}
      >
        {day}
        {dayData?.hasRecord && (
          <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-current opacity-60" />
        )}
      </button>
    )
  }
  
  return (
    <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-4 border border-white/50 shadow-lg shadow-indigo-100/20">
      {/* 月份标题 */}
      <div className="text-center mb-4">
        <span className="text-lg font-semibold text-slate-700">{month}月</span>
      </div>
      
      {/* 星期标题 */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {WEEKDAYS.map((day, i) => (
          <div
            key={day}
            className={cn(
              "w-8 h-6 text-xs text-center",
              i === 0 || i === 6 ? "text-pink-400" : "text-slate-400"
            )}
          >
            {day}
          </div>
        ))}
      </div>
      
      {/* 日历格子 */}
      <div className="grid grid-cols-7 gap-1">
        {cells}
      </div>
      
      {/* 图例 */}
      <div className="flex items-center justify-center gap-4 mt-4 pt-3 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-gradient-to-br from-indigo-400 to-purple-400" />
          <span className="text-xs text-slate-500">值得记住</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-cyan-100" />
          <span className="text-xs text-slate-500">已记录</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-slate-200" />
          <span className="text-xs text-slate-500">平淡</span>
        </div>
      </div>
    </div>
  )
}
