import { kitsuBreaker } from '../../resilience/CircuitBreaker'

const KITSU_URL = 'https://kitsu.io/api/edge'

export class KitsuApiClient {
  async fetchKitsu(endpoint: string) {
    return kitsuBreaker.execute(async () => {
      const url = `${KITSU_URL}${endpoint}`
      const res = await fetch(url, {
        headers: {
          Accept: 'application/vnd.api+json',
          'Content-Type': 'application/vnd.api+json',
        },
      })
      if (!res.ok) throw new Error(`Kitsu API error: ${res.status} - ${res.statusText}`)
      return (await res.json()) as
        | import('../../../application/types/KitsuTypes').KitsuPaginatedResponse
        | import('../../../application/types/KitsuTypes').KitsuResponse
    })
  }

  async fetchKitsuPaginated(
    baseEndpoint: string,
    limitRequerido: number,
    offsetInicial: number
  ): Promise<{
    data: import('../../../application/types/KitsuTypes').KitsuResource[]
    meta: { count: number }
    included?: import('../../../application/types/KitsuTypes').KitsuResource[]
  }> {
    const promises = []
    let fetched = 0
    let currentOffset = offsetInicial
    const separator = baseEndpoint.includes('?') ? '&' : '?'
    while (fetched < limitRequerido) {
      const take = Math.min(20, limitRequerido - fetched)
      const url = `${baseEndpoint}${separator}page[limit]=${take}&page[offset]=${currentOffset}`
      promises.push(this.fetchKitsu(url))
      fetched += take
      currentOffset += take
    }
    const results = await Promise.all(promises)
    const data = results.flatMap((r) => r.data)
    const firstMeta = results[0]?.meta as { count?: unknown } | undefined
    const count = typeof firstMeta?.count === 'number' ? firstMeta.count : 0
    const included = results.flatMap((r) => r.included || [])
    return { data, meta: { count }, included }
  }
}
