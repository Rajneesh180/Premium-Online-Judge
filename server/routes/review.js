import express from 'express';
import { getReviewCode } from '../controllers/reviewController.js';

import { protect } from '../middleware/middleauth.js';
const router = express.Router();

router.post('/', protect, getReviewCode);

export default router;