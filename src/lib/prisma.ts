import { PrismaClient } from '@prisma/client'
import { PrismaMariaDb } from '@prisma/adapter-mariadb'

// Next.js 开发模式下会热更新模块。
// 如果每次热更新都 new PrismaClient，数据库连接会越来越多。
// 所以这里把 PrismaClient 挂到 globalThis 上，开发环境复用同一个实例。
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
}

// 正式运行时请在 .env 里配置 DATABASE_URL。
// 这里的默认值只是为了让项目构建时不会因为环境变量缺失而报错。
const databaseUrl =
  process.env.DATABASE_URL || 'mysql://root:password@localhost:3306/vue_admin'

// Prisma 7 连接 MySQL/MariaDB 需要显式传入 adapter。
const adapter = new PrismaMariaDb(databaseUrl)

// 全项目统一从这里导出 prisma，其他文件不要自己 new PrismaClient。
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  })

// 只在开发环境缓存实例，生产环境交给运行环境正常管理。
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
