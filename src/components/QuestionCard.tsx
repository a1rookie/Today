'use client'

import { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { Sparkles, Eye, HeartCrack, Check } from 'lucide-react'

interface QuestionCardProps {
  icon: 'sparkles' | 'eye' | 'heart'
  title: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  gradient: string
  delay?: number
}

const icons = {
  sparkles: Sparkles,
  eye: Eye,
  heart: HeartCrack
}

export function QuestionCard({
  icon,
  title,
  placeholder,
  value,
  onChange,
  gradient,
  delay = 0
}: QuestionCardProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const Icon = icons[icon]

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [isEditing])

  const handleBlur = () => {
    setIsEditing(false)
    setIsAnimating(true)
    setTimeout(() => setIsAnimating(false), 300)
  }

  return (
    <div
      className={cn(
        "relative group cursor-pointer transition-all duration-500",
        "transform hover:scale-[1.02] hover:-translate-y-1",
        isAnimating && "animate-pulse"
      )}
      style={{ animationDelay: `${delay}ms` }}
      onClick={() => !isEditing && setIsEditing(true)}
    >
      {/* 光晕效果 */}
      <div 
        className={cn(
          "absolute -inset-1 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl",
          gradient
        )}
      />
      
      {/* 卡片主体 */}
      <div 
        className={cn(
          "relative backdrop-blur-xl bg-white/70 rounded-2xl p-5 border border-white/50",
          "shadow-[0_8px_32px_rgba(99,102,241,0.1)]",
          "transition-all duration-300",
          isEditing && "bg-white/90 shadow-[0_8px_32px_rgba(99,102,241,0.2)]"
        )}
      >
        {/* 顶部图标和标题 */}
        <div className="flex items-center gap-3 mb-3">
          <div className={cn(
            "w-10 h-10 rounded-xl flex items-center justify-center",
            "bg-gradient-to-br from-white to-gray-50 shadow-sm",
            "transition-transform duration-300 group-hover:scale-110"
          )}>
            <Icon className={cn(
              "w-5 h-5",
              icon === 'sparkles' && "text-indigo-500",
              icon === 'eye' && "text-cyan-500",
              icon === 'heart' && "text-pink-400"
            )} />
          </div>
          <h3 className="text-base font-medium text-slate-700">{title}</h3>
          {value && !isEditing && (
            <div className="ml-auto">
              <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
                <Check className="w-4 h-4 text-green-500" />
              </div>
            </div>
          )}
        </div>

        {/* 内容区域 */}
        {isEditing ? (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={handleBlur}
            placeholder={placeholder}
            className={cn(
              "w-full min-h-[80px] bg-white/50 rounded-xl p-3 text-sm",
              "text-slate-600 placeholder:text-slate-400",
              "border border-slate-200/50 focus:border-indigo-300",
              "focus:outline-none focus:ring-2 focus:ring-indigo-200/50",
              "resize-none transition-all duration-200"
            )}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div className={cn(
            "min-h-[60px] rounded-xl p-3 text-sm",
            value ? "text-slate-600" : "text-slate-400 italic",
            "bg-slate-50/50 border border-transparent",
            "transition-colors duration-200"
          )}>
            {value || placeholder}
          </div>
        )}
      </div>
    </div>
  )
}

// 底部标记按钮组件
interface MarkDayButtonProps {
  isWorth: boolean | null
  onChange: (isWorth: boolean) => void
}

export function MarkDayButton({ isWorth, onChange }: MarkDayButtonProps) {
  return (
    <div className="flex flex-col items-center gap-3 pt-6">
      <p className="text-sm text-slate-500">这一天...</p>
      <div className="flex gap-3">
        <button
          onClick={() => onChange(true)}
          className={cn(
            "px-6 py-3 rounded-xl font-medium text-sm transition-all duration-300",
            "flex items-center gap-2",
            isWorth === true
              ? "bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-200"
              : "bg-white/70 text-slate-600 border border-slate-200 hover:bg-white hover:shadow-md"
          )}
        >
          <Sparkles className="w-4 h-4" />
          值得记住
        </button>
        <button
          onClick={() => onChange(false)}
          className={cn(
            "px-6 py-3 rounded-xl font-medium text-sm transition-all duration-300",
            isWorth === false
              ? "bg-gradient-to-r from-slate-400 to-slate-500 text-white shadow-lg"
              : "bg-white/70 text-slate-600 border border-slate-200 hover:bg-white hover:shadow-md"
          )}
        >
          平淡的一天
        </button>
      </div>
    </div>
  )
}
