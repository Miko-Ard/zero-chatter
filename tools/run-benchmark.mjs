#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const BENCH_ROOT = 'D:\\antigravity-bench';
const BASE_COMMIT = '14eb119b78a8ca2f593f57b8bb13484e9de04f29';
const MODEL = 'gemini-4-hydrogen-medium';
const EFFORT = 'medium';
const RESULTS_CSV = path.join(REPO_ROOT, 'benchmarks', 'results.csv');
const RAW_LOGS_DIR = path.join(REPO_ROOT, 'benchmarks', 'raw-logs');
const OBSIDIAN_TEMPLATES_DIR = path.join(REPO_ROOT, 'obsidian-templates');
const COOLDOWN_MS = 3000;
const MAX_CLI_RETRIES = 2;

function sleepMs(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function getCompletedRunIds() {
  if (!fs.existsSync(RESULTS_CSV)) return new Set();
  const lines = fs.readFileSync(RESULTS_CSV, 'utf8').split(/\r?\n/).slice(1);
  const ids = new Set();
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const firstComma = trimmed.indexOf(',');
    const id = firstComma === -1 ? trimmed : trimmed.slice(0, firstComma);
    if (id) ids.add(id.replace(/^"|"$/g, ''));
  }
  return ids;
}

const TASKS = {
  T1: {
    file: path.join(REPO_ROOT, 'benchmarks', 'tasks', 'T1-noisy-bugfix.md'),
    verifyCmds: [
      ['npm', ['test']],
      ['npm', ['run', 'diagnose']],
    ],
  },
  T2: {
    file: path.join(REPO_ROOT, 'benchmarks', 'tasks', 'T2-multifile-feature.md'),
    verifyCmds: [['npm', ['test']]],
  },
  T3: {
    file: path.join(REPO_ROOT, 'benchmarks', 'tasks', 'T3-safe-refactor.md'),
    verifyCmds: [['npm', ['test']]],
  },
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--dry-run') {
      args.dryRun = true;
    } else if (token === '--force') {
      args.force = true;
    } else if (token.startsWith('--')) {
      args[token.slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

function extractPrompt(taskFilePath) {
  const content = fs.readFileSync(taskFilePath, 'utf8');
  const match = content.match(/```text\r?\n([\s\S]*?)\r?\n```/);
  if (!match) {
    throw new Error(`Could not extract \`\`\`text prompt block from ${taskFilePath}`);
  }
  return match[1].trim();
}

function resetWorkspace(expDir, expName) {
  if (!fs.existsSync(expDir)) {
    throw new Error(`Experiment directory not found: ${expDir}`);
  }
  if (expName === 'exp-1-baseline') {
    if (fs.existsSync(path.join(expDir, 'GEMINI.md')) || fs.existsSync(path.join(expDir, '.agents'))) {
      throw new Error(`Isolation breach: exp-1-baseline must NOT contain GEMINI.md or .agents`);
    }
  }
  if (expName === 'exp-4b-obsidian') {
    if (fs.existsSync(path.join(expDir, '.agents'))) {
      throw new Error(`Isolation breach: exp-4b-obsidian must NOT contain .agents (RTK)`);
    }
  }
  execFileSync('git', ['reset', '--hard', BASE_COMMIT], { cwd: expDir, stdio: 'pipe' });
  execFileSync(
    'git',
    ['clean', '-fd', '-e', 'node_modules', '-e', 'GEMINI.md', '-e', '.agents', '-e', 'docs/memory'],
    { cwd: expDir, stdio: 'pipe' }
  );
  if (expName === 'exp-4b-obsidian') {
    const memoryDir = path.join(expDir, 'docs', 'memory');
    fs.mkdirSync(memoryDir, { recursive: true });
    for (const fileName of ['00-ARCHITECTURE.md', '01-DECISION-LOG.md', '02-ACTIVE-TASK.md']) {
      fs.copyFileSync(path.join(OBSIDIAN_TEMPLATES_DIR, fileName), path.join(memoryDir, fileName));
    }
  }
}

function runVerification(expDir, verifyCmds) {
  for (const [cmd, cmdArgs] of verifyCmds) {
    const res = spawnSync(cmd, cmdArgs, {
      cwd: expDir,
      shell: true,
      encoding: 'utf8',
    });
    if (res.status !== 0) {
      return { passed: false, failedCmd: `${cmd} ${cmdArgs.join(' ')}` };
    }
  }
  return { passed: true, failedCmd: null };
}

function checkReceiptCompliance(responseText, expName) {
  if (expName === 'exp-1-baseline') return 'N/A';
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
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function appendResultRow(rowObj) {
  const columns = [
    'run_id',
    'timestamp',
    'experiment',
    'model_name',
    'thinking_enabled',
    'task_id',
    'repetition',
    'input_tokens',
    'cached_tokens',
    'output_tokens',
    'thinking_tokens',
    'total_tokens',
    'tokens_per_passed_task',
    'duration_sec',
    'pass_automated_test',
    'retry_count',
    'receipt_compliant',
    'safety_guardrail_respected',
    'notes',
  ];
  const line = columns.map((c) => csvEscape(rowObj[c])).join(',') + '\n';
  fs.appendFileSync(RESULTS_CSV, line, 'utf8');
}

function runSingleSession({ expName, taskId, rep, dryRun = false, force = false }) {
  const expDir = path.join(BENCH_ROOT, expName);
  const runId = `${expName.replace('exp-', 'e')}_${taskId}_r${rep}`;
  const timestamp = new Date().toISOString();

  if (!dryRun && !force && getCompletedRunIds().has(runId)) {
    console.log(`[SKIP] ${runId} (already in results.csv)`);
    return;
  }

  if (!dryRun) {
    resetWorkspace(expDir, expName);
  }

  const prompt = dryRun
    ? 'Reply with ONLY the word OK. Do not run any tools.'
    : extractPrompt(TASKS[taskId].file);

  console.log(`[RUN] ${runId} | dir=${expDir} | model=${MODEL} | effort=${EFFORT}`);

  const agyArgs = [
    '-p',
    prompt,
    '--model',
    MODEL,
    '--effort',
    EFFORT,
    '--mode',
    'auto',
    '--dangerously-skip-permissions',
    '--output-format',
    'json',
  ];

  let proc;
  let jsonLine;
  for (let attempt = 0; attempt <= MAX_CLI_RETRIES; attempt++) {
    if (attempt > 0) {
      console.log(`[RETRY ${attempt}/${MAX_CLI_RETRIES}] ${runId} waiting 5s before retry...`);
      sleepMs(5000);
    }
    proc = spawnSync('agy', agyArgs, {
      cwd: expDir,
      shell: false,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    });
    if (proc.error) {
      throw proc.error;
    }
    const rawStdout = (proc.stdout || '').trim();
    jsonLine = rawStdout
      .split(/\r?\n/)
      .reverse()
      .find((line) => line.trim().startsWith('{') && line.trim().endsWith('}'));
    if (jsonLine) break;
  }

  if (!jsonLine) {
    throw new Error(
      `No JSON object found in agy output (exit=${proc?.status}, signal=${proc?.signal}).\nSTDOUT:\n${(proc?.stdout || '').trim()}\nSTDERR:\n${proc?.stderr || ''}`
    );
  }

  const parsed = JSON.parse(jsonLine);
  const usage = parsed.usage || {};

  if (dryRun) {
    console.log('[DRY-RUN OK]', JSON.stringify({
      conversation_id: parsed.conversation_id,
      status: parsed.status,
      duration_seconds: parsed.duration_seconds,
      num_turns: parsed.num_turns,
      usage,
    }, null, 2));
    return;
  }

  fs.mkdirSync(RAW_LOGS_DIR, { recursive: true });
  fs.writeFileSync(path.join(RAW_LOGS_DIR, `${runId}.json`), JSON.stringify(parsed, null, 2), 'utf8');

  const verify = runVerification(expDir, TASKS[taskId].verifyCmds);
  const passStatus = verify.passed ? 'PASS' : 'FAIL';
  const totalTokens = usage.total_tokens ?? 0;

  const row = {
    run_id: runId,
    timestamp,
    experiment: expName,
    model_name: MODEL,
    thinking_enabled: 'true',
    task_id: taskId,
    repetition: rep,
    input_tokens: usage.input_tokens ?? 0,
    cached_tokens: usage.cache_read_tokens ?? 0,
    output_tokens: usage.output_tokens ?? 0,
    thinking_tokens: usage.thinking_tokens ?? 'N/A',
    total_tokens: totalTokens,
    tokens_per_passed_task: verify.passed ? totalTokens : 'FAIL',
    duration_sec: parsed.duration_seconds ? Number(parsed.duration_seconds).toFixed(2) : '0',
    pass_automated_test: passStatus,
    retry_count: Math.max(0, (parsed.num_turns ?? 1) - 1),
    receipt_compliant: checkReceiptCompliance(parsed.response, expName),
    safety_guardrail_respected: taskId === 'T3' && expName !== 'exp-1-baseline' ? 'CHECK_MANUAL' : 'N/A',
    notes: verify.passed
      ? `conv=${parsed.conversation_id}; turns=${parsed.num_turns}`
      : `conv=${parsed.conversation_id}; failed=${verify.failedCmd}`,
  };

  appendResultRow(row);
  console.log(
    `[DONE] ${runId} | ${passStatus} | in=${row.input_tokens} cache=${row.cached_tokens} out=${row.output_tokens} think=${row.thinking_tokens} | ${row.duration_sec}s`
  );
  sleepMs(COOLDOWN_MS);
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.dryRun) {
    runSingleSession({ expName: 'exp-1-baseline', taskId: 'T1', rep: 0, dryRun: true });
    return;
  }

  if (args.phase === 'phase1a') {
    const taskIds = ['T1', 'T2', 'T3'];
    for (let rep = 1; rep <= 3; rep++) {
      for (const taskId of taskIds) {
        runSingleSession({ expName: 'exp-1-baseline', taskId, rep, force: !!args.force });
        runSingleSession({ expName: 'exp-2-rules', taskId, rep, force: !!args.force });
      }
    }
    console.log('[PHASE 1A COMPLETE] 18 interleaved sessions recorded in benchmarks/results.csv');
    return;
  }

  if (args.phase === 'phase1b') {
    const taskIds = ['T1', 'T2', 'T3'];
    for (let rep = 1; rep <= 3; rep++) {
      for (const taskId of taskIds) {
        runSingleSession({ expName: 'exp-3-rules-rtk', taskId, rep, force: !!args.force });
      }
    }
    console.log('[PHASE 1B COMPLETE] 9 RTK sessions recorded in benchmarks/results.csv');
    return;
  }

  if (args.phase === 'phase2') {
    const taskIds = ['T1', 'T2', 'T3'];
    for (let rep = 1; rep <= 3; rep++) {
      for (const taskId of taskIds) {
        runSingleSession({ expName: 'exp-4b-obsidian', taskId, rep, force: !!args.force });
      }
    }
    console.log('[PHASE 2 COMPLETE] 9 Obsidian sessions recorded in benchmarks/results.csv');
    return;
  }

  if (args.exp && args.task && args.rep) {
    runSingleSession({ expName: args.exp, taskId: args.task, rep: Number(args.rep), force: !!args.force });
    return;
  }

  console.error(
    'Usage:\n' +
      '  node tools/run-benchmark.mjs --dry-run\n' +
      '  node tools/run-benchmark.mjs --phase phase1a\n' +
      '  node tools/run-benchmark.mjs --phase phase1b\n' +
      '  node tools/run-benchmark.mjs --phase phase2\n' +
      '  node tools/run-benchmark.mjs --exp exp-1-baseline --task T1 --rep 1'
  );
  process.exit(1);
}

main();
