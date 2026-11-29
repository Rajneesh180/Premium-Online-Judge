import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Submission from '../models/Submissions.js';
import { finalizeVerdict } from '../utils/finalizeVerdict.js';

test('concurrent accepted submissions award points once, including replay', {
    skip: !process.env.TEST_MONGODB_URI
}, async () => {
    const dbName = 'judge_test_' + new mongoose.Types.ObjectId();
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName });
    try {
        await Submission.init();
        const userId = new mongoose.Types.ObjectId();
        const documents = await Submission.create(Array.from({length: 8}, () => ({
            userId, problemTitle: 'Concurrency fixture', submissionDate: new Date(), status: 'Processing'
        })));
        const verdict = { accepted: true, passed: 3, runtime: 12 };
        await Promise.all(documents.map(doc => finalizeVerdict(doc._id, verdict)));
        await finalizeVerdict(documents[0]._id, verdict);
        const result = await Submission.find({userId}).lean();
        assert.equal(result.filter(x => x.status === 'AC').length, 8);
        assert.equal(result.filter(x => x.firstAcceptance).length, 1);
        assert.equal(result.reduce((sum, x) => sum + x.score, 0), 100);
        const rejected = await Submission.create({userId, problemTitle: 'Other', submissionDate: new Date(), status: 'Processing'});
        await finalizeVerdict(rejected._id, {accepted: false, passed: 1, runtime: 2, error: 'Runtime Error'});
        const saved = await Submission.findById(rejected._id);
        assert.equal(saved.status, 'WA');
        assert.equal(saved.score, -25);
    } finally {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    }
});
