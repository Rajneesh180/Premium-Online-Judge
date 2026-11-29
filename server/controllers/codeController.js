import axios from 'axios';
import 'dotenv/config';

async function forward(path, payload, res) {
    const baseURL = process.env.COMPILER_SERVICE_URL;
    const token = process.env.COMPILER_SERVICE_TOKEN;
    if (!baseURL || !token) return res.status(503).json({ error: 'Compiler not configured' });
    try {
        const response = await axios.post(path, payload, {
            baseURL, timeout: 25000,
            headers: { 'x-compiler-token': token }
        });
        return res.status(response.status).json(response.data);
    } catch (error) {
        const status = error.response?.status;
        if ([400, 404, 413, 429, 503, 504].includes(status)) {
            return res.status(status).json(error.response.data);
        }
        if (error.code === 'ECONNABORTED') {
            return res.status(504).json({ error: 'Compiler request timed out' });
        }
        console.error('Compiler request failed:', error.code ?? 'unknown');
        return res.status(502).json({ error: 'Compiler unavailable' });
    }
}

export const runCode = (req, res) => {
    const { code, language, input } = req.body ?? {};
    return forward('/run', { code, language, input }, res);
};

export const submitCode = (req, res) => {
    const { problemId, code, language } = req.body ?? {};
    return forward('/submit', { problemId, code, language, userId: req.user._id }, res);
};
