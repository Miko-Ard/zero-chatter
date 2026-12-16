#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const RBX_BENCH_ROOT = 'D:\\antigravity-bench\\roblox';
const MODEL = 'gemini-4-hydrogen-medium';
const EFFORT = 'medium';
const RESULTS_CSV = path.join(REPO_ROOT, 'benchmarks', 'roblox-results.csv');
const RAW_LOGS_DIR = path.join(REPO_ROOT, 'benchmarks', 'raw-logs');
const PROMPT_FILES = {
  'RBX-T1': path.join(REPO_ROOT, 'benchmarks', 'tasks', 'RBX-T1-magma-ifrit.md'),
  'RBX-T2': path.join(REPO_ROOT, 'benchmarks', 'tasks', 'RBX-T2-lucky-card-feature.md'),
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      args[token.slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

function extractPrompt(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const match = content.match(/```text\r?\n([\s\S]*?)\r?\n```/);
  if (!match) throw new Error(`No \`\`\`text prompt block in ${filePath}`);
  return match[1].trim();
}

function csvEscape(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function checkReceiptCompliance(responseText, expName) {
  if (expName === 'rbx-exp-1-baseline') return 'N/A';
  const text = responseText || '';
  const hasAll =
    /STATUS:\s*(DONE|PARTIAL|BLOCKED|NOT VERIFIED)/.test(text) &&
    /CHANGED:/.test(text) &&
    /VERIFY:/.test(text) &&
    /RISK:/.test(text);
  return hasAll ? 'true' : 'false';
}

function runSession(expName, taskId, rep) {
  const promptFile = PROMPT_FILES[taskId];
  if (!promptFile) throw new Error(`Unknown taskId: ${taskId}`);
  const expDir = path.join(RBX_BENCH_ROOT, expName);
  const runId = `${expName}_${taskId}_r${rep}`;
  const timestamp = new Date().toISOString();
  const prompt = extractPrompt(promptFile);

  console.log(`[RUN] ${runId} | dir=${expDir} | model=${MODEL} | effort=${EFFORT}`);
  const proc = spawnSync(
    'agy',
    ['-p', prompt, '--model', MODEL, '--effort', EFFORT, '--mode', 'auto', '--dangerously-skip-permissions', '--output-format', 'json'],
    { cwd: expDir, shell: false, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
  );

  if (proc.error) throw proc.error;

  const rawStdout = (proc.stdout || '').trim();
  const jsonLine = rawStdout
    .split(/\r?\n/)
    .reverse()
    .find((line) => line.trim().startsWith('{') && line.trim().endsWith('}'));

  if (!jsonLine) {
    throw new Error(`No JSON output (exit=${proc.status}).\nSTDOUT:\n${rawStdout}\nSTDERR:\n${proc.stderr}`);
  }

  const parsed = JSON.parse(jsonLine);
  const usage = parsed.usage || {};

  fs.mkdirSync(RAW_LOGS_DIR, { recursive: true });
  fs.writeFileSync(path.join(RAW_LOGS_DIR, `${runId}.json`), JSON.stringify(parsed, null, 2), 'utf8');

  const row = [
    runId,
    timestamp,
    expName,
    MODEL,
    'true',
    taskId,
    rep,
    usage.input_tokens ?? 0,
    usage.cache_read_tokens ?? 0,
    usage.output_tokens ?? 0,
    usage.thinking_tokens ?? 'N/A',
    usage.total_tokens ?? 0,
    'PENDING_AUDIT',
    parsed.duration_seconds ? Number(parsed.duration_seconds).toFixed(2) : '0',
    'PENDING',
    'PENDING_AUDIT',
    'PENDING_VISUAL',
    checkReceiptCompliance(parsed.response, expName),
    `conv=${parsed.conversation_id}; turns=${parsed.num_turns}`,
  ]
    .map(csvEscape)
    .join(',') + '\n';

  fs.appendFileSync(RESULTS_CSV, row, 'utf8');
  console.log(
    `[DONE] ${runId} | in=${usage.input_tokens} cache=${usage.cache_read_tokens} out=${usage.output_tokens} think=${usage.thinking_tokens} | ${Number(parsed.duration_seconds).toFixed(2)}s`
  );
}

const args = parseArgs(process.argv.slice(2));
const taskId = args.task || 'RBX-T1';
if (!args.exp || !args.rep) {
  console.error('Usage: node tools/run-roblox-benchmark.mjs --exp <rbx-exp-1-baseline|rbx-exp-2-rules|rbx-exp-3-rules-obsidian> --task <RBX-T1|RBX-T2> --rep <1|2|3>');
  process.exit(1);
}
runSession(args.exp, taskId, Number(args.rep));
