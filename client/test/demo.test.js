import test from 'node:test';
import assert from 'node:assert/strict';
import { problems, parseInput, grade } from '../src/demo/judge.js';

test('reference samples pass and flawed implementations fail', () => {
    for (const p of problems) {
        assert.ok(grade(p,p.solutions[0]).every(r=>r.passed));
        assert.ok(grade(p,p.solutions[1]).some(r=>!r.passed));
    }
});
test('custom inputs are validated and evaluated', () => {
    assert.equal(grade(problems[0], problems[0].solutions[0], [parseInput('[5,-2]',problems[0])])[0].actual,3);
    assert.throws(()=>parseInput('[1]',problems[0]));
    assert.throws(()=>parseInput('["x",2]',problems[0]));
});
