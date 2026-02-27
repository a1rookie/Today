'use client'

import { useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react'

interface BirthdatePickerProps {
  value?: Date
  onChange: (date: Date) => void
  minDate?: Date
  maxDate?: Date
}

export function BirthdatePicker({
  value,
  onChange,
  minDate = new Date('1900-01-01'),
  maxDate = new Date(),
}: BirthdatePickerProps) {
  const [selectedYear, setSelectedYear] = useState(value?.getFullYear() || 1990)
  const [selectedMonth, setSelectedMonth] = useState(value ? value.getMonth() + 1 : 1)
  const [selectedDay, setSelectedDay] = useState(value?.getDate() || 1)
  const [viewMode, setViewMode] = useState<'year' | 'month' | 'day'>('year')

  const minYear = minDate.getFullYear()
  const maxYear = maxDate.getFullYear()

  // 生成年份列表（倒序，最近的年份在前）
  const years = useMemo(() => {
    const yearList = []
    for (let year = maxYear; year >= minYear; year--) {
      yearList.push(year)
    }
    return yearList
  }, [minYear, maxYear])

  // 月份列表
  const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

  // 获取指定年月的天数
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month, 0).getDate()
  }

  // 生成日期列表
  const days = useMemo(() => {
    const daysInMonth = getDaysInMonth(selectedYear, selectedMonth)
    const dayList = []
    for (let day = 1; day <= daysInMonth; day++) {
      dayList.push(day)
    }
    return dayList
  }, [selectedYear, selectedMonth])

  const handleYearSelect = (year: number) => {
    setSelectedYear(year)
    setViewMode('month')
  }

  const handleMonthSelect = (month: number) => {
    setSelectedMonth(month)
    // 如果当前选中的日期超出了该月的天数，调整为该月最后一天
    const daysInMonth = getDaysInMonth(selectedYear, month)
    if (selectedDay > daysInMonth) {
      setSelectedDay(daysInMonth)
    }
    setViewMode('day')
  }

  const handleDaySelect = (day: number) => {
    setSelectedDay(day)
    const newDate = new Date(selectedYear, selectedMonth - 1, day)
    onChange(newDate)
  }

  return (
    <div className="w-full max-w-sm bg-white rounded-xl border border-slate-200 shadow-lg">
      {/* 头部 */}
      <div className="flex items-center justify-between p-3 border-b border-slate-200 bg-gradient-to-r from-indigo-50 to-purple-50">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (viewMode === 'month') setViewMode('year')
            else if (viewMode === 'day') setViewMode('month')
          }}
          disabled={viewMode === 'year'}
          className="h-8"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <CalendarIcon className="w-4 h-4 text-indigo-500" />
          {viewMode === 'year' && '选择年份'}
          {viewMode === 'month' && `${selectedYear}年`}
          {viewMode === 'day' && `${selectedYear}年${selectedMonth}月`}
        </div>
        
        <div className="w-8" /> {/* 占位 */}
      </div>

      {/* 内容区 */}
      <div className="p-4">
        {/* 年份选择 */}
        {viewMode === 'year' && (
          <div className="max-h-80 overflow-y-auto">
            <div className="grid grid-cols-3 gap-2">
              {years.map((year) => (
                <button
                  key={year}
                  onClick={() => handleYearSelect(year)}
                  className={cn(
                    "py-3 px-2 rounded-lg text-sm font-medium transition-all",
                    year === selectedYear
                      ? "bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md"
                      : "bg-slate-50 text-slate-700 hover:bg-slate-100 hover:scale-105"
                  )}
                >
                  {year}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 月份选择 */}
        {viewMode === 'month' && (
          <div className="grid grid-cols-4 gap-2">
            {months.map((month) => (
              <button
                key={month}
                onClick={() => handleMonthSelect(month)}
                className={cn(
                  "py-3 rounded-lg text-sm font-medium transition-all",
                  month === selectedMonth
                    ? "bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100 hover:scale-105"
                )}
              >
                {month}月
              </button>
            ))}
          </div>
        )}

        {/* 日期选择 */}
        {viewMode === 'day' && (
          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => (
              <button
                key={day}
                onClick={() => handleDaySelect(day)}
                className={cn(
                  "py-2 rounded-lg text-sm font-medium transition-all",
                  day === selectedDay
                    ? "bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100 hover:scale-105"
                )}
              >
                {day}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 底部提示 */}
      {value && (
        <div className="px-4 pb-3 pt-2 border-t border-slate-200 bg-slate-50">
          <div className="text-xs text-slate-500 text-center">
            已选择: {value.getFullYear()}年{value.getMonth() + 1}月{value.getDate()}日
          </div>
        </div>
      )}
    </div>
  )
}
