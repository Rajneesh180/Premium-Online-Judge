import { Worker } from 'bullmq';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { evaluateSubmission } from '../utils/submitcode.js';
import Submission from '../models/Submissions.js';
import DBConnection from '../database/db.js';
import { redisConnection } from '../config/redisConfig.js';

async function start() {
    await DBConnection();
    await Submission.init();
    const worker = new Worker('submission-queue', async job => {
        const { submissionId, problemId, code, language } = job.data;
        const record = await Submission.findById(submissionId);
        if (!record) throw new Error('Submission not found');
        if (['AC', 'WA'].includes(record.status)) return { submissionId, status: record.status };
        let directory;
        try {
            directory = await mkdtemp(path.join(tmpdir(), 'judge-submission-'));
            const claimed = await Submission.updateOne({ _id: submissionId, status: { $in: ['In Queue', 'Error', 'Processing'] } }, {
                $set: { status: 'Processing', error: '' }
            });
            if (!claimed.matchedCount) return { submissionId, skipped: true };
            const result = await evaluateSubmission(problemId, code, language, submissionId, directory);
            return { submissionId, result };
        } catch (error) {
            const exhausted = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
            await Submission.updateOne({ _id: submissionId, status: 'Processing' }, {
                $set: { status: exhausted ? 'Error' : 'In Queue', error: exhausted ? 'Grading failed' : '' }
            });
            throw error;
        } finally {
            if (directory) await rm(directory, { recursive: true, force: true })
                .catch(error => console.error('Cleanup failed:', error.message));
        }
    }, { connection: redisConnection });
    worker.on('error', error => console.error('Submission worker:', error.message));
    worker.on('failed', (job, error) => console.error('Submission job failed:', job?.id, error.message));
}

start().catch(error => {
    console.error('Unable to start submission worker:', error.message);
    process.exit(1);
});
