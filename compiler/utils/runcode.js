import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

const languages = new Set(['c', 'cpp', 'py', 'js', 'java']);
const OUTPUT_LIMIT = 1024 * 1024;
const RUN_TIMEOUT = 3000;
const COMPILE_TIMEOUT = 10000;

export async function generateFile(rootDir, language, code) {
    if (!languages.has(language)) throw new Error('Unsupported language');
    if (typeof code !== 'string' || !code.trim() || Buffer.byteLength(code) > 65536) {
        throw new Error('Invalid source code');
    }
    const filename = path.join(rootDir, randomUUID() + '.' + language);
    await writeFile(filename, code, { flag: 'wx', mode: 0o600 });
    return filename;
}

export async function generateInputFile(rootDir, input = '') {
    if (typeof input !== 'string' || Buffer.byteLength(input) > OUTPUT_LIMIT) {
        throw new Error('Invalid program input');
    }
    const filename = path.join(rootDir, randomUUID() + '.txt');
    await writeFile(filename, input, { flag: 'wx', mode: 0o600 });
    return filename;
}

export function runProcess(command, args, { cwd, input = '', timeout = RUN_TIMEOUT } = {}) {
    return new Promise((resolve, reject) => {
        const started = performance.now();
        const group = process.platform !== 'win32';
        const child = spawn(command, args, {
            cwd, shell: false, detached: group,
            env: { PATH: process.env.PATH, HOME: cwd, LANG: 'C.UTF-8', TMPDIR: cwd },
            stdio: ['pipe', 'pipe', 'pipe']
        });
        let bytes = 0;
        let failure;
        const stdout = [];
        const stderr = [];

        const stop = () => {
            if (!child.pid) return;
            try {
                if (group) process.kill(-child.pid, 'SIGKILL');
                else child.kill('SIGKILL');
            } catch (error) {
                if (error.code !== 'ESRCH') child.kill('SIGKILL');
            }
        };
        const collect = target => chunk => {
            if (failure) return;
            bytes += chunk.length;
            if (bytes > OUTPUT_LIMIT) {
                failure = 'OUTPUT_LIMIT';
                stop();
                return;
            }
            target.push(chunk);
        };
        const timer = setTimeout(() => {
            failure ||= 'TIMEOUT';
            stop();
        }, timeout);

        child.stdout.on('data', collect(stdout));
        child.stderr.on('data', collect(stderr));
        child.stdin.on('error', () => {});
        child.once('error', error => {
            clearTimeout(timer);
            stop();
            reject(error);
        });
        child.once('close', (code, signal) => {
            clearTimeout(timer);
            stop();
            resolve({
                code, signal, failure,
                stdout: Buffer.concat(stdout).toString('utf8'),
                stderr: Buffer.concat(stderr).toString('utf8'),
                runtime: performance.now() - started
            });
        });
        child.stdin.end(input);
    });
}

export async function executeCode(rootDir, filepath, language, inputfilePath, isSubmission = false) {
    if (process.env.ALLOW_TRUSTED_CODE_EXECUTION !== 'true') {
        throw new Error('Local execution is disabled');
    }
    if (!languages.has(language)) return { error: 'Unsupported language', runtime: '0.00ms' };
    const file = path.resolve(filepath);
    const cwd = path.resolve(rootDir);
    if (path.dirname(file) !== cwd || path.extname(file) !== '.' + language) {
        throw new Error('Invalid execution path');
    }
    const binary = file + '.out';
    const programs = {
        c: [binary, []],
        cpp: [binary, []],
        py: ['python3', [file]],
        js: [process.execPath, [file]],
        java: ['java', [file]]
    };
    if (language === 'c' || language === 'cpp') {
        const compiled = await runProcess(language === 'c' ? 'gcc' : 'g++', [file, '-o', binary], { cwd, timeout: COMPILE_TIMEOUT });
        if (compiled.failure || compiled.code !== 0) {
            return { error: 'Compilation failed', runtime: '0.00ms', ole: compiled.failure === 'OUTPUT_LIMIT' };
        }
    }
    const input = inputfilePath ? await readFile(inputfilePath) : '';
    const [command, args] = programs[language];
    const result = await runProcess(command, args, { cwd, input });
    const runtime = result.runtime.toFixed(2) + 'ms';
    if (result.failure === 'OUTPUT_LIMIT') return { error: 'Output Buffer Limit Exceeded', ole: true, tle: false, runtime };
    if (result.failure === 'TIMEOUT') return { error: isSubmission ? 'Time Limit Exceeded' : 'Execution Timed Out', tle: isSubmission, runtime };
    if (result.code !== 0) return { error: 'Runtime Error', runtime };
    return { stdout: result.stdout, stderr: result.stderr, runtime };
}
