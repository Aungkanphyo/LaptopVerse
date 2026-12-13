import { Router } from 'express';
import { getBrands } from '../controllers/brand.controller';

const router = Router();

// GET /api/v1/brands (Public - Active brands only)
router.get('/', getBrands);

export default router;