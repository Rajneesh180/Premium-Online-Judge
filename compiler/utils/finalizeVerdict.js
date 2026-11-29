import Submission from '../models/Submissions.js';

export async function finalizeVerdict(submissionId, { accepted, passed, runtime, error = '' }) {
    const record = await Submission.findById(submissionId).select('userId problemTitle status');
    if (!record) throw new Error('Submission disappeared');
    if (record.status !== 'Processing') return;
    const filter = { _id: record._id, status: 'Processing' };
    const fields = {
        status: accepted ? 'AC' : 'WA',
        runtime: runtime.toFixed(2) + 'ms',
        testCasesPassed: passed, error
    };
    if (!accepted) {
        await Submission.updateOne(filter, { $set: { ...fields, score: -25 } });
        return;
    }
    const group = { userId: record.userId, problemTitle: record.problemTitle };
    const previous = await Submission.exists({ ...group, _id: { $ne: record._id }, status: 'AC' });
    const assisted = await Submission.exists({ ...group, aiflag: true });
    if (previous) {
        await Submission.updateOne(filter, { $set: { ...fields, score: 0 } });
        return;
    }
    try {
        await Submission.updateOne(filter, {
            $set: { ...fields, score: assisted ? 60 : 100, firstAcceptance: true }
        });
    } catch (error) {
        if (error.code !== 11000 || !String(error.message).includes('unique_first_acceptance')) throw error;
        await Submission.updateOne(filter, { $set: { ...fields, score: 0 } });
    }
}
