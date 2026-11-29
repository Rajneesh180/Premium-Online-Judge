import { Worker } from 'bullmq';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { generateFile, generateInputFile, executeCode } from '../utils/runcode.js';
import { redisConnection } from '../config/redisConfig.js';

const runWorker = new Worker('run-queue', async (job) => {
    const { code, language, input } = job.data;
    const rootDir = await mkdtemp(path.join(tmpdir(), 'judge-run-'));
    try {
        const filepath = await generateFile(rootDir, language, code);
        const inputfilePath = await generateInputFile(rootDir, input);
        const output = await executeCode(rootDir, filepath, language, inputfilePath, false);
        return { success: !output.error, output };
    } finally {
        await rm(rootDir, { recursive: true, force: true }).catch(error => {
            console.error('Execution cleanup failed:', error.message);
        });
    }
}, { connection: redisConnection });

runWorker.on('error', error => console.error('Run worker error:', error.message));
runWorker.on('failed', (job, error) => console.error('Run job failed:', job?.id, error.message));
