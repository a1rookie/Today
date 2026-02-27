'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useUserStore } from '@/store/user-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { Toaster } from '@/components/ui/toaster'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { BirthdatePicker } from '@/components/BirthdatePicker'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Loader2, User, Calendar as CalendarIcon, ArrowLeft, Camera } from 'lucide-react'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'

export default function SettingsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { user, _hasHydrated } = useUserStore()
  
  const [nickname, setNickname] = useState('')
  const [birthdate, setBirthdate] = useState<Date>()
  const [avatar, setAvatar] = useState('')
  const [saveLoading, setSaveLoading] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  // 压缩图片为 base64（最大 200×200，quality 0.8）
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const MAX = 200
          const ratio = Math.min(MAX / img.width, MAX / img.height, 1)
          const w = Math.round(img.width * ratio)
          const h = Math.round(img.height * ratio)
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')!
          ctx.drawImage(img, 0, 0, w, h)
          resolve(canvas.toDataURL('image/jpeg', 0.8))
        }
        img.onerror = reject
        img.src = e.target?.result as string
      }
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast({ title: '请选择图片文件', variant: 'destructive' })
      return
    }
    try {
      const base64 = await compressImage(file)
      setAvatar(base64)
    } catch {
      toast({ title: '图片处理失败，请重试', variant: 'destructive' })
    }
  }
  
  // 检查登录状态：等 Zustand persist 水化完成后再判断
  useEffect(() => {
    if (!_hasHydrated) return
    if (!user) {
      router.push('/login')
    }
  }, [_hasHydrated, user, router])
  
  // 加载用户信息
  useEffect(() => {
    if (user) {
      setNickname(user.nickname || '')
      if (user.birthdate) {
        setBirthdate(new Date(user.birthdate))
      }
      setAvatar(user.avatar || '')
    }
  }, [user])
  
  // 保存设置
  const handleSave = async () => {
    if (!nickname.trim()) {
      toast({ title: '请输入昵称', variant: 'destructive' })
      return
    }
    
    setSaveLoading(true)
    try {
      const { apiClient } = await import('@/lib/api-client')
      await apiClient.updateUser({
        nickname: nickname.trim(),
        birthdate: birthdate ? format(birthdate, 'yyyy-MM-dd') : undefined,
        avatar: avatar || undefined,
      })
      
      // 重新获取用户信息
      const { fetchCurrentUser } = useUserStore.getState()
      await fetchCurrentUser()
      
      toast({ title: '✅ 保存成功' })
      
      // 延迟返回首页
      setTimeout(() => {
        router.push('/')
      }, 1000)
    } catch (error: any) {
      // 如果是401错误，跳转到登录页
      if (error?.status === 401 || error?.silent) {
        router.push('/login')
        return
      }
      toast({
        title: '❌ 保存失败',
        description: error.message || '请稍后重试',
        variant: 'destructive'
      })
    } finally {
      setSaveLoading(false)
    }
  }
  
  // 等待水化完成或用户数据加载
  if (!_hasHydrated || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-cyan-50 to-teal-50">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-cyan-50 to-teal-50 p-4">
      <div className="max-w-2xl mx-auto py-8">
        {/* 返回按钮 */}
        <Button
          variant="ghost"
          onClick={() => router.push('/')}
          className="mb-6 text-gray-600 hover:text-gray-800"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回首页
        </Button>
        
        {/* 设置卡片 */}
        <Card className="glass-card shadow-xl border-gray-200/50">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-gray-800">个人设置</CardTitle>
            <CardDescription>完善你的个人信息</CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* 头像 */}
            <div className="flex flex-col items-center gap-4 py-6">
              {/* 隐藏的文件输入 */}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
              />
              <div className="relative group cursor-pointer" onClick={() => avatarInputRef.current?.click()}>
                <Avatar className="w-24 h-24 border-4 border-white shadow-lg">
                  <AvatarImage src={avatar} alt={nickname} />
                  <AvatarFallback className="bg-gradient-to-br from-cyan-400 to-sky-500 text-white text-2xl">
                    {nickname?.slice(0, 2) || '头像'}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="w-8 h-8 text-white" />
                </div>
              </div>
              <p className="text-sm text-gray-500">点击更换头像</p>
            </div>
            
            {/* 昵称 */}
            <div className="space-y-2">
              <Label htmlFor="nickname" className="text-gray-700 font-medium">
                <User className="inline w-4 h-4 mr-2" />
                昵称
              </Label>
              <Input
                id="nickname"
                type="text"
                placeholder="请输入昵称"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="h-12 bg-white/50 border-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-xl transition-all"
              />
            </div>
            
            {/* 出生日期 */}
            <div className="space-y-2">
              <Label className="text-gray-700 font-medium">
                <CalendarIcon className="inline w-4 h-4 mr-2" />
                出生日期
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full h-12 justify-start text-left font-normal bg-white/50 border-gray-200 hover:bg-white/80 hover:border-cyan-400 rounded-xl transition-all",
                      !birthdate && "text-gray-400"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {birthdate ? (
                      format(birthdate, 'yyyy年MM月dd日', { locale: zhCN })
                    ) : (
                      <span>选择出生日期</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <BirthdatePicker
                    value={birthdate}
                    onChange={setBirthdate}
                    minDate={new Date('1900-01-01')}
                    maxDate={new Date()}
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            {/* 手机号（只读） */}
            <div className="space-y-2">
              <Label className="text-gray-700 font-medium">手机号</Label>
              <Input
                type="tel"
                value={user.phone}
                disabled
                className="h-12 bg-gray-100 border-gray-200 rounded-xl text-gray-500"
              />
              <p className="text-xs text-gray-500">手机号不可修改</p>
            </div>
            
            {/* 保存按钮 */}
            <div className="flex gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/')}
                className="flex-1 h-12 border-gray-200 hover:bg-white/80 rounded-xl"
              >
                取消
              </Button>
              <Button
                onClick={handleSave}
                disabled={saveLoading}
                className="flex-1 h-12 bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-sky-500 hover:to-cyan-400 text-white rounded-xl font-medium shadow-lg shadow-cyan-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/40"
              >
                {saveLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    保存中...
                  </>
                ) : (
                  '保存设置'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Toaster />
    </div>
  )
}
