import { createHmac, randomInt, randomBytes } from 'node:crypto';
import nodemailer from 'nodemailer';
import User from '../models/User.js';
import OTP from '../models/OTP.js';
import bcrypt from 'bcryptjs';

const TTL = 300_000;
const MAX_ATTEMPTS = 5;
const emailKey = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const digest = (email, purpose, value) => {
    if (!process.env.SECRET_KEY) throw new Error('Missing SECRET_KEY');
    return createHmac('sha256', process.env.SECRET_KEY)
        .update(JSON.stringify([email, purpose, value])).digest('hex');
};
const invalid = res => res.status(400).json({ message: 'Invalid or expired reset credential' });
const sent = res => res.json({ message: 'If the account exists, a verification code will be sent.' });

export const sendOTP = async (req, res) => {
    const email = emailKey(req.body?.email);
    if (!email || email.length > 254) return invalid(res);
    try {
        const account = await User.findOne({ Email: email }).collation({ locale: 'en', strength: 2 }).select('_id Email');
        if (!account) return sent(res);

        const now = new Date();
        const otp = randomInt(0, 1_000_000).toString().padStart(6, '0');
        const otpDigest = digest(email, 'otp', otp);
        try {
            await OTP.findOneAndUpdate(
                { email, $or: [{ createdAt: { $lte: new Date(now.getTime() - 60_000) } }, { createdAt: { $exists: false } }] },
                { $set: { email, userId: account._id, otp: otpDigest, stage: 'otp', attempts: 0, createdAt: now } },
                { upsert: true }
            );
        } catch (error) {
            if (error.code === 11000) return sent(res);
            throw error;
        }

        const transporter = nodemailer.createTransport({
            service: 'gmail', auth: { user: process.env.EMAIL, pass: process.env.PASS }
        });
        try {
            await transporter.sendMail({
                from: process.env.EMAIL, to: account.Email, subject: 'Password reset code',
                text: 'Your verification code is ' + otp + '. It expires in five minutes.'
            });
        } catch (error) {
            await OTP.deleteOne({ email, otp: otpDigest, stage: 'otp' });
            throw error;
        }
        return sent(res);
    } catch (error) {
        console.error('Password reset delivery failed:', error.name);
        return res.status(500).json({ message: 'Unable to process request' });
    }
};

export const verifyOTP = async (req, res) => {
    const email = emailKey(req.body?.email);
    const otp = req.body?.otp;
    if (!email || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) return invalid(res);

    const cutoff = new Date(Date.now() - TTL);
    const record = await OTP.findOneAndUpdate(
        { email, stage: 'otp', createdAt: { $gt: cutoff }, attempts: { $lt: MAX_ATTEMPTS } },
        { $inc: { attempts: 1 } },
        { new: true }
    );
    if (!record || record.otp !== digest(email, 'otp', otp)) return invalid(res);

    const resetToken = randomBytes(32).toString('hex');
    const verified = await OTP.findOneAndUpdate(
        { _id: record._id, otp: record.otp, stage: 'otp', createdAt: { $gt: cutoff } },
        { $set: { stage: 'reset', otp: digest(email, 'reset', resetToken), createdAt: new Date() } }
    );
    if (!verified) return invalid(res);
    return res.json({ message: 'OTP verified', resetToken });
};

export const resetPassword = async (req, res) => {
    const email = emailKey(req.body?.email);
    const { password, confirmPassword, resetToken } = req.body ?? {};
    if (!email || typeof resetToken !== 'string' || !/^[a-f0-9]{64}$/.test(resetToken)) return invalid(res);
    if (typeof password !== 'string' || password !== confirmPassword ||
        password.length < 12 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ message: 'Passwords must match and contain at least 12 characters (maximum 72 UTF-8 bytes)' });
    }
    const query = { email, stage: 'reset', otp: digest(email, 'reset', resetToken), createdAt: { $gt: new Date(Date.now() - TTL) } };
    if (!await OTP.exists(query)) return invalid(res);
    const hash = await bcrypt.hash(password, 12);
    const record = await OTP.findOneAndDelete({ ...query, createdAt: { $gt: new Date(Date.now() - TTL) } });
    if (!record) return invalid(res);
    const result = await User.updateOne({ _id: record.userId }, { $set: { Password: hash } });
    if (!result.matchedCount) return invalid(res);
    return res.json({ message: 'Password reset successfully' });
};
