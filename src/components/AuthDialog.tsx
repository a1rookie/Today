/**
 * Auth Dialog Component
 * 登录/注册对话框
 */

'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useUserStore } from '@/store/user-store'
import { apiClient } from '@/lib/api-client'
import { Loader2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface AuthDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AuthDialog({ open, onOpenChange }: AuthDialogProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login')
  const { toast } = useToast()
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>欢迎使用</DialogTitle>
          <DialogDescription>
            登录或注册以同步您的每日记录
          </DialogDescription>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'login' | 'register')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">登录</TabsTrigger>
            <TabsTrigger value="register">注册</TabsTrigger>
          </TabsList>
          
          <TabsContent value="login">
            <LoginForm onSuccess={() => onOpenChange(false)} />
          </TabsContent>
          
          <TabsContent value="register">
            <RegisterForm onSuccess={() => onOpenChange(false)} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [phone, setPhone] = useState('')
  const [smsCode, setSmsCode] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [isSending, setIsSending] = useState(false)
  const { login, isLoading, error } = useUserStore()
  const { toast } = useToast()

  const sendSmsCode = async () => {
    if (!phone || phone.length !== 11) {
      toast({ title: '请输入正确的手机号', variant: 'destructive' })
      return
    }

    setIsSending(true)
    try {
      await apiClient.sendSms(phone, 'login')
      toast({ title: '验证码已发送' })
      setCountdown(60)
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (error) {
      toast({
        title: '发送失败',
        description: error instanceof Error ? error.message : '未知错误',
        variant: 'destructive',
      })
    } finally {
      setIsSending(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!phone || !smsCode) {
      toast({ title: '请填写完整信息', variant: 'destructive' })
      return
    }

    try {
      await login(phone, undefined, smsCode)
      toast({ title: '登录成功！' })
      onSuccess()
    } catch (error) {
      toast({
        title: '登录失败',
        description: error instanceof Error ? error.message : '未知错误',
        variant: 'destructive',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 py-4">
      <div className="space-y-2">
        <Label htmlFor="login-phone">手机号</Label>
        <Input
          id="login-phone"
          type="tel"
          placeholder="请输入手机号"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          maxLength={11}
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="login-sms">验证码</Label>
        <div className="flex gap-2">
          <Input
            id="login-sms"
            type="text"
            placeholder="请输入验证码"
            value={smsCode}
            onChange={(e) => setSmsCode(e.target.value)}
            maxLength={6}
          />
          <Button
            type="button"
            variant="outline"
            onClick={sendSmsCode}
            disabled={countdown > 0 || isSending}
            className="shrink-0"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : countdown > 0 ? (
              `${countdown}s`
            ) : (
              '获取'
            )}
          </Button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            登录中...
          </>
        ) : (
          '登录'
        )}
      </Button>
    </form>
  )
}

function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const [phone, setPhone] = useState('')
  const [smsCode, setSmsCode] = useState('')
  const [nickname, setNickname] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [isSending, setIsSending] = useState(false)
  const { register, isLoading, error } = useUserStore()
  const { toast } = useToast()

  const sendSmsCode = async () => {
    if (!phone || phone.length !== 11) {
      toast({ title: '请输入正确的手机号', variant: 'destructive' })
      return
    }

    setIsSending(true)
    try {
      await apiClient.sendSms(phone, 'register')
      toast({ title: '验证码已发送' })
      setCountdown(60)
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (error) {
      toast({
        title: '发送失败',
        description: error instanceof Error ? error.message : '未知错误',
        variant: 'destructive',
      })
    } finally {
      setIsSending(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!phone || !smsCode) {
      toast({ title: '请填写完整信息', variant: 'destructive' })
      return
    }

    try {
      await register(phone, smsCode, undefined, nickname || undefined)
      toast({ title: '注册成功！' })
      onSuccess()
    } catch (error) {
      toast({
        title: '注册失败',
        description: error instanceof Error ? error.message : '未知错误',
        variant: 'destructive',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 py-4">
      <div className="space-y-2">
        <Label htmlFor="register-phone">手机号</Label>
        <Input
          id="register-phone"
          type="tel"
          placeholder="请输入手机号"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          maxLength={11}
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="register-sms">验证码</Label>
        <div className="flex gap-2">
          <Input
            id="register-sms"
            type="text"
            placeholder="请输入验证码"
            value={smsCode}
            onChange={(e) => setSmsCode(e.target.value)}
            maxLength={6}
          />
          <Button
            type="button"
            variant="outline"
            onClick={sendSmsCode}
            disabled={countdown > 0 || isSending}
            className="shrink-0"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : countdown > 0 ? (
              `${countdown}s`
            ) : (
              '获取'
            )}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="register-nickname">昵称（可选）</Label>
        <Input
          id="register-nickname"
          type="text"
          placeholder="请输入昵称"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={20}
        />
      </div>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            注册中...
          </>
        ) : (
          '注册'
        )}
      </Button>
    </form>
  )
}
