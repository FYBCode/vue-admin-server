import { SignJWT, jwtVerify, type JWTPayload } from 'jose'

// JWT_SECRET 用来签名 token。
// 生产环境一定要在 .env 中配置复杂一点的字符串。
const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || 'dev-secret-change-me',
)

// token 里保存的基础用户信息。
// 注意：不要把密码、手机号等敏感信息放进 token。
export interface TokenPayload extends JWTPayload {
  userId: string
  username: string
}

// 生成 token。登录成功后返回给前端，前端后续请求放到 Authorization 里。
export const signToken = async (payload: TokenPayload) => {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret)
}

// 校验 token。接口需要登录时，先验证 token 是否有效。
export const verifyToken = async (token: string) => {
  const { payload } = await jwtVerify(token, secret)

  return payload as unknown as TokenPayload
}
