'use client'

import { useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Download, Share2, X, Sparkles } from 'lucide-react'
import type { DailyRecord } from '@/lib/api-client'
import { formatDateDisplay } from '@/hooks/useRecords'

interface ShareCardProps {
  record: DailyRecord
  isOpen: boolean
  onClose: () => void
}

export function ShareCard({ record, isOpen, onClose }: ShareCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  
  const dateInfo = formatDateDisplay(record.date)
  
  const handleDownload = async () => {
    if (!cardRef.current) return
    
    setIsGenerating(true)
    
    try {
      // 使用 Canvas 生成图片
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      
      canvas.width = 400
      canvas.height = 600
      
      // 绘制渐变背景
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
      gradient.addColorStop(0, '#6366F1')
      gradient.addColorStop(0.5, '#8B5CF6')
      gradient.addColorStop(1, '#EC4899')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      
      // 绘制白色圆角矩形
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
      roundRect(ctx, 20, 20, canvas.width - 40, canvas.height - 40, 20)
      ctx.fill()
      
      // 绘制日期
      ctx.fillStyle = '#0F172A'
      ctx.font = 'bold 28px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`${dateInfo.month}${dateInfo.day}`, canvas.width / 2, 80)
      
      ctx.font = '16px sans-serif'
      ctx.fillStyle = '#64748B'
      ctx.fillText(dateInfo.weekday, canvas.width / 2, 105)
      
      // 绘制内容
      ctx.textAlign = 'left'
      ctx.font = '14px sans-serif'
      
      let y = 160
      
      if (record.worth_living) {
        ctx.fillStyle = '#6366F1'
        ctx.fillText('✨ 今天没白活', 50, y)
        ctx.fillStyle = '#0F172A'
        y += 25
        wrapText(ctx, record.worth_living, 50, y, canvas.width - 100, 20)
        y += 60
      }
      
      if (record.observation) {
        ctx.fillStyle = '#22D3EE'
        ctx.fillText('👀 今天观察到', 50, y)
        ctx.fillStyle = '#0F172A'
        y += 25
        wrapText(ctx, record.observation, 50, y, canvas.width - 100, 20)
        y += 60
      }
      
      if (record.regret) {
        ctx.fillStyle = '#F472B6'
        ctx.fillText('💭 今天的遗憾', 50, y)
        ctx.fillStyle = '#0F172A'
        y += 25
        wrapText(ctx, record.regret, 50, y, canvas.width - 100, 20)
        y += 60
      }
      
      // AI寄语
      if (record.ai_message) {
        y = canvas.height - 120
        ctx.fillStyle = 'rgba(99, 102, 241, 0.1)'
        roundRect(ctx, 40, y - 10, canvas.width - 80, 60, 10)
        ctx.fill()
        
        ctx.fillStyle = '#6366F1'
        ctx.font = 'italic 14px sans-serif'
        ctx.textAlign = 'center'
        wrapText(ctx, `"${record.ai_message}"`, canvas.width / 2, y + 15, canvas.width - 100, 18)
      }
      
      // 底部logo
      ctx.fillStyle = '#94A3B8'
      ctx.font = '12px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('今天没白活', canvas.width / 2, canvas.height - 30)
      
      // 下载图片
      const link = document.createElement('a')
      link.download = `今天没白活-${record.date}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      
    } catch (error) {
      console.error('Failed to generate image:', error)
    }
    
    setIsGenerating(false)
  }
  
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-md">
        {/* 关闭按钮 */}
        <button
          onClick={onClose}
          className="absolute -top-12 right-0 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        
        {/* 卡片预览 */}
        <div
          ref={cardRef}
          className="bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-3xl p-5 shadow-2xl"
        >
          <div className="bg-white/95 backdrop-blur rounded-2xl p-6">
            {/* 日期头部 */}
            <div className="text-center mb-6">
              <div className="text-3xl font-bold text-slate-800">
                {dateInfo.month}{dateInfo.day}
              </div>
              <div className="text-slate-500">{dateInfo.weekday}</div>
            </div>
            
            {/* 内容 */}
            <div className="space-y-4">
              {record.worth_living && (
                <div className="bg-indigo-50 rounded-xl p-4">
                  <div className="text-indigo-600 text-sm font-medium mb-1">✨ 今天没白活</div>
                  <div className="text-slate-700">{record.worth_living}</div>
                </div>
              )}
              
              {record.observation && (
                <div className="bg-cyan-50 rounded-xl p-4">
                  <div className="text-cyan-600 text-sm font-medium mb-1">👀 今天观察到</div>
                  <div className="text-slate-700">{record.observation}</div>
                </div>
              )}
              
              {record.regret && (
                <div className="bg-pink-50 rounded-xl p-4">
                  <div className="text-pink-600 text-sm font-medium mb-1">💭 今天的遗憾</div>
                  <div className="text-slate-700">{record.regret}</div>
                </div>
              )}
            </div>
            
            {/* AI寄语 */}
            {record.ai_message && (
              <div className="mt-6 text-center">
                <div className="inline-flex items-center gap-1 bg-gradient-to-r from-indigo-100 to-purple-100 px-4 py-2 rounded-full">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  <span className="text-sm text-indigo-600 italic">"{record.ai_message}"</span>
                </div>
              </div>
            )}
            
            {/* 底部 */}
            <div className="mt-6 pt-4 border-t border-slate-100 text-center">
              <span className="text-slate-400 text-sm">今天没白活</span>
            </div>
          </div>
        </div>
        
        {/* 操作按钮 */}
        <div className="flex gap-3 mt-4">
          <button
            onClick={handleDownload}
            disabled={isGenerating}
            className={cn(
              "flex-1 py-3 rounded-xl font-medium text-sm transition-all",
              "bg-white text-slate-700 hover:bg-slate-50",
              "flex items-center justify-center gap-2",
              "disabled:opacity-50"
            )}
          >
            <Download className="w-4 h-4" />
            {isGenerating ? '生成中...' : '保存图片'}
          </button>
          <button
            onClick={onClose}
            className={cn(
              "flex-1 py-3 rounded-xl font-medium text-sm transition-all",
              "bg-gradient-to-r from-indigo-500 to-purple-500 text-white",
              "flex items-center justify-center gap-2"
            )}
          >
            <Share2 className="w-4 h-4" />
            完成
          </button>
        </div>
      </div>
    </div>
  )
}

// 辅助函数：绘制圆角矩形
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

// 辅助函数：自动换行文本
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const chars = text.split('')
  let line = ''
  let currentY = y
  
  for (let i = 0; i < chars.length; i++) {
    const testLine = line + chars[i]
    const metrics = ctx.measureText(testLine)
    
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(line, x, currentY)
      line = chars[i]
      currentY += lineHeight
    } else {
      line = testLine
    }
  }
  ctx.fillText(line, x, currentY)
}
