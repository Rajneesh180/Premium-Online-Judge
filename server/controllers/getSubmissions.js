import mongoose from 'mongoose';
import Submission from '../models/Submissions.js';

export const getSubmissions = async (req, res) => {
    const records = await Submission.find({ userId: req.user._id }).sort({ submissionDate: -1 });
    return res.json(records);
};

export const allSubmissions = async (req, res) => {
    const records = await Submission.find().select('problemTitle status score submissionDate userId');
    return res.json(records);
};

export const getSubmissionsByProblemByUser = async (req, res) => {
    const records = await Submission.find({
        userId: req.user._id,
        problemTitle: req.params.problemTitle
    });
    return res.json(records);
};

export const getSubmissionStatus = async (req, res) => {
    const { submissionId } = req.params;
    if (!mongoose.isValidObjectId(submissionId)) {
        return res.status(404).json({ message: 'Submission not found' });
    }
    const record = await Submission.findOne({
        _id: submissionId,
        userId: req.user._id
    }).select('status runtime error testCasesPassed totalTestCases');
    if (!record) return res.status(404).json({ message: 'Submission not found' });
    return res.json(record);
};
