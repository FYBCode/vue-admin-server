import { prisma } from '@/lib/prisma'
import { fail, ok } from '@/lib/response'
import { verifyToken } from '@/lib/jwt'
import { z } from 'zod'
import bcrypt from 'bcryptjs'

// 从请求头里取出 token。
// 前端请求时需要这样传：
// Authorization: Bearer xxx.yyy.zzz
const getToken = (request: Request) => {
  const authorization = request.headers.get('authorization') || ''

  if (!authorization.startsWith('Bearer ')) {
    return ''
  }

  return authorization.replace('Bearer ', '')
}

// export async function GET() 表示 GET /api/users
export async function GET(request: Request) {
  const token = getToken(request)

  if (!token) {
    return fail('未登录', 401)
  }

  // 这里是一个简单的接口鉴权。
  // token 无效或过期，就不允许访问用户列表。
  try {
    await verifyToken(token)
  } catch {
    return fail('登录已过期', 401)
  }

  const { searchParams } = new URL(request.url)

  const page = Number(searchParams.get('page') || 1)
  const pageSize = Number(searchParams.get('pageSize') || 10)

  const currentPage = Math.max(page, 1)
  const currentPageSize = Math.min(Math.max(pageSize, 1), 100)

  // 查询用户列表。
  // select 用来控制返回字段，避免把 password 返回给前端。
  const [ total, users ] = await Promise.all([
      prisma.sysUser.count(),
      prisma.sysUser.findMany({
        orderBy: {
          id: 'desc',
        },
        select: {
          id: true,
          username: true,
          nickname: true,
          phone: true,
          email: true,
          status: true,
          roleId: true,
          lastLoginTime: true,
          createdAt: true,
        },
      })
  ])

  // BigInt 不能直接 JSON 序列化，所以要转成字符串。
  return ok({
      list: users.map((user) => ({
        ...user,
        id: user.id.toString(),
        roleId: user.roleId?.toString() || null,
      })),
      total,
      page: currentPage,
      pageSize: currentPageSize,
      totalPages: Math.ceil(total / currentPageSize),
    }
  )
}

const createUserSchema = z.object({
  username: z.string().min(1, '请输入账号'),
  password: z.string().min(1, '请输入密码'),
  nickname: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  status: z.number().optional(),
  roleId: z.string().nullable().optional(),
})

export async function POST(request: Request){
  const token = getToken(request)

  if (!token) {
    return fail('未登录', 401)
  }

  try {
    await verifyToken(token)
  } catch {
    return fail('登录已过期', 401)
  }

  const body = await request.json()
  const result = createUserSchema.safeParse(body)

  if (!result.success) {
    return fail(result.error.issues[0]?.message || '参数错误')
  }

  const hashedPassword = await bcrypt.hash(result.data.password, 10)

  const user = await prisma.sysUser.create({
    data: {
      username: result.data.username,
      password: hashedPassword,
      nickname: result.data.nickname,
      phone: result.data.phone,
      email: result.data.email,
      status: result.data.status ?? 1,
      roleId: result.data.roleId ? BigInt(result.data.roleId) : null,
    },
    select: {
      id: true,
      username: true,
      nickname: true,
      phone: true,
      email: true,
      status: true,
      roleId: true,
      createdAt: true,
    },
  })

  return ok({
    ...user,
    id: user.id.toString(),
    roleId: user.roleId?.toString() || null,
  })
}
