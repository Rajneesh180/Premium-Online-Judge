import { timingSafeEqual } from 'node:crypto';

const languages = new Set(['c', 'cpp', 'py', 'js', 'java']);
const MAX_SOURCE_BYTES = 65536;

export function requireCompilerAccess(req, res, next) {
    const expected = process.env.COMPILER_SERVICE_TOKEN;
    if (!expected || expected.length < 32 || process.env.ALLOW_TRUSTED_CODE_EXECUTION !== 'true') {
        return res.status(503).json({ error: 'Execution is unavailable' });
    }
    const supplied = req.get('x-compiler-token') ?? '';
    const a = Buffer.from(expected);
    const b = Buffer.from(supplied);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return res.status(401).json({ error: 'Unauthorized service' });
    }
    next();
}

export function validateJob(body) {
    const { language, code, input = '' } = body ?? {};
    if (!languages.has(language)) return 'Unsupported language';
    if (typeof code !== 'string' || !code.trim() || Buffer.byteLength(code) > MAX_SOURCE_BYTES) {
        return 'Source must contain between 1 and 65536 bytes';
    }
    if (typeof input !== 'string' || Buffer.byteLength(input) > MAX_SOURCE_BYTES) {
        return 'Input exceeds the allowed size or is not a string';
    }
    return null;
}
