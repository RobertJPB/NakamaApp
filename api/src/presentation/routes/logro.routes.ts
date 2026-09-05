import { Router } from 'express'
import { LogroController } from '../controllers/LogroController'
import { container } from '../../infrastructure/container'

const router = Router()
const controller = new LogroController(container.logrosUseCases)

// Obtener todos los logros (catálogo)
router.get('/', (req, res) => controller.obtenerTodosLosLogros(req, res))

// Obtener logros de un usuario específico
router.get('/usuario/:id', (req, res) => controller.obtenerLogrosUsuario(req, res))

export default router
