import { runQueue, runQueueEvents } from '../config/queueConfig.js';

export const runCode = async (req, res) => {
    const { code, language, input = '' } = req.body;
    let job;
    try {
        job = await runQueue.add('run-code', { code, language, input }, {
            removeOnComplete: { age: 3600, count: 1000 },
            removeOnFail: { age: 86400, count: 1000 }
        });
        const result = await job.waitUntilFinished(runQueueEvents, 20000);
        return res.json(result);
    } catch (error) {
        console.error('Run job failed:', error.message);
        if (job) {
            try {
                if (await job.getState() === 'waiting') await job.remove();
            } catch {
                // A worker may have acquired the job before removal.
            }
        }
        return res.status(503).json({ success: false, error: 'Execution could not complete' });
    }
};
