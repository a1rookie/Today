'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { getTodayString, calculateLifeDays, formatDateDisplay } from '@/hooks/useRecords'
import { QuestionCard, MarkDayButton } from '@/components/QuestionCard'
import { StatView } from '@/components/StatView'
import { ShareCard } from '@/components/ShareCard'
import { UserButton } from '@/components/UserButton'
import { Toaster } from '@/components/ui/toaster'
import { useSyncEffect } from '@/hooks/useSyncEffect'
import { useUserStore } from '@/store/user-store'
import { useRecordsStore } from '@/store/records-store'
import { apiClient, type DailyRecord } from '@/lib/api-client'
import { 
  Sparkles, 
  BarChart3, 
  Home as HomeIcon, 
  ChevronRight, 
  Loader2,
  Share2,
  Calendar,
  RefreshCw
} from 'lucide-react'

type Screen = 'question' | 'ai' | 'stats'

export default function Home() {
  const router = useRouter()
  const { user, isLoading, _hasHydrated } = useUserStore()
  
  // 所有 useState 必须在任何条件返回之前调用
  const [currentScreen, setCurrentScreen] = useState<Screen>('question')
  const [today, setToday] = useState(getTodayString())
  const [isGeneratingAI, setIsGeneratingAI] = useState(false)
  const [showShareCard, setShowShareCard] = useState(false)
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1)
  const [selectedDate, setSelectedDate] = useState<string | undefined>()
  const [record, setRecord] = useState<DailyRecord | null>(null)
  
  // 检查登录状态：必须等 Zustand persist 水化完成才能判断
  useEffect(() => {
    if (!_hasHydrated) return   // 还未从 localStorage 恢复，先等等
    if (!user) {
      router.push('/login')
    }
  }, [_hasHydrated, user, router])
  
  // 监听401事件，自动退出登录
  useEffect(() => {
    const handleUnauthorized = () => {
      const { logout } = useUserStore.getState()
      logout()
      router.push('/login')
    }
    
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [router])
  
  // 启用自动同步
  useSyncEffect()
  
  // Hooks必须在条件返回之前调用
  const { 
    records,
    getOrDefaultRecord,
    updateRecord, 
    getStats, 
    getCalendarData, 
    getMonthRecords 
  } = useRecordsStore()
  
  // 加载今日记录（records 变化时（如 loadAllRecords 完成后）同步刷新）
  useEffect(() => {
    const r = getOrDefaultRecord(today)
    setRecord(r)
  }, [today, records, getOrDefaultRecord])
  
  // 更新记录字段（同时更新本地状态和触发防抖落库）
  const updateField = useCallback((field: keyof DailyRecord, value: string | boolean | null) => {
    setRecord(prev => prev ? { ...prev, [field]: value } : prev)
    updateRecord(today, { [field]: value } as Partial<DailyRecord>)
  }, [today, updateRecord])
  
  // 生成AI寄语
  const generateAIMessage = async () => {
    if (!record) return
    setIsGeneratingAI(true)
    
    try {
      // 调用后端AI接口
      const data = await apiClient.generateAIMessage({
        worth_living: record.worth_living || null,
        observation: record.observation || null,
        regret: record.regret || null,
        is_worth_remembering: record.is_worth_remembering
      })
      
      updateField('ai_message', data.message)
    } catch (error: any) {
      console.error('Failed to generate AI message:', error)
      // 如果是401错误，不显示默认消息，让系统自动处理
      if (error?.status === 401 || error?.silent) {
        return
      }
      updateField('ai_message', '每一天都是独一无二的存在，值得被记住。')
    }
    
    setIsGeneratingAI(false)
  }
  
  // 切换屏幕
  const goToAIScreen = () => {
    generateAIMessage()
    setCurrentScreen('ai')
  }
  
  // 月度变化
  const handleMonthChange = (year: number, month: number) => {
    setCurrentYear(year)
    setCurrentMonth(month)
  }
  
  // 选择日期
  const handleSelectDate = (date: string) => {
    setSelectedDate(date)
    setToday(date)
    setRecord(getOrDefaultRecord(date))
    setCurrentScreen('question')
  }
  
  // 获取统计数据
  const stats = getStats(currentYear, currentMonth)
  const calendarData = getCalendarData(currentYear, currentMonth)
  const monthRecords = getMonthRecords(currentYear, currentMonth)
  
  // 日期显示
  const dateInfo = formatDateDisplay(today)
  // 使用用户真实出生日期计算人生天数
  const lifeDays = calculateLifeDays(user?.birthdate || undefined)
  
  // 是否可以进入下一屏
  const canProceed = record && (record.worth_living || record.observation || record.regret)
  
  // 如果未登录，显示加载状态
  if (!_hasHydrated || !user || !record) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
      {/* 顶部导航栏 */}
      <div className="fixed top-0 left-0 right-0 z-30 bg-white/80 backdrop-blur-xl border-b border-white/50">
        <div className="max-w-lg mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            每日三问
          </h1>
          <UserButton />
        </div>
      </div>
      
      {/* 动态背景装饰 */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-indigo-200 to-purple-200 rounded-full opacity-30 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-cyan-200 to-teal-200 rounded-full opacity-30 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-pink-100 to-rose-100 rounded-full opacity-20 blur-3xl" />
      </div>
      
      {/* 内容区域 */}
      <div className="relative z-10 pt-20 pb-24">
        {currentScreen === 'question' && (
          <div className="px-4 py-6 max-w-lg mx-auto animate-in fade-in duration-500">
            {/* 头部日期 */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-full border border-white/50 mb-3">
                <Calendar className="w-4 h-4 text-indigo-500" />
                <span className="text-slate-500 text-sm">{dateInfo.weekday}</span>
              </div>
              <h1 className="text-4xl font-bold text-slate-800 mb-1">
                {dateInfo.month}{dateInfo.day}
              </h1>
              <p className="text-slate-400 text-sm">
                你人生的第 {lifeDays.toLocaleString()} 天
              </p>
            </div>
            
            {/* 问题卡片 */}
            <div className="space-y-4 mb-6">
              <QuestionCard
                icon="sparkles"
                title="今天哪件事没白活？"
                placeholder="写下一件让你觉得今天有意义的事..."
                value={record.worth_living || ''}
                onChange={(v) => updateField('worth_living', v)}
                gradient="bg-gradient-to-r from-indigo-400 to-purple-400"
                delay={0}
              />
              
              <QuestionCard
                icon="eye"
                title="今天观察到了什么？"
                placeholder="记录一个有趣的观察或发现..."
                value={record.observation || ''}
                onChange={(v) => updateField('observation', v)}
                gradient="bg-gradient-to-r from-cyan-400 to-teal-400"
                delay={100}
              />
              
              <QuestionCard
                icon="heart"
                title="今天有什么遗憾？"
                placeholder="写下一个小遗憾，也许明天会更好..."
                value={record.regret || ''}
                onChange={(v) => updateField('regret', v)}
                gradient="bg-gradient-to-r from-pink-400 to-rose-400"
                delay={200}
              />
            </div>
            
            {/* 标记这一天 */}
            <MarkDayButton
              isWorth={record.is_worth_remembering}
              onChange={(v) => updateField('is_worth_remembering', v)}
            />
            
            {/* 下一步按钮 */}
            {canProceed && (
              <button
                onClick={goToAIScreen}
                className={cn(
                  "w-full mt-6 py-4 rounded-2xl font-medium",
                  "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500",
                  "text-white shadow-lg shadow-indigo-200",
                  "flex items-center justify-center gap-2",
                  "hover:shadow-xl hover:scale-[1.02] transition-all duration-300"
                )}
              >
                <Sparkles className="w-5 h-5" />
                获取今日寄语
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        )}
        
        {currentScreen === 'ai' && (
          <div className="px-4 py-6 max-w-lg mx-auto animate-in fade-in duration-500">
            {/* 头部 */}
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-slate-800">今日寄语</h2>
            </div>
            
            {/* 判断选择 */}
            <div className="bg-white/70 backdrop-blur-xl rounded-2xl p-6 border border-white/50 shadow-lg mb-6">
              <div className="text-center mb-4">
                <div className="text-3xl font-bold text-slate-800 mb-2">
                  {dateInfo.month}{dateInfo.day}
                </div>
                <p className="text-slate-500 text-sm">这一天值得记住吗？</p>
              </div>
              
              <MarkDayButton
                isWorth={record.is_worth_remembering}
                onChange={(v) => updateField('is_worth_remembering', v)}
              />
            </div>
            
            {/* AI寄语卡片 */}
            <div className={cn(
              "relative overflow-hidden rounded-2xl p-6 mb-6",
              "bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500",
              "shadow-xl shadow-indigo-200"
            )}>
              {/* 背景装饰 */}
              <div className="absolute inset-0 overflow-hidden">
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
              </div>
              
              <div className="relative">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-white/80" />
                  <span className="text-white/80 text-sm font-medium">AI 寄语</span>
                  {/* 刷新按钮 */}
                  {!isGeneratingAI && (
                    <button
                      onClick={generateAIMessage}
                      className="ml-auto p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                      title="重新生成寄语"
                    >
                      <RefreshCw className="w-4 h-4 text-white" />
                    </button>
                  )}
                </div>
                
                {isGeneratingAI ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin text-white" />
                  </div>
                ) : (
                  <p className="text-white text-xl font-medium leading-relaxed">
                    "{record.ai_message || '每一天都是独一无二的礼物。'}"
                  </p>
                )}
              </div>
            </div>
            
            {/* 今日总结 */}
            <div className="bg-white/70 backdrop-blur-xl rounded-2xl p-4 border border-white/50 shadow-lg mb-6 space-y-3">
              {record.worth_living && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div>
                    <div className="text-xs text-indigo-500 font-medium">没白活</div>
                    <div className="text-slate-600 text-sm">{record.worth_living}</div>
                  </div>
                </div>
              )}
              {record.observation && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-cyan-100 flex items-center justify-center shrink-0">
                    <span className="text-sm">👀</span>
                  </div>
                  <div>
                    <div className="text-xs text-cyan-500 font-medium">观察到</div>
                    <div className="text-slate-600 text-sm">{record.observation}</div>
                  </div>
                </div>
              )}
              {record.regret && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-pink-100 flex items-center justify-center shrink-0">
                    <span className="text-sm">💭</span>
                  </div>
                  <div>
                    <div className="text-xs text-pink-500 font-medium">遗憾</div>
                    <div className="text-slate-600 text-sm">{record.regret}</div>
                  </div>
                </div>
              )}
            </div>
            
            {/* 分享按钮 */}
            <button
              onClick={() => setShowShareCard(true)}
              className={cn(
                "w-full py-4 rounded-2xl font-medium",
                "bg-white border border-slate-200",
                "text-slate-700",
                "flex items-center justify-center gap-2",
                "hover:bg-slate-50 transition-all duration-300"
              )}
            >
              <Share2 className="w-5 h-5" />
              生成分享卡片
            </button>
          </div>
        )}
        
        {currentScreen === 'stats' && (
          <div className="px-4 py-6 max-w-lg mx-auto animate-in fade-in duration-500">
            <StatView
              calendarData={calendarData}
              stats={stats}
              monthRecords={monthRecords}
              currentYear={currentYear}
              currentMonth={currentMonth}
              onMonthChange={handleMonthChange}
              onSelectDate={handleSelectDate}
              selectedDate={selectedDate}
            />
          </div>
        )}
      </div>
      
      {/* 底部导航 */}
      <div className="fixed bottom-0 left-0 right-0 z-20">
        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent h-8" />
        <div className="relative bg-white/80 backdrop-blur-xl border-t border-white/50 px-6 py-3 safe-area-bottom">
          <div className="flex justify-around max-w-lg mx-auto">
            <button
              onClick={() => setCurrentScreen('question')}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all",
                currentScreen === 'question'
                  ? "text-indigo-600 bg-indigo-50"
                  : "text-slate-400 hover:text-slate-600"
              )}
            >
              <HomeIcon className="w-5 h-5" />
              <span className="text-xs">今日</span>
            </button>
            
            <button
              onClick={() => setCurrentScreen('ai')}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all",
                currentScreen === 'ai'
                  ? "text-indigo-600 bg-indigo-50"
                  : "text-slate-400 hover:text-slate-600"
              )}
            >
              <Sparkles className="w-5 h-5" />
              <span className="text-xs">寄语</span>
            </button>
            
            <button
              onClick={() => setCurrentScreen('stats')}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all",
                currentScreen === 'stats'
                  ? "text-indigo-600 bg-indigo-50"
                  : "text-slate-400 hover:text-slate-600"
              )}
            >
              <BarChart3 className="w-5 h-5" />
              <span className="text-xs">统计</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* 分享卡片弹窗 */}
      <ShareCard
        record={record}
        isOpen={showShareCard}
        onClose={() => setShowShareCard(false)}
      />
      
      {/* Toast 通知 */}
      <Toaster />
    </div>
  )
}
