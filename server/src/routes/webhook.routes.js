// routes/webhook.routes.js
// Signed external webhook callbacks (HMAC-verified inside controller, no user JWT).

import { Router } from 'express';
import * as webhookController from '../controllers/webhook.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/partner-decision', asyncHandler(webhookController.partnerDecision));

export default router;
