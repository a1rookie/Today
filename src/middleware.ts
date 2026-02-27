import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // 公开路由（不需要登录）
  const publicRoutes = ['/login']
  
  // 如果是公开路由，直接放行
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.next()
  }
  
  // 检查是否有 token（从 cookie 或 localStorage，但中间件只能读 cookie）
  // 由于我们的 token 存在 localStorage，这里需要在客户端检查
  // 所以这个中间件主要用于服务端渲染时的重定向
  
  return NextResponse.next()
}

// 配置哪些路径需要运行中间件
export const config = {
  matcher: [
    /*
     * 匹配所有路径除了:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*|robots.txt).*)',
  ],
}
