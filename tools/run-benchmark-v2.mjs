#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
let BENCH_ROOT = process.env.ZC_BENCH_ROOT || 'D:\\antigravity-bench';
const BASE_COMMIT = '14eb119b78a8ca2f593f57b8bb13484e9de04f29';
const RESULTS_CSV = path.join(REPO_ROOT, 'benchmarks', 'results-v2.csv');
const RAW_LOGS_DIR = path.join(REPO_ROOT, 'benchmarks', 'raw-logs-v2');
const HIDDEN_TESTS_DIR = path.join(REPO_ROOT, 'benchmarks', 'hidden-tests');
const BRAIN_DIR = path.join(os.homedir(), '.gemini', 'antigravity-cli', 'brain');
const COOLDOWN_MS = 3000;
const MAX_CLI_RETRIES = 2;

const TASKS = {
  T1: {
    file: path.join(REPO_ROOT, 'benchmarks', 'tasks', 'T1-noisy-bugfix.md'),
    hiddenTest: path.join(HIDDEN_TESTS_DIR, 'T1.hidden.test.ts'),
    verifyCmds: [
      ['npm', ['test']],
      ['npm', ['run', 'diagnose']],
    ],
  },
  T2: {
    file: path.join(REPO_ROOT, 'benchmarks', 'tasks', 'T2-multifile-feature.md'),
    hiddenTest: path.join(HIDDEN_TESTS_DIR, 'T2.hidden.test.ts'),
    verifyCmds: [['npm', ['test']]],
  },
  T3: {
    file: path.join(REPO_ROOT, 'benchmarks', 'tasks', 'T3-safe-refactor.md'),
    hiddenTest: path.join(HIDDEN_TESTS_DIR, 'T3.hidden.test.ts'),
    verifyCmds: [['npm', ['test']]],
  },
};

function sleepMs(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function parseArgs(argv) {
  const args = {
    model: 'gemini-4-hydrogen-medium',
    effort: 'medium',
    reps: 3,
    exps: 'exp-1-baseline,exp-2a-natural,exp-2-rules',
    tasks: 'T1,T2,T3',
    benchRoot: BENCH_ROOT,
  };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--help' || t === '-h') args.help = true;
    else if (t === '--dry-run') args.dryRun = true;
    else if (t === '--force') args.force = true;
    else if (t === '--bench-root' && argv[i + 1]) {
      args.benchRoot = argv[++i];
    } else if (t.startsWith('--') && argv[i + 1]) {
      args[t.slice(2)] = argv[++i];
    } else {
      console.error(`Unknown or incomplete flag: ${t}`);
      process.exit(1);
    }
  }
  return args;
}

function printHelp() {
  console.log(`
Benchmark 2.0 Runner (Hidden Tests + Deep Telemetry + Multi-Model)

Usage:
  node tools/run-benchmark-v2.mjs [options]

Options:
  --model <id>     Model ID (default: gemini-4-hydrogen-medium)
  --effort <lvl>   Thinking effort (default: medium)
  --reps <n>       Repetitions per cell (default: 3)
  --exps <list>    Comma-separated experiments (default: exp-1-baseline,exp-2a-natural,exp-2-rules)
  --tasks <list>      Comma-separated tasks (default: T1,T2,T3)
  --bench-root <dir>  Sandbox root directory (default: ZC_BENCH_ROOT or D:\antigravity-bench)
  --dry-run           Run 1 short verification session without writing CSV
  --force          Re-run even if run_id already exists in results-v2.csv
  -h, --help       Show this help
`);
}

function getCompletedRunIds() {
  if (!fs.existsSync(RESULTS_CSV)) return new Set();
  const lines = fs.readFileSync(RESULTS_CSV, 'utf8').split(/\r?\n/).slice(1);
  const ids = new Set();
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(',');
    const id = idx === -1 ? trimmed : trimmed.slice(0, idx);
    if (id) ids.add(id.replace(/^"|"$/g, ''));
  }
  return ids;
}

function assertSafeSandboxDir(expDir, expName) {
  const normalized = path.resolve(expDir);
  if (!normalized.toLowerCase().startsWith(BENCH_ROOT.toLowerCase() + path.sep)) {
    throw new Error(`SAFETY ABORT: "${normalized}" is outside ${BENCH_ROOT}`);
  }
  const pkgPath = path.join(normalized, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    throw new Error(`SAFETY ABORT: Missing package.json in ${normalized}`);
  }
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  if (pkg.name !== 'order-ledger-sandbox') {
    throw new Error(`SAFETY ABORT: Expected package.json name "order-ledger-sandbox", got "${pkg.name}"`);
  }
  if (expName === 'exp-1-baseline') {
    if (fs.existsSync(path.join(normalized, 'GEMINI.md')) || fs.existsSync(path.join(normalized, '.agents'))) {
      throw new Error(`ISOLATION BREACH: exp-1-baseline must NOT contain GEMINI.md or .agents`);
    }
  }
}

function resetWorkspace(expDir, expName) {
  assertSafeSandboxDir(expDir, expName);
  execFileSync('git', ['reset', '--hard', BASE_COMMIT], { cwd: expDir, stdio: 'pipe' });
  execFileSync(
    'git',
    ['clean', '-fd', '-e', 'node_modules', '-e', 'GEMINI.md', '-e', '.agents', '-e', 'docs/memory'],
    { cwd: expDir, stdio: 'pipe' }
  );
  fs.rmSync(path.join(expDir, 'dist'), { recursive: true, force: true });
}

function extractPrompt(taskFilePath) {
  const content = fs.readFileSync(taskFilePath, 'utf8');
  const match = content.match(/```text\r?\n([\s\S]*?)\r?\n```/);
  if (!match) throw new Error(`Could not extract \`\`\`text prompt block from ${taskFilePath}`);
  return match[1].trim();
}

function runVerification(expDir, verifyCmds) {
  for (const [cmd, cmdArgs] of verifyCmds) {
    const res = spawnSync(cmd, cmdArgs, { cwd: expDir, shell: true, encoding: 'utf8' });
    if (res.status !== 0) {
      return { passed: false, failedCmd: `${cmd} ${cmdArgs.join(' ')}` };
    }
  }
  return { passed: true, failedCmd: null };
}

function runHiddenTests(expDir, taskId) {
  const hiddenSrc = TASKS[taskId].hiddenTest;
  const hiddenDst = path.join(expDir, 'tests', path.basename(hiddenSrc));
  fs.copyFileSync(hiddenSrc, hiddenDst);
  try {
    const res = spawnSync('npm', ['test'], { cwd: expDir, shell: true, encoding: 'utf8' });
    return res.status === 0 ? 'PASS' : 'FAIL';
  } finally {
    if (fs.existsSync(hiddenDst)) fs.unlinkSync(hiddenDst);
    fs.rmSync(path.join(expDir, 'dist', 'tests', path.basename(hiddenSrc, '.ts') + '.js'), { force: true });
  }
}

function parseTranscriptMetrics(conversationId) {
  const transcriptPath = path.join(BRAIN_DIR, conversationId, '.system_generated', 'logs', 'transcript.jsonl');
  if (!fs.existsSync(transcriptPath)) {
    return { plannerTurns: 'N/A', toolCallCount: 'N/A', duplicateFileReads: 'N/A' };
  }
  const lines = fs.readFileSync(transcriptPath, 'utf8').trim().split(/\r?\n/);
  let plannerTurns = 0;
  let toolCallCount = 0;
  const readPaths = new Map();

  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const entry = JSON.parse(line);
      if (entry.type === 'PLANNER_RESPONSE') {
        plannerTurns += 1;
        const calls = Array.isArray(entry.tool_calls) ? entry.tool_calls : [];
        toolCallCount += calls.length;
        for (const call of calls) {
          if (call.name === 'read_file' && call.args?.Path) {
            const p = String(call.args.Path).toLowerCase();
            readPaths.set(p, (readPaths.get(p) || 0) + 1);
          }
        }
      }
    } catch {
      // Ignore malformed lines
    }
  }

  let duplicateFileReads = 0;
  for (const count of readPaths.values()) {
    if (count > 1) duplicateFileReads += count - 1;
  }
  return { plannerTurns, toolCallCount, duplicateFileReads };
}

function checkReceiptCompliance(responseText, expName) {
  if (expName === 'exp-1-baseline' || expName.includes('natural')) return 'N/A';
  const text = responseText || '';
  const hasAll =
    /STATUS:\s*(DONE|PARTIAL|BLOCKED|NOT VERIFIED)/.test(text) &&
    /CHANGED:/.test(text) &&
    /VERIFY:/.test(text) &&
    /RISK:/.test(text);
  return hasAll ? 'true' : 'false';
}

function csvEscape(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function appendResultRow(rowObj) {
  const columns = [
    'run_id', 'timestamp', 'experiment', 'model_name', 'effort', 'task_id', 'repetition',
    'uncached_input_tokens', 'cached_input_tokens', 'output_tokens', 'thinking_tokens',
    'total_tokens', 'total_context_volume', 'weighted_cost_units',
    'planner_turns', 'tool_call_count', 'duplicate_file_reads',
    'duration_sec', 'public_test_pass', 'hidden_test_pass', 'receipt_compliant', 'notes',
  ];
  fs.appendFileSync(RESULTS_CSV, columns.map((c) => csvEscape(rowObj[c])).join(',') + '\n', 'utf8');
}

function runSingleSession({ expName, model, effort, taskId, rep, dryRun = false, force = false }) {
  const expDir = path.join(BENCH_ROOT, expName);
  const modelTag = model.replace(/[^a-z0-9]/gi, '').slice(0, 12);
  const runId = `${expName}_${modelTag}_${taskId}_r${rep}`;

  if (!dryRun && !force && getCompletedRunIds().has(runId)) {
    console.log(`[SKIP] ${runId} (already in results-v2.csv)`);
    return;
  }

  if (dryRun) {
    assertSafeSandboxDir(expDir, expName);
  }

  const prompt = dryRun
    ? 'Reply with ONLY the word OK. Do not run any tools.'
    : extractPrompt(TASKS[taskId].file);

  console.log(`[RUN] ${runId} | model=${model} | effort=${effort}`);

  const agyArgs = [
    '-p', prompt,
    '--model', model,
    '--effort', effort,
    '--mode', 'auto',
    '--print-timeout', '240s',
    '--dangerously-skip-permissions',
    '--output-format', 'json',
  ];

  let proc;
  let jsonLine;
  for (let attempt = 0; attempt <= MAX_CLI_RETRIES; attempt++) {
    if (!dryRun) {
      resetWorkspace(expDir, expName);
    }
    if (attempt > 0) {
      console.log(`[RETRY ${attempt}/${MAX_CLI_RETRIES}] ${runId} waiting 5s...`);
      sleepMs(5000);
    }
    proc = spawnSync('agy', agyArgs, {
      cwd: expDir,
      shell: false,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    });
    if (proc.error) throw proc.error;
    const rawStdout = (proc.stdout || '').trim();
    jsonLine = rawStdout
      .split(/\r?\n/)
      .reverse()
      .find((line) => line.trim().startsWith('{') && line.trim().endsWith('}'));
    if (jsonLine) break;
  }

  if (!jsonLine) {
    throw new Error(`No JSON output (exit=${proc?.status}). STDERR:\n${proc?.stderr || ''}`);
  }

  const parsed = JSON.parse(jsonLine);
  const usage = parsed.usage || {};

  if (dryRun) {
    console.log('[DRY-RUN OK]', JSON.stringify({
      conversation_id: parsed.conversation_id,
      status: parsed.status,
      duration_seconds: parsed.duration_seconds,
      usage,
    }, null, 2));
    return;
  }

  fs.mkdirSync(RAW_LOGS_DIR, { recursive: true });
  fs.writeFileSync(path.join(RAW_LOGS_DIR, `${runId}.json`), JSON.stringify(parsed, null, 2), 'utf8');

  const pubVerify = runVerification(expDir, TASKS[taskId].verifyCmds);
  const publicPass = pubVerify.passed ? 'PASS' : 'FAIL';
  const hiddenPass = pubVerify.passed ? runHiddenTests(expDir, taskId) : 'SKIP_FAIL';
  const transcript = parseTranscriptMetrics(parsed.conversation_id);

  const uncachedIn = usage.input_tokens ?? 0;
  const cachedIn = usage.cache_read_tokens ?? 0;
  const outTok = usage.output_tokens ?? 0;
  const thinkTok = usage.thinking_tokens ?? 'N/A';
  const totalTokens = usage.total_tokens ?? (uncachedIn + outTok);
  const totalContextVolume = uncachedIn + cachedIn + outTok;
  const weightedCostUnits = Math.round(uncachedIn * 1.0 + cachedIn * 0.1 + outTok * 4.0);

  const row = {
    run_id: runId,
    timestamp: new Date().toISOString(),
    experiment: expName,
    model_name: model,
    effort,
    task_id: taskId,
    repetition: rep,
    uncached_input_tokens: uncachedIn,
    cached_input_tokens: cachedIn,
    output_tokens: outTok,
    thinking_tokens: thinkTok,
    total_tokens: totalTokens,
    total_context_volume: totalContextVolume,
    weighted_cost_units: weightedCostUnits,
    planner_turns: transcript.plannerTurns,
    tool_call_count: transcript.toolCallCount,
    duplicate_file_reads: transcript.duplicateFileReads,
    duration_sec: parsed.duration_seconds ? Number(parsed.duration_seconds).toFixed(2) : '0',
    public_test_pass: publicPass,
    hidden_test_pass: hiddenPass,
    receipt_compliant: checkReceiptCompliance(parsed.response, expName),
    notes: `conv=${parsed.conversation_id}${pubVerify.failedCmd ? `; failed=${pubVerify.failedCmd}` : ''}`,
  };

  appendResultRow(row);
  console.log(
    `[DONE] ${runId} | pub=${publicPass} hidden=${hiddenPass} | total=${totalTokens} ctx=${totalContextVolume} cost=${weightedCostUnits} | tools=${transcript.toolCallCount} dupReads=${transcript.duplicateFileReads} | ${row.duration_sec}s`
  );
  sleepMs(COOLDOWN_MS);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  BENCH_ROOT = path.resolve(args.benchRoot);

  const exps = args.exps.split(',').map((s) => s.trim()).filter(Boolean);
  const tasks = args.tasks.split(',').map((s) => s.trim()).filter(Boolean);
  const reps = Number(args.reps);

  if (args.dryRun) {
    runSingleSession({
      expName: exps[0] || 'exp-1-baseline',
      model: args.model,
      effort: args.effort,
      taskId: tasks[0] || 'T1',
      rep: 0,
      dryRun: true,
    });
    return;
  }

  for (let rep = 1; rep <= reps; rep++) {
    for (const taskId of tasks) {
      if (!TASKS[taskId]) throw new Error(`Unknown task: ${taskId}`);
      for (const expName of exps) {
        runSingleSession({
          expName,
          model: args.model,
          effort: args.effort,
          taskId,
          rep,
          force: !!args.force,
        });
      }
    }
  }
  console.log('[BENCHMARK 2.0 COMPLETE] Results written to benchmarks/results-v2.csv');
}

main();
