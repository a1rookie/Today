/**
 * User Button Component
 * 用户状态按钮 - 显示登录状态和用户信息
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { User, LogOut, Settings } from 'lucide-react'
import { useUserStore } from '@/store/user-store'
import { AuthDialog } from './AuthDialog'
import { useToast } from '@/hooks/use-toast'

export function UserButton() {
  const router = useRouter()
  const [authDialogOpen, setAuthDialogOpen] = useState(false)
  const { user, isAuthenticated, logout, fetchCurrentUser } = useUserStore()
  const { toast } = useToast()

  // 初始化时检查用户登录状态
  useEffect(() => {
    if (isAuthenticated && !user) {
      fetchCurrentUser().catch(() => {
        // Token 可能已过期
        logout()
      })
    }
  }, [isAuthenticated, user, fetchCurrentUser, logout])

  const handleLogout = () => {
    logout()
    toast({ title: '已退出登录' })
  }

  if (!isAuthenticated || !user) {
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setAuthDialogOpen(true)}
        >
          <User className="mr-2 h-4 w-4" />
          登录/注册
        </Button>
        <AuthDialog open={authDialogOpen} onOpenChange={setAuthDialogOpen} />
      </>
    )
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="relative h-9 w-9 rounded-full">
            <Avatar className="h-9 w-9">
              <AvatarImage src={user.avatar || ''} alt={user.nickname || ''} />
              <AvatarFallback>
                {user.nickname?.[0] || user.phone.slice(-2)}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">
                {user.nickname || '用户'}
              </p>
              <p className="text-xs leading-none text-muted-foreground">
                {user.phone}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => router.push('/settings')}>
            <Settings className="mr-2 h-4 w-4" />
            个人设置
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            退出登录
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AuthDialog open={authDialogOpen} onOpenChange={setAuthDialogOpen} />
    </>
  )
}
