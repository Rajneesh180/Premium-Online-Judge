import Problem from '../models/Problems.js';
import { finalizeVerdict } from './finalizeVerdict.js';
import { executeCode, generateFile, generateInputFile } from './runcode.js';
import { getTestCasesFromS3, compareOutputs } from './testcasehandler.js';

export async function evaluateSubmission(problemId, userCode, language, submissionId, rootDir) {
    const problem = await Problem.findById(problemId);
    if (!problem?.testCasesInputKey || !problem.testCasesOutputKey) {
        throw new Error('Problem test fixtures are missing');
    }
    const { testCases, expectedOutputs } = await getTestCasesFromS3(
        problem.testCasesInputKey, problem.testCasesOutputKey
    );
    const total = problem.testCaseCount;
    if (!Number.isInteger(total) || total < 1 || testCases.length !== total || expectedOutputs.length !== total) {
        throw new Error('Inconsistent test fixture counts');
    }
    const filepath = await generateFile(rootDir, language, userCode);
    let passed = 0;
    let runtime = 0;
    let error = '';
    for (let i = 0; i < total; i++) {
        const input = await generateInputFile(rootDir, testCases[i]);
        const result = await executeCode(rootDir, filepath, language, input, true);
        runtime = Math.max(runtime, Number.parseFloat(result.runtime) || 0);
        if (result.error || !compareOutputs(result.stdout, expectedOutputs[i])) {
            error = result.error ?? '';
            break;
        }
        passed++;
    }
    const accepted = passed === total;
    await finalizeVerdict(submissionId, { accepted, passed, runtime, error });
    return { allPassed: accepted, totalTestCasesPassed: passed, totalTestCases: total };
}
