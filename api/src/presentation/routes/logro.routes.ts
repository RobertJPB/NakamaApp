import { Router } from 'express'
import { LogroController } from '../controllers/LogroController'
import { container } from '../../infrastructure/container'
import { validateParams } from '../middlewares/validate.middleware'
import { paramsLogroUsuarioSchema } from '../validations/schemas'

const router = Router()
const controller = new LogroController(container.logrosUseCases, container.evaluadorLogros)

// Obtener todos los logros (catálogo)
router.get('/', (req, res) => controller.obtenerTodosLosLogros(req, res))

// Obtener logros de un usuario específico
router.get('/usuario/:id', validateParams(paramsLogroUsuarioSchema), (req, res) =>
  controller.obtenerLogrosUsuario(req, res)
)

export default router
