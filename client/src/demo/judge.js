export const problems = [
    { id: 'sum', title: 'Sum of two integers', difficulty: 'Easy', description: 'Given two integers a and b, return their sum.', examples: [[2, 3], [-4, 7], [0, 0]], reference: ([a,b]) => a+b,
      solutions: [{ label: 'Addition', code: 'function solve([a, b]) { return a + b; }', run: ([a,b]) => a+b }, { label: 'Subtraction', code: 'function solve([a, b]) { return a - b; }', run: ([a,b]) => a-b }] },
    { id: 'max', title: 'Maximum subarray', difficulty: 'Medium', description: 'Find the largest sum of a non-empty contiguous subarray.', examples: [[-2,1,-3,4,-1,2,1,-5,4], [-5,-2,-9], [1,2,3]], reference: a => { let best=a[0], current=a[0]; for(const x of a.slice(1)){current=Math.max(x,current+x);best=Math.max(best,current);} return best; },
      solutions: [{ label: "Kadane's algorithm", code: 'function solve(a) {\n  let best = a[0], current = a[0];\n  for (const x of a.slice(1)) {\n    current = Math.max(x, current + x);\n    best = Math.max(best, current);\n  }\n  return best;\n}', run: a => { let best=a[0], current=a[0]; for(const x of a.slice(1)){current=Math.max(x,current+x);best=Math.max(best,current);} return best; } }, { label: 'Sum all elements', code: 'function solve(a) { return a.reduce((s, x) => s + x, 0); }', run: a => a.reduce((s,x)=>s+x,0) }] }
];

export function parseInput(value, problem) {
    if (typeof value !== 'string' || value.length > 4096) throw new Error('Input is too large');
    const input = JSON.parse(value);
    if (!Array.isArray(input) || !input.length || input.length > 100 || input.some(x => !Number.isSafeInteger(x) || Math.abs(x)>1e6) || (problem.id==='sum' && input.length!==2)) throw new Error('Enter a valid JSON array of integers');
    return input;
}

export function grade(problem, solution, inputs = problem.examples) {
    return inputs.map(input => {
        const actual = solution.run(input);
        const expected = problem.reference(input);
        return { input, actual, expected, passed: actual===expected };
    });
}
