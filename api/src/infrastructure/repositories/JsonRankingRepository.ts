import fs from 'fs'
import path from 'path'
import { IRankingRepository, RankingGlobalItem } from '../../domain/repositories/IRankingRepository'
import { logger } from '../../config/logger'
import { env } from '../../config/env'

export class JsonRankingRepository implements IRankingRepository {
  private cache: RankingGlobalItem[] | null = null

  private resolveFilePath(): string | null {
    // 1. En desarrollo (tsx) -> api/src/infrastructure/data
    const devPath = path.join(__dirname, '../data/mal-ranking.json')
    if (fs.existsSync(devPath)) return devPath

    // 2. En producción compilada (node dist/...)
    const distPath = path.join(__dirname, '../../../src/infrastructure/data/mal-ranking.json')
    if (fs.existsSync(distPath)) return distPath

    // 3. Fallbacks basados en process.cwd()
    const cwdSrcPath = path.join(process.cwd(), 'src/infrastructure/data/mal-ranking.json')
    if (fs.existsSync(cwdSrcPath)) return cwdSrcPath

    const cwdApiSrcPath = path.join(process.cwd(), 'api/src/infrastructure/data/mal-ranking.json')
    if (fs.existsSync(cwdApiSrcPath)) return cwdApiSrcPath

    return null
  }

  async getRankingGlobal(limit = 100): Promise<RankingGlobalItem[]> {
    if (!this.cache || env.DISABLE_CACHE) {
      const filePath = this.resolveFilePath()
      if (!filePath) {
        logger.error(
          { err: new Error('Ranking file not found') },
          '[JsonRankingRepository] mal-ranking.json no encontrado en ninguna ruta conocida'
        )
        return []
      }

      try {
        const fileData = fs.readFileSync(filePath, 'utf-8')
        this.cache = JSON.parse(fileData) as RankingGlobalItem[]
      } catch (error) {
        logger.error({ err: error }, '[JsonRankingRepository] Error al leer mal-ranking.json')
        return []
      }
    }

    const cappedLimit = Math.min(limit, 100)
    return (this.cache || []).slice(0, cappedLimit)
  }
}
