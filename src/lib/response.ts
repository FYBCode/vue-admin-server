import { NextResponse } from 'next/server'

// 成功响应统一格式。
// 前端只需要判断 code 是否为 200，再读取 data。
export const ok = <T>(data: T, message = 'success') => {
  return NextResponse.json({
    code: 200,
    message,
    data,
  })
}

// 失败响应统一格式。
// status 是 HTTP 状态码，code 是业务状态码。
export const fail = (message: string, status = 400, code = -1) => {
  return NextResponse.json(
    {
      code,
      message,
      data: null,
    },
    { status },
  )
}
