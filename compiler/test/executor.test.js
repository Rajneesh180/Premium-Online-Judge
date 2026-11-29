import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { runProcess, generateFile, generateInputFile, executeCode } from '../utils/runcode.js';
import { validateJob, requireCompilerAccess } from '../middleware/jobAccess.js';

test('source files and input are created in the working directory', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'judge-test-'));
    try {
        const file = await generateFile(dir, 'js', 'console.log(1)');
        assert.equal(path.dirname(file), dir);
        assert.equal(await readFile(file, 'utf8'), 'console.log(1)');
        assert.equal(await readFile(await generateInputFile(dir, '42'), 'utf8'), '42');
        await assert.rejects(generateFile(dir, 'unknown', 'x'));
    } finally { await rm(dir, { recursive: true, force: true }); }
});

test('subprocess forwards input and reports elapsed wall time', async () => {
    const result = await runProcess(process.execPath, ['-e', 'process.stdin.pipe(process.stdout)'], { input: 'hello', timeout: 5000 });
    assert.equal(result.code, 0);
    assert.equal(result.stdout, 'hello');
    assert.ok(result.runtime > 0);
});

test('subprocess terminates on timeout', async () => {
    const result = await runProcess(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { timeout: 200 });
    assert.equal(result.failure, 'TIMEOUT');
});

test('subprocess terminates when output exceeds limit', async () => {
    const result = await runProcess(process.execPath, ['-e', 'process.stdout.write("x".repeat(2 * 1024 * 1024))'], { timeout: 5000 });
    assert.equal(result.failure, 'OUTPUT_LIMIT');
});

test('execution fails closed unless explicitly enabled', async () => {
    const old = process.env.ALLOW_TRUSTED_CODE_EXECUTION;
    delete process.env.ALLOW_TRUSTED_CODE_EXECUTION;
    try { await assert.rejects(executeCode('/tmp', '/tmp/a.js', 'js'), /disabled/); }
    finally { if (old !== undefined) process.env.ALLOW_TRUSTED_CODE_EXECUTION = old; }
});

test('job validation rejects unsupported languages and oversized input', () => {
    assert.equal(validateJob({ code: 'x', language: 'js' }), null);
    assert.ok(validateJob({ code: '', language: 'js' }));
    assert.ok(validateJob({ code: 'x', language: 'invalid' }));
    assert.ok(validateJob({ code: 'x', language: 'js', input: 'x'.repeat(65537) }));
});

test('compiler service requires its credential and explicit execution opt-in', () => {
    const oldToken = process.env.COMPILER_SERVICE_TOKEN;
    const oldFlag = process.env.ALLOW_TRUSTED_CODE_EXECUTION;
    const call = token => {
        let status = 200;
        requireCompilerAccess({ get: () => token }, { status(n) { status = n; return this; }, json() {} }, () => {});
        return status;
    };
    try {
        delete process.env.ALLOW_TRUSTED_CODE_EXECUTION;
        assert.equal(call(''), 503);
        process.env.ALLOW_TRUSTED_CODE_EXECUTION = 'true';
        process.env.COMPILER_SERVICE_TOKEN = 'a'.repeat(32);
        assert.equal(call('b'.repeat(32)), 401);
        assert.equal(call('a'.repeat(32)), 200);
    } finally {
        if (oldToken === undefined) delete process.env.COMPILER_SERVICE_TOKEN; else process.env.COMPILER_SERVICE_TOKEN = oldToken;
        if (oldFlag === undefined) delete process.env.ALLOW_TRUSTED_CODE_EXECUTION; else process.env.ALLOW_TRUSTED_CODE_EXECUTION = oldFlag;
    }
});
