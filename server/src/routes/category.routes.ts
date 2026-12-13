import { Router } from 'express';
import { getCategories } from '../controllers/category.controller';

const router = Router();

// GET /api/v1/categories (Public - Active categories, optional ?productType=laptop|accessory)
router.get('/', getCategories);

export default router;