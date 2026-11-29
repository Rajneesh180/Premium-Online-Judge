import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    otp: { type: String, required: true },
    stage: { type: String, enum: ['otp', 'reset'], required: true },
    attempts: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now, expires: 300 }
});

export default mongoose.model('OTP', otpSchema);
