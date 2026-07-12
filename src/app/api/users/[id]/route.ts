import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { fail, ok } from '@/lib/response'
import { verifyToken } from '@/lib/jwt'

const getToken = (request: Request) => {
  const authorization = request.headers.get('authorization') || ''

  if (!authorization.startsWith('Bearer ')) {
    return ''
  }

  return authorization.replace('Bearer ', '')
}

const updateUserSchema = z.object({
  nickname: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  status: z.number().optional(),
  roleId: z.string().optional(),
})

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const token = getToken(request)

  if (!token) {
    return fail('未登录', 401)
  }

  try {
    await verifyToken(token)
  } catch {
    return fail('登录已过期', 401)
  }

  const { id } = await context.params

  if (!id || Number.isNaN(Number(id))) {
    return fail('用户 ID 不正确')
  }

  const body = await request.json()
  const result = updateUserSchema.safeParse(body)

  if (!result.success) {
    return fail(result.error.issues[0]?.message || '参数错误')
  }

  const user = await prisma.sysUser.update({
    where: {
      id: BigInt(id),
    },
    data: {
      nickname: result.data.nickname,
      phone: result.data.phone,
      email: result.data.email,
      status: result.data.status,
      roleId: result.data.roleId ? BigInt(result.data.roleId) : undefined,
    },
    select: {
      id: true,
      username: true,
      nickname: true,
      phone: true,
      email: true,
      status: true,
      roleId: true,
      updatedAt: true,
    },
  })

  return ok({
    ...user,
    id: user.id.toString(),
    roleId: user.roleId?.toString() || null,
  })
}
