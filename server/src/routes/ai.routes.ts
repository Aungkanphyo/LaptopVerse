import { Router } from 'express';
import { askAiAdvisor } from '../controllers/ai.controller';
import { aiAdvisorLimiter } from '../middlewares/rateLimiter.middleware';

const router = Router();

// POST /api/v1/ai/ask
router.post('/ask', aiAdvisorLimiter, askAiAdvisor);

export default router;