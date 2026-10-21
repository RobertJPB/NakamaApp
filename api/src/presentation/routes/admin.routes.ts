import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { authMiddleware, requireAdmin } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { AdminMerchController } from '../controllers/AdminMerchController'
import { limiterWrite } from '../middlewares/rateLimit'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { adminKillSwitchSchema, adminMerchandisingSchema, paramsIdSchema } from '../validations/schemas'
import { emergencyKillSwitch, KillSwitchFeature } from '../../infrastructure/services/EmergencyKillSwitchService'

const router = Router()
const merchCtrl = new AdminMerchController(
  container.adminListarMerch,
  container.adminCrearMerch,
  container.adminActualizarMerch,
  container.adminEliminarMerch
)

// Rutas de administración
// Todas protegidas por autenticación y el rol ADMIN
router.use(authMiddleware)
router.use(requireAdmin)

// --- Merchandising ---
router.get('/merchandising', merchCtrl.list)
router.post('/merchandising', limiterWrite, validate(adminMerchandisingSchema), merchCtrl.create)
router.put(
  '/merchandising/:id',
  limiterWrite,
  validateParams(paramsIdSchema),
  validate(adminMerchandisingSchema),
  merchCtrl.update
)
router.delete('/merchandising/:id', limiterWrite, validateParams(paramsIdSchema), merchCtrl.delete)

// --- Interruptores de Emergencia (Kill Switches sin redeploy) ---
router.get('/kill-switches', async (_req, res) => {
  const states = await emergencyKillSwitch.getAllStates()
  res.json({ killSwitches: states })
})

router.patch(
  '/kill-switches',
  limiterWrite,
  validate(adminKillSwitchSchema),
  async (req, res) => {
    const { feature, enabled } = req.body as { feature: KillSwitchFeature; enabled: boolean }

    await emergencyKillSwitch.setFeatureEnabled(feature, enabled)
    const states = await emergencyKillSwitch.getAllStates()
    res.json({
      message: `Interruptor de emergencia para ${feature} actualizado a ${enabled ? 'activo' : 'desactivado'}`,
      killSwitches: states,
    })
  }
)

export default router
