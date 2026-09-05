import { Router } from 'express';
import { RecomendacionController } from '../controllers/RecomendacionController';

const router = Router();
const controller = new RecomendacionController();

router.get('/usuario/:usuarioId', controller.obtenerRecomendaciones);

export default router;
