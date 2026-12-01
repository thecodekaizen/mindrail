import { intBetween, pick, shuffle } from '../../../lib/rng';

export interface ChoiceRound {
  prompt: string;
  /** shown in a monospace block */
  display?: string;
  options: string[];
  answer: number;
  explanation: string;
}

function withOptions(rand: () => number, correct: string, distractors: string[], n = 4): { options: string[]; answer: number } {
  const unique = [...new Set(distractors.filter((d) => d !== correct))];
  const options = shuffle(rand, [correct, ...shuffle(rand, unique).slice(0, n - 1)]);
  return { options, answer: options.indexOf(correct) };
}

// ---------- Complexity Race ----------

const COMPLEXITIES = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)'] as const;

const SNIPPETS: { code: string; answer: (typeof COMPLEXITIES)[number]; why: string }[] = [
  { code: 'function f(a) {\n  return a[a.length - 1];\n}', answer: 'O(1)', why: 'One index lookup, whatever the size of the array.' },
  { code: 'function f(n) {\n  let i = 1;\n  while (i < n) i *= 2;\n  return i;\n}', answer: 'O(log n)', why: 'i doubles each pass, so the loop runs about log₂ n times.' },
  { code: 'function f(a, x) {\n  let lo = 0, hi = a.length - 1;\n  while (lo <= hi) {\n    const m = (lo + hi) >> 1;\n    if (a[m] === x) return m;\n    if (a[m] < x) lo = m + 1; else hi = m - 1;\n  }\n  return -1;\n}', answer: 'O(log n)', why: 'Binary search halves the range every iteration.' },
  { code: 'function f(a) {\n  let s = 0;\n  for (const x of a) s += x;\n  return s;\n}', answer: 'O(n)', why: 'A single pass over the input.' },
  { code: 'function f(a) {\n  const seen = new Set();\n  for (const x of a) {\n    if (seen.has(x)) return true;\n    seen.add(x);\n  }\n  return false;\n}', answer: 'O(n)', why: 'One pass, and Set operations are O(1) on average.' },
  { code: 'function f(a) {\n  for (let i = 0; i < a.length; i++)\n    for (let j = i + 1; j < a.length; j++)\n      if (a[i] === a[j]) return true;\n  return false;\n}', answer: 'O(n²)', why: 'Compares every pair: n(n−1)/2 comparisons.' },
  { code: 'function f(a) {\n  return [...a].sort((x, y) => x - y);\n}', answer: 'O(n log n)', why: 'Comparison sorting needs Θ(n log n) comparisons in the worst case.' },
  { code: 'function f(n) {\n  if (n < 2) return n;\n  return f(n - 1) + f(n - 2);\n}', answer: 'O(2ⁿ)', why: 'Each call branches twice, with no memoization.' },
  { code: 'function f(n) {\n  for (let i = 0; i < n; i++)\n    for (let j = 1; j < n; j *= 2)\n      work();\n}', answer: 'O(n log n)', why: 'n outer iterations × log n inner iterations.' },
  { code: 'function f(a) {\n  for (let i = 0; i < 100; i++)\n    console.log(a[0]);\n}', answer: 'O(1)', why: '100 iterations no matter how large the input is. Constants drop out.' },
  { code: 'function f(a) {\n  let i = 0, j = a.length - 1;\n  while (i < j) {\n    [a[i], a[j]] = [a[j], a[i]];\n    i++; j--;\n  }\n}', answer: 'O(n)', why: 'Two pointers meet in the middle after n/2 swaps.' },
  { code: 'function f(n) {\n  for (let i = 0; i < n; i++)\n    for (let j = 0; j < i; j++)\n      work();\n}', answer: 'O(n²)', why: '0 + 1 + … + (n−1) = n(n−1)/2 iterations.' },
  { code: 'function f(a) {\n  if (a.length <= 1) return a;\n  const m = a.length >> 1;\n  return merge(f(a.slice(0, m)), f(a.slice(m)));\n}', answer: 'O(n log n)', why: 'Merge sort: log n levels, O(n) merging per level.' },
  { code: 'function f(set) {\n  if (!set.length) return [[]];\n  const rest = f(set.slice(1));\n  return [...rest, ...rest.map(s => [set[0], ...s])];\n}', answer: 'O(2ⁿ)', why: 'It produces every subset, and there are 2ⁿ of them.' },
  { code: 'function f(map, key) {\n  return map.get(key) ?? null;\n}', answer: 'O(1)', why: 'A hash map lookup is O(1) on average.' },
  { code: 'function f(n) {\n  let count = 0;\n  for (let i = n; i > 0; i = Math.floor(i / 3)) count++;\n  return count;\n}', answer: 'O(log n)', why: 'Dividing by 3 each time gives log₃ n steps, which is still O(log n).' },
];

export function complexityRounds(rand: () => number, rounds: number): ChoiceRound[] {
  return shuffle(rand, SNIPPETS)
    .slice(0, rounds)
    .map((s) => ({
      prompt: 'What is the time complexity?',
      display: s.code,
      ...withOptions(rand, s.answer, [...COMPLEXITIES]),
      explanation: s.why,
    }));
}

// ---------- Binary Sprint ----------

const bin = (n: number) => n.toString(2);
const hex = (n: number) => `0x${n.toString(16).toUpperCase()}`;

export function binaryRounds(rand: () => number, rounds: number): ChoiceRound[] {
  return Array.from({ length: rounds }, (_, i) => {
    const max = i < rounds / 2 ? 63 : 255;
    const n = intBetween(rand, 2, max);
    const nearby = [n ^ 1, n ^ 2, n ^ 4, n ^ 8, n ^ 16, n + 1, n - 1, n * 2].filter((x) => x >= 0 && x !== n);
    const kind = pick(rand, ['bin2dec', 'dec2bin', 'hex2dec', 'dec2hex'] as const);
    switch (kind) {
      case 'bin2dec':
        return { prompt: 'Binary → decimal', display: bin(n), ...withOptions(rand, String(n), nearby.map(String)), explanation: `${bin(n)}₂ = ${bitSum(n)} = ${n}` };
      case 'dec2bin':
        return { prompt: 'Decimal → binary', display: String(n), ...withOptions(rand, bin(n), nearby.map(bin)), explanation: `${n} = ${bitSum(n)} = ${bin(n)}₂` };
      case 'hex2dec':
        return { prompt: 'Hex → decimal', display: hex(n), ...withOptions(rand, String(n), nearby.map(String)), explanation: `${hex(n)} = ${n.toString(16).toUpperCase().split('').map((d, k, arr) => `${parseInt(d, 16)}×16^${arr.length - 1 - k}`).join(' + ')} = ${n}` };
      case 'dec2hex':
        return { prompt: 'Decimal → hex', display: String(n), ...withOptions(rand, hex(n), nearby.map(hex)), explanation: `${n} = ${Math.floor(n / 16)}×16 + ${n % 16} = ${hex(n)}` };
    }
  });
}

function bitSum(n: number): string {
  const parts: number[] = [];
  for (let b = 7; b >= 0; b--) if (n & (1 << b)) parts.push(1 << b);
  return parts.join(' + ');
}

// ---------- Pattern Lock ----------

type Seq = { terms: number[]; next: number; rule: string };

function sequenceKinds(rand: () => number): Seq[] {
  const a = intBetween(rand, 1, 9);
  const d = intBetween(rand, 2, 9);
  const r = intBetween(rand, 2, 3);
  const s = intBetween(rand, 0, 3);
  const f0 = intBetween(rand, 1, 4);
  const f1 = intBetween(rand, f0, 6);
  const gen = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));
  const fib = [f0, f1];
  while (fib.length < 7) fib.push(fib[fib.length - 1]! + fib[fib.length - 2]!);
  const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31];
  const p0 = intBetween(rand, 0, 4);
  const inc = intBetween(rand, 1, 3);
  return [
    { terms: gen(5, (i) => a + d * i), next: a + d * 5, rule: `Add ${d} each time.` },
    { terms: gen(5, (i) => a * r ** i), next: a * r ** 5, rule: `Multiply by ${r} each time.` },
    { terms: gen(5, (i) => (i + 1 + s) ** 2), next: (6 + s) ** 2, rule: `Perfect squares: ${1 + s}², ${2 + s}², …` },
    { terms: fib.slice(0, 6), next: fib[6]!, rule: 'Each term is the sum of the two before it.' },
    { terms: primes.slice(p0, p0 + 5), next: primes[p0 + 5]!, rule: 'Consecutive primes.' },
    { terms: gen(5, (i) => ((i + 1) * (i + 2)) / 2), next: (6 * 7) / 2, rule: 'Triangular numbers: add 2, 3, 4, 5, …' },
    { terms: gen(5, (i) => 2 ** (i + 1) - 1), next: 2 ** 6 - 1, rule: 'Powers of two minus one: 2ⁿ − 1.' },
    { terms: gen(6, (i) => (i % 2 === 0 ? a + (i / 2) * d : a * 10 + ((i - 1) / 2) * d)), next: a + 3 * d, rule: `Two interleaved sequences, each adding ${d}.` },
    { terms: gen(5, (i) => a + (inc * i * (i + 1)) / 2), next: a + (inc * 5 * 6) / 2, rule: `The gaps grow by ${inc}: +${inc}, +${2 * inc}, +${3 * inc}, …` },
  ];
}

export function patternRounds(rand: () => number, rounds: number): ChoiceRound[] {
  return shuffle(rand, sequenceKinds(rand))
    .slice(0, rounds)
    .map((s) => {
      const distract = [s.next + 1, s.next - 1, s.next + 2, s.next * 2, s.next - 2, s.next + (s.terms[1]! - s.terms[0]!)].filter((x) => x > 0);
      return { prompt: 'What comes next?', display: `${s.terms.join(', ')}, ?`, ...withOptions(rand, String(s.next), distract.map(String)), explanation: s.rule };
    });
}

// ---------- Memory Grid ----------

export function memorySequence(rand: () => number, length: number, cells = 16): number[] {
  const out: number[] = [];
  while (out.length < length) {
    const c = intBetween(rand, 0, cells - 1);
    if (c !== out[out.length - 1]) out.push(c);
  }
  return out;
}
