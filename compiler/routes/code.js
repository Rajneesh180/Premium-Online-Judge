import express from 'express';
import { runCode } from '../controllers/runController.js';
import { submitCode } from '../controllers/submitController.js';
import { requireCompilerAccess, validateJob } from '../middleware/jobAccess.js';

const router = express.Router();
router.use(requireCompilerAccess);
router.use((req, res, next) => {
    const error = validateJob(req.body);
    if (error) return res.status(400).json({ error });
    next();
});
router.post('/run', runCode);
router.post('/submit', submitCode);

export default router;
