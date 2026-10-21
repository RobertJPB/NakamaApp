import { Request, Response, NextFunction } from 'express'
import {
  emergencyKillSwitch,
  KillSwitchFeature,
} from '../../infrastructure/services/EmergencyKillSwitchService'

export function requireFeature(feature: KillSwitchFeature) {
  return async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const enabled = await emergencyKillSwitch.isFeatureEnabled(feature)
      if (!enabled) {
        res.setHeader('Retry-After', '60')
        return res.status(503).json({
          error: `La funcionalidad de ${feature.toLowerCase()} está desactivada temporalmente por mantenimiento. Por favor intente más tarde.`,
          feature,
          maintenance: true,
        })
      }
      next()
    } catch (err) {
      next(err)
    }
  }
}
