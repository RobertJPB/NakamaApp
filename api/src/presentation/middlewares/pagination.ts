import { z } from 'zod'

export interface PaginationParams {
  page: number
  limit: number
  skip: number
}

export function parsePagination(
  query: Record<string, unknown>,
  defaultLimit = 20,
  maxLimit = 100
): PaginationParams {
  const schema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(maxLimit).default(defaultLimit),
  })

  const result = schema.safeParse(query)
  if (!result.success) {
    const rawLimit = Number(query.limit)
    const clampedLimit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(maxLimit, Math.floor(rawLimit)))
      : defaultLimit
    const rawPage = Number(query.page)
    const clampedPage = Number.isFinite(rawPage) ? Math.max(1, Math.floor(rawPage)) : 1

    return {
      page: clampedPage,
      limit: clampedLimit,
      skip: (clampedPage - 1) * clampedLimit,
    }
  }

  const { page, limit } = result.data
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  }
}
