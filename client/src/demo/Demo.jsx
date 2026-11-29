import { useState } from 'react';
import { problems, parseInput, grade } from './judge.js';

export default function Demo() {
    const [selected, setSelected] = useState(0);
    const [choice, setChoice] = useState(0);
    const [input, setInput] = useState(JSON.stringify(problems[0].examples[0]));
    const [rows, setRows] = useState([]);
    const [error, setError] = useState('');
    const [history, setHistory] = useState([]);
    const problem = problems[selected];
    const solution = problem.solutions[choice];
    const button = 'rounded-lg px-4 py-2 font-semibold border border-slate-300 hover:bg-slate-100';
    function select(i) {
        setSelected(i); setChoice(0); setInput(JSON.stringify(problems[i].examples[0])); setRows([]); setError('');
    }
    function run(all) {
        try {
            const results = grade(problem, solution, all ? problem.examples : [parseInput(input, problem)]);
            setRows(results); setError('');
            if (all) setHistory(h => [{ title: problem.title, solution: solution.label, passed: results.filter(x=>x.passed).length, total: results.length }, ...h].slice(0,10));
        } catch (e) { setError(e.message); setRows([]); }
    }
    return <main className="min-h-screen bg-slate-50 text-slate-900">
        <header className="border-b bg-white"><div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap gap-3 justify-between items-center"><h1 className="text-2xl font-bold">Code<span className="text-red-600">Arena</span></h1><a className="text-sm underline" href="https://github.com/Rajneesh180/Premium-Online-Judge">Source repository</a></div></header>
        <div className="max-w-6xl mx-auto px-6 py-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-red-700">Interactive portfolio demo</p>
            <h2 className="text-3xl font-bold mt-2">Practice, evaluate, compare.</h2>
            <p className="mt-3 text-slate-600 max-w-3xl">Explore example problems, run predefined implementations against custom inputs, and inspect real calculated verdicts. This browser-only demo does not execute arbitrary user code, create accounts or connect to the MERN backend.</p>
            <div className="mt-7 grid gap-6 lg:grid-cols-3">
                <aside className="bg-white rounded-xl border p-5"><h3 className="font-bold mb-3">Problems</h3>{problems.map((p,i)=><button key={p.id} onClick={()=>select(i)} className={'text-left w-full p-3 rounded-lg border mb-2 '+(i===selected?'border-red-500 bg-red-50':'border-slate-200')}><div className="font-semibold">{p.title}</div><div className="text-xs text-slate-500 mt-1">{p.difficulty}</div></button>)}<h3 className="font-bold mt-6 mb-2">Session history</h3>{history.length===0?<p className="text-sm text-slate-500">Submit a sample to see results.</p>:history.map((h,i)=><div key={i} className="border-t py-2 text-sm"><strong>{h.passed===h.total?'Accepted':'Wrong answer'}</strong> · {h.passed}/{h.total}<p>{h.title} — {h.solution}</p></div>)}</aside>
                <section className="lg:col-span-2 bg-white rounded-xl border p-5"><h3 className="text-xl font-bold">{problem.title}</h3><p className="my-3 text-slate-600">{problem.description}</p><label className="block text-sm font-semibold mb-2" htmlFor="solution">Sample implementation</label><select id="solution" value={choice} onChange={e=>{setChoice(Number(e.target.value));setRows([]);}} className="w-full rounded-lg border p-2">{problem.solutions.map((s,i)=><option key={s.label} value={i}>{s.label}</option>)}</select><pre className="mt-3 bg-slate-900 text-slate-100 rounded-lg p-4 overflow-auto text-sm">{solution.code}</pre><label htmlFor="input" className="block mt-4 mb-2 text-sm font-semibold">Custom input (JSON array)</label><input id="input" className="w-full rounded-lg border p-3 font-mono" value={input} onChange={e=>setInput(e.target.value)} maxLength={4096}/><div className="mt-3 flex gap-2 flex-wrap"><button className={button} onClick={()=>run(false)}>Run input</button><button className="rounded-lg px-4 py-2 font-semibold bg-red-600 text-white hover:bg-red-700" onClick={()=>run(true)}>Submit sample</button></div>{error&&<p role="alert" className="text-red-700 mt-3">{error}</p>}{rows.length>0&&<div className="mt-5 overflow-x-auto"><h4 className="font-semibold mb-2">{rows.filter(x=>x.passed).length}/{rows.length} tests passed</h4><table className="w-full text-sm text-left"><thead><tr className="border-b"><th>Input</th><th>Expected</th><th>Actual</th><th>Verdict</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i} className="border-b"><td className="py-2 font-mono">{JSON.stringify(r.input)}</td><td>{r.expected}</td><td>{r.actual}</td><td className={r.passed?'text-green-700':'text-red-700'}>{r.passed?'Pass':'Fail'}</td></tr>)}</tbody></table></div>}</section>
            </div>
            <section className="mt-8 rounded-xl border bg-white p-5"><h3 className="font-bold">Full-stack architecture</h3><p className="mt-2 text-sm text-slate-600">The repository implements a React client, Express API, MongoDB persistence, separate BullMQ run and submission queues, and an S3-backed grading pipeline. The public demo intentionally uses only predefined browser-side functions; arbitrary code execution remains restricted to trusted local environments.</p></section>
        </div>
    </main>;
}
