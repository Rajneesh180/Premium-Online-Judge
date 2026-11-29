import express from 'express';
import { getSubmissions, allSubmissions, getSubmissionsByProblemByUser, getSubmissionStatus } from '../controllers/getSubmissions.js';
import { protect } from '../middleware/middleauth.js';

const router = express.Router();

router.get('/all', allSubmissions);
router.get('/', protect, getSubmissions);
router.get('/status/:submissionId', protect, getSubmissionStatus);
router.get('/problem/:problemTitle', protect, getSubmissionsByProblemByUser);

export default router;
