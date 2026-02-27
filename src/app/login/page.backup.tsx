'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useUserStore } from '@/store/user-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { Toaster } from '@/components/ui/toaster'
import { Loader2, Sparkles, Phone, Lock, ShieldCheck, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

// 粒子接口
interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
}

export default function LoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { user, isLoading, login, register } = useUserStore()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mouseRef = useRef({ x: 0, y: 0 })
  
  // 如果已经登录，重定向到首页
  useEffect(() => {
    if (!isLoading && user) {
      router.push('/')
    }
  }, [user, isLoading, router])
  
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'reset'>('login')
  const particlesRef = useRef<Particle[]>([])
  
  // 登录表单
  const [loginPhone, setLoginPhone] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  
  // 注册表单（简化版 - 不需要昵称）
  const [registerPhone, setRegisterPhone] = useState('')
  const [registerPassword, setRegisterPassword] = useState('')
  const [registerCode, setRegisterCode] = useState('')
  const [registerLoading, setRegisterLoading] = useState(false)
  const [smsCountdown, setSmsCountdown] = useState(0)
  
  // 重置密码表单
  const [resetPhone, setResetPhone] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [resetPassword, setResetPassword] = useState('')
  const [resetLoading, setResetLoading] = useState(false)
  const [resetSmsCountdown, setResetSmsCountdown] = useState(0)
  
  // 粒子背景动画
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    // 设置画布大小
    const resizeCanvas = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    
    // 初始化粒子
    const particleCount = 80
    const particles: Particle[] = []
    
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: Math.random() * 2 + 1
      })
    }
    
    particlesRef.current = particles
    
    // 鼠标移动事件
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('mousemove', handleMouseMove)
    
    // 动画循环
    let animationFrameId: number
    
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      // 更新和绘制粒子
      particles.forEach((particle, i) => {
        // 移动粒子
        particle.x += particle.vx
        particle.y += particle.vy
        
        // 边界检测
        if (particle.x < 0 || particle.x > canvas.width) particle.vx *= -1
        if (particle.y < 0 || particle.y > canvas.height) particle.vy *= -1
        
        // 鼠标排斥效果
        const dx = mouseRef.current.x - particle.x
        const dy = mouseRef.current.y - particle.y
        const distance = Math.sqrt(dx * dx + dy * dy)
        const maxDistance = 150
        
        if (distance < maxDistance) {
          const force = (maxDistance - distance) / maxDistance
          particle.x -= (dx / distance) * force * 2
          particle.y -= (dy / distance) * force * 2
        }
        
        // 绘制粒子
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(56, 189, 248, 0.6)'
        ctx.fill()
        
        // 绘制连线
        particles.slice(i + 1).forEach(otherParticle => {
          const dx = particle.x - otherParticle.x
          const dy = particle.y - otherParticle.y
          const distance = Math.sqrt(dx * dx + dy * dy)
          
          if (distance < 120) {
            ctx.beginPath()
            ctx.moveTo(particle.x, particle.y)
            ctx.lineTo(otherParticle.x, otherParticle.y)
            ctx.strokeStyle = `rgba(56, 189, 248, ${0.2 * (1 - distance / 120)})`
            ctx.lineWidth = 1
            ctx.stroke()
          }
        })
        
        // 鼠标连线
        const mouseDx = mouseRef.current.x - particle.x
        const mouseDy = mouseRef.current.y - particle.y
        const mouseDistance = Math.sqrt(mouseDx * mouseDx + mouseDy * mouseDy)
        
        if (mouseDistance < 200) {
          ctx.beginPath()
          ctx.moveTo(particle.x, particle.y)
          ctx.lineTo(mouseRef.current.x, mouseRef.current.y)
          ctx.strokeStyle = `rgba(56, 189, 248, ${0.3 * (1 - mouseDistance / 200)})`
          ctx.lineWidth = 1
          ctx.stroke()
        }
      })
      
      animationFrameId = requestAnimationFrame(animate)
    }
    
    animate()
    
    return () => {
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])
  
  // 发送验证码
  const handleSendCode = async () => {
    if (!registerPhone) {
      toast({ title: '请输入手机号', variant: 'destructive' })
      return
    }
    
    if (!/^1[3-9]\d{9}$/.test(registerPhone)) {
      toast({ title: '手机号格式不正确', variant: 'destructive' })
      return
    }
    
    try {
      const { apiClient } = await import('@/lib/api-client')
      await apiClient.sendSms(registerPhone, 'register')
      
      toast({ title: '✅ 验证码已发送' })
      
      // 开始倒计时
      setSmsCountdown(60)
      const timer = setInterval(() => {
        setSmsCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (error: any) {
      toast({
        title: '❌ 发送失败',
        description: error.message || '请稍后重试',
        variant: 'destructive'
      })
    }
  }
  
  // 登录
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!loginPhone || !loginPassword) {
      toast({ title: '请填写完整', variant: 'destructive' })
      return
    }
    
    setLoginLoading(true)
    try {
      await login(loginPhone, loginPassword)
      toast({ title: '🎉 登录成功' })
      router.push('/')
    } catch (error: any) {
      toast({
        title: '❌ 登录失败',
        description: error.message || '请检查账号密码',
        variant: 'destructive'
      })
    } finally {
      setLoginLoading(false)
    }
  }
  
  // 注册
  // 注册（简化版 - 不需要昵称）
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!registerPhone || !registerPassword || !registerCode) {
      toast({ title: '请填写完整', variant: 'destructive' })
      return
    }
    
    if (!/^1[3-9]\d{9}$/.test(registerPhone)) {
      toast({ title: '手机号格式不正确', variant: 'destructive' })
      return
    }
    
    if (registerPassword.length < 6) {
      toast({ title: '密码至少6位', variant: 'destructive' })
      return
    }
    
    setRegisterLoading(true)
    try {
      // 使用手机号作为默认昵称
      const defaultNickname = `用户${registerPhone.slice(-4)}`
      await register(registerPhone, registerCode, registerPassword, defaultNickname)
      toast({ title: '🎉 注册成功' })
      router.push('/')
    } catch (error: any) {
      toast({
        title: '❌ 注册失败',
        description: error.message || '请检查信息',
        variant: 'destructive'
      })
    } finally {
      setRegisterLoading(false)
    }
  }
  
  // 发送重置密码验证码
  const handleSendResetCode = async () => {
    if (!resetPhone) {
      toast({ title: '请输入手机号', variant: 'destructive' })
      return
    }
    
    if (!/^1[3-9]\d{9}$/.test(resetPhone)) {
      toast({ title: '手机号格式不正确', variant: 'destructive' })
      return
    }
    
    try {
      const { apiClient } = await import('@/lib/api-client')
      await apiClient.sendSms(resetPhone, 'reset')
      
      toast({ title: '✅ 验证码已发送' })
      
      // 开始倒计时
      setResetSmsCountdown(60)
      const timer = setInterval(() => {
        setResetSmsCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (error: any) {
      toast({
        title: '❌ 发送失败',
        description: error.message || '请稍后重试',
        variant: 'destructive'
      })
    }
  }
  
  // 重置密码
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!resetPhone || !resetCode || !resetPassword) {
      toast({ title: '请填写完整', variant: 'destructive' })
      return
    }
    
    if (!/^1[3-9]\d{9}$/.test(resetPhone)) {
      toast({ title: '手机号格式不正确', variant: 'destructive' })
      return
    }
    
    if (resetPassword.length < 6) {
      toast({ title: '新密码至少6位', variant: 'destructive' })
      return
    }
    
    setResetLoading(true)
    try {
      const { apiClient } = await import('@/lib/api-client')
      await apiClient.resetPassword({
        phone: resetPhone,
        sms_code: resetCode,
        new_password: resetPassword
      })
      
      toast({ title: '🎉 密码重置成功，请登录' })
      
      // 清空表单并切换到登录
      setResetPhone('')
      setResetCode('')
      setResetPassword('')
      setActiveTab('login')
    } catch (error: any) {
      toast({
        title: '❌ 重置失败',
        description: error.message || '请检查信息',
        variant: 'destructive'
      })
    } finally {
      setResetLoading(false)
    }
  }
  
  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-sky-50 via-cyan-50 to-teal-50">
      {/* 粒子画布 */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none"
      />
      
      {/* 浮动光晕 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-400/30 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-sky-400/30 rounded-full blur-3xl animate-float-delayed" />
        <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-teal-400/20 rounded-full blur-3xl animate-float-slow" />
      </div>
      
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        {/* 毛玻璃卡片 */}
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-sky-500 shadow-lg shadow-cyan-500/50 mb-4 animate-pulse-soft">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">欢迎回来</h1>
            <p className="text-gray-600">登录或注册开始你的记录之旅</p>
          </div>
          
          {/* 玻璃态卡片 */}
          <div className="glass-card rounded-3xl shadow-2xl p-8">
            {/* 自定义Tab */}
            <div className="relative mb-8">
              <div className="flex gap-4 relative bg-white/40 rounded-xl p-1">
                {/* 滑动指示器 */}
                <div
                  className={cn(
                    "absolute top-1 bottom-1 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-500 transition-all duration-300 ease-out shadow-lg",
                    activeTab === 'login' ? 'left-1 right-[calc(50%+0.25rem)]' : 'left-[calc(50%+0.25rem)] right-1'
                  )}
                />
                
                <button
                  onClick={() => setActiveTab('login')}
                  className={cn(
                    "flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors duration-300 relative z-10",
                    activeTab === 'login' ? 'text-white' : 'text-gray-600 hover:text-gray-800'
                  )}
                >
                  登录
                </button>
                <button
                  onClick={() => setActiveTab('register')}
                  className={cn(
                    "flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors duration-300 relative z-10",
                    activeTab === 'register' ? 'text-white' : 'text-gray-600 hover:text-gray-800'
                  )}
                >
                  注册
                </button>
              </div>
            </div>
            
            {/* 登录表单 */}
            {activeTab === 'login' && (
              <form onSubmit={handleLogin} className="space-y-5 animate-fade-in">
                <div className="space-y-2">
                  <Label htmlFor="login-phone" className="text-gray-700 text-sm font-medium">手机号</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      id="login-phone"
                      type="tel"
                      placeholder="请输入手机号"
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value)}
                      maxLength={11}
                      className="pl-11 h-12 bg-white/50 border-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-xl transition-all"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="login-password" className="text-gray-700 text-sm font-medium">密码</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="请输入密码"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="pl-11 h-12 bg-white/50 border-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-xl transition-all"
                    />
                  </div>
                </div>
                
                <Button
                  type="submit"
                  className="w-full h-12 bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-sky-500 hover:to-cyan-400 text-white rounded-xl font-medium shadow-lg shadow-cyan-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/40 hover:scale-[1.02]"
                  disabled={loginLoading}
                >
                  {loginLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      登录中...
                    </>
                  ) : (
                    <>
                      登录
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </>
                  )}
                </Button>
                
                <div className="flex items-center justify-between text-sm text-gray-600 mt-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('reset')}
                    className="text-cyan-500 hover:text-cyan-600 font-medium"
                  >
                    忘记密码？
                  </button>
                  <p>
                    还没有账号？
                    <button
                      type="button"
                      onClick={() => setActiveTab('register')}
                      className="ml-1 text-cyan-500 hover:text-cyan-600 font-medium"
                    >
                      立即注册
                    </button>
                  </p>
                </div>
              </form>
            )}
            
            {/* 注册表单（简化版 - 无昵称字段） */}
            {activeTab === 'register' && (
              <form onSubmit={handleRegister} className="space-y-5 animate-fade-in">
                <div className="space-y-2">
                  <Label htmlFor="register-phone" className="text-gray-700 text-sm font-medium">手机号</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      id="register-phone"
                      type="tel"
                      placeholder="请输入手机号"
                      value={registerPhone}
                      onChange={(e) => setRegisterPhone(e.target.value)}
                      maxLength={11}
                      className="pl-11 h-12 bg-white/50 border-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-xl transition-all"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="register-code" className="text-gray-700 text-sm font-medium">验证码</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input
                        id="register-code"
                        type="text"
                        placeholder="请输入验证码"
                        value={registerCode}
                        onChange={(e) => setRegisterCode(e.target.value)}
                        maxLength={6}
                        className="pl-11 h-12 bg-white/50 border-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-xl transition-all"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSendCode}
                      disabled={smsCountdown > 0}
                      className="shrink-0 h-12 px-6 bg-white/50 border-gray-200 hover:bg-white/80 hover:border-cyan-400 rounded-xl transition-all"
                    >
                      {smsCountdown > 0 ? `${smsCountdown}s` : '获取验证码'}
                    </Button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="register-password" className="text-gray-700 text-sm font-medium">密码</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      id="register-password"
                      type="password"
                      placeholder="请输入密码（至少6位）"
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      className="pl-11 h-12 bg-white/50 border-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-xl transition-all"
                    />
                  </div>
                </div>
                
                <Button
                  type="submit"
                  className="w-full h-12 bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-sky-500 hover:to-cyan-400 text-white rounded-xl font-medium shadow-lg shadow-cyan-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/40 hover:scale-[1.02]"
                  disabled={registerLoading}
                >
                  {registerLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      注册中...
                    </>
                  ) : (
                    <>
                      注册
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </>
                  )}
                </Button>
                
                <p className="text-center text-sm text-gray-600 mt-4">
                  已有账号？
                  <button
                    type="button"
                    onClick={() => setActiveTab('login')}
                    className="ml-1 text-cyan-500 hover:text-cyan-600 font-medium"
                  >
                    返回登录
                  </button>
                </p>
              </form>
            )}
            
            {/* 重置密码表单 */}
            {activeTab === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-5 animate-fade-in">
                <div className="mb-4 p-3 bg-cyan-50 border border-cyan-200 rounded-xl">
                  <p className="text-sm text-cyan-700 text-center">
                    输入手机号和验证码，设置新密码
                  </p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="reset-phone" className="text-gray-700 text-sm font-medium">手机号</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      id="reset-phone"
                      type="tel"
                      placeholder="请输入手机号"
                      value={resetPhone}
                      onChange={(e) => setResetPhone(e.target.value)}
                      maxLength={11}
                      className="pl-11 h-12 bg-white/50 border-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-xl transition-all"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="reset-code" className="text-gray-700 text-sm font-medium">验证码</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input
                        id="reset-code"
                        type="text"
                        placeholder="请输入验证码"
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        maxLength={6}
                        className="pl-11 h-12 bg-white/50 border-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-xl transition-all"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSendResetCode}
                      disabled={resetSmsCountdown > 0}
                      className="shrink-0 h-12 px-6 bg-white/50 border-gray-200 hover:bg-white/80 hover:border-cyan-400 rounded-xl transition-all"
                    >
                      {resetSmsCountdown > 0 ? `${resetSmsCountdown}s` : '获取验证码'}
                    </Button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="reset-password" className="text-gray-700 text-sm font-medium">新密码</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      id="reset-password"
                      type="password"
                      placeholder="请输入新密码（至少6位）"
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      className="pl-11 h-12 bg-white/50 border-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-xl transition-all"
                    />
                  </div>
                </div>
                
                <Button
                  type="submit"
                  className="w-full h-12 bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-sky-500 hover:to-cyan-400 text-white rounded-xl font-medium shadow-lg shadow-cyan-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/40 hover:scale-[1.02]"
                  disabled={resetLoading}
                >
                  {resetLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      重置中...
                    </>
                  ) : (
                    <>
                      重置密码
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </>
                  )}
                </Button>
                
                <p className="text-center text-sm text-gray-600 mt-4">
                  想起密码了？
                  <button
                    type="button"
                    onClick={() => setActiveTab('login')}
                    className="ml-1 text-cyan-500 hover:text-cyan-600 font-medium"
                  >
                    返回登录
                  </button>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
      
      {/* Toast 通知 */}
      <Toaster />
    </div>
  )
}
