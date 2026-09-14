import { Router } from 'express';
import { MerchandisingController } from '../controllers/MerchandisingController';

const router = Router();
const merchandisingController = new MerchandisingController();

router.get('/search', merchandisingController.search);

export default router;
