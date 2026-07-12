import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { fail, ok } from '@/lib/response'
import { signToken } from '@/lib/jwt'

// zod 用来校验前端传过来的参数。
// 这样接口一开始就能拦住空账号、空密码。
const loginSchema = z.object({
  username: z.string().min(1, '请输入账号'),
  password: z.string().min(1, '请输入密码'),
})

// Next.js App Router 的接口写法：
// 文件路径是 src/app/api/auth/login/route.ts
// export async function POST() 就表示 POST /api/auth/login
export async function POST(request: Request) {
  const body = await request.json()
  const result = loginSchema.safeParse(body)

  if (!result.success) {
    return fail(result.error.issues[0]?.message || '参数错误')
  }

  // 根据 username 查询用户。
  // findUnique 要求 username 在数据库里是唯一字段。
  const user = await prisma.sysUser.findUnique({
    where: {
      username: result.data.username,
    },
  })

  if (!user || user.status !== 1) {
    return fail('账号不存在或已被禁用', 401)
  }

  // 数据库里保存的是 bcryptjs 加密后的密码。
  // compare 会把前端传来的明文密码和数据库 hash 做比较。
  const matched = await bcrypt.compare(result.data.password, user.password)

  if (!matched) {
    return fail('账号或密码错误', 401)
  }

  // 登录成功后记录最后登录时间。
  await prisma.sysUser.update({
    where: {
      id: user.id,
    },
    data: {
      lastLoginTime: new Date(),
    },
  })

  // 生成 token，前端后续请求接口时要带上：
  // Authorization: Bearer 这里的token
  const token = await signToken({
    userId: user.id.toString(),
    username: user.username,
  })

  return ok({
    token,
    userInfo: {
      id: user.id.toString(),
      username: user.username,
      nickname: user.nickname,
    },
  })
}
