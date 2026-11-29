import mongoose from 'mongoose';
import Problem from '../models/Problems.js';
import Submission from '../models/Submissions.js';
import { submissionQueue } from '../config/queueConfig.js';

export const submitCode = async (req, res) => {
    const { problemId, code, language, userId } = req.body;
    if (!mongoose.isValidObjectId(problemId) || !mongoose.isValidObjectId(userId)) {
        return res.status(400).json({ message: 'Invalid identifier' });
    }
    const problem = await Problem.findById(problemId);
    if (!problem) return res.status(404).json({ message: 'Problem not found' });
    const record = await Submission.create({
        userId, problemTitle: problem.title, submissionDate: new Date(),
        code, language, totalTestCases: problem.testCaseCount, status: 'In Queue'
    });
    const submissionId = record.id;
    try {
        await submissionQueue.add('submission-job', {
            submissionId, problemId: problem.id, code, language
        }, {
            jobId: submissionId,
            attempts: 3,
            backoff: { type: 'exponential', delay: 1000 },
            removeOnComplete: { age: 86400, count: 5000 },
            removeOnFail: { age: 604800, count: 5000 }
        });
    } catch (error) {
        console.error('Submission enqueue failed:', error.message);
        await Submission.updateOne({ _id: record._id, status: 'In Queue' }, {
            $set: { status: 'Error', error: 'Queue insertion could not be confirmed' }
        });
        return res.status(503).json({ message: 'Submission queue unavailable', submissionId });
    }
    return res.status(200).json({ message: 'Submission queued', submissionId });
};
