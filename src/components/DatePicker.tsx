'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Button } from '@/components/ui/button'

interface DatePickerProps {
  currentYear: number
  currentMonth: number
  onMonthChange: (year: number, month: number) => void
}

export function DatePicker({ currentYear, currentMonth, onMonthChange }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)

  const currentYearValue = new Date().getFullYear()
  const years = Array.from({ length: currentYearValue - 1970 + 1 }, (_, i) => 1970 + i).reverse()
  const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      onMonthChange(currentYear - 1, 12)
    } else {
      onMonthChange(currentYear, currentMonth - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      onMonthChange(currentYear + 1, 1)
    } else {
      onMonthChange(currentYear, currentMonth + 1)
    }
  }

  const handleConfirm = () => {
    onMonthChange(selectedYear, selectedMonth)
    setIsOpen(false)
  }

  return (
    <div className="flex items-center justify-center gap-3">
      <button
        onClick={handlePrevMonth}
        className="w-10 h-10 rounded-xl bg-white/70 backdrop-blur-sm border border-white/50 flex items-center justify-center text-slate-600 hover:bg-white hover:scale-105 transition-all shadow-sm"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button className="min-w-[160px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold flex items-center justify-center gap-2 hover:shadow-lg hover:scale-105 transition-all shadow-md">
            <Calendar className="w-4 h-4" />
            {currentYear}年{currentMonth}月
          </button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-80 p-0 bg-white/95 backdrop-blur-xl border-white/50 shadow-2xl" 
          align="center"
        >
          <div className="p-4">
            <div className="text-sm font-medium text-slate-600 mb-3">选择年月</div>
            
            {/* 年份选择 */}
            <div className="mb-4">
              <div className="text-xs text-slate-500 mb-2">年份</div>
              <div className="max-h-32 overflow-y-auto bg-slate-50 rounded-lg p-2 space-y-1">
                {years.map((year) => (
                  <button
                    key={year}
                    onClick={() => setSelectedYear(year)}
                    className={cn(
                      "w-full px-3 py-1.5 rounded-md text-sm transition-all",
                      selectedYear === year
                        ? "bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-medium"
                        : "text-slate-600 hover:bg-white"
                    )}
                  >
                    {year}
                  </button>
                ))}
              </div>
            </div>

            {/* 月份选择 */}
            <div className="mb-4">
              <div className="text-xs text-slate-500 mb-2">月份</div>
              <div className="grid grid-cols-4 gap-2">
                {months.map((month) => (
                  <button
                    key={month}
                    onClick={() => setSelectedMonth(month)}
                    className={cn(
                      "py-2 rounded-lg text-sm font-medium transition-all",
                      selectedMonth === month
                        ? "bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    {month}月
                  </button>
                ))}
              </div>
            </div>

            {/* 确认按钮 */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setIsOpen(false)}
                className="flex-1"
              >
                取消
              </Button>
              <Button
                onClick={handleConfirm}
                className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-500 hover:shadow-lg"
              >
                确定
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      <button
        onClick={handleNextMonth}
        className="w-10 h-10 rounded-xl bg-white/70 backdrop-blur-sm border border-white/50 flex items-center justify-center text-slate-600 hover:bg-white hover:scale-105 transition-all shadow-sm"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  )
}
