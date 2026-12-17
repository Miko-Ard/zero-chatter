import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BIN = path.resolve(__dirname, '..', 'bin', 'zero-chatter.mjs');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'zero-chatter-test-'));
}

function runCli(args, expectError = false) {
  try {
    const stdout = execFileSync(process.execPath, [BIN, ...args], {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    if (expectError) {
      assert.fail(`Expected CLI to fail for args: ${args.join(' ')}`);
    }
    return { status: 0, stdout, stderr: '' };
  } catch (err) {
    if (!expectError) {
      throw new Error(`CLI failed unexpectedly: ${err.stderr || err.message}`);
    }
    return {
      status: err.status ?? 1,
      stdout: err.stdout?.toString('utf8') ?? '',
      stderr: err.stderr?.toString('utf8') ?? '',
    };
  }
}

test('1. Fresh install creates managed block in natural mode', () => {
  const dir = makeTempDir();
  try {
    runCli(['--agent', 'antigravity', '--mode', 'natural', '--dir', dir]);
    const content = fs.readFileSync(path.join(dir, 'GEMINI.md'), 'utf8');
    assert.match(content, /<!-- zero-chatter:start -->/);
    assert.match(content, /<!-- zero-chatter:end -->/);
    assert.match(content, /Natural Token-Slim Rules/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('2. Re-install switches mode in-place without duplicating managed blocks', () => {
  const dir = makeTempDir();
  try {
    runCli(['--agent', 'antigravity', '--mode', 'natural', '--dir', dir]);
    runCli(['--agent', 'antigravity', '--mode', 'ultra-slim', '--dir', dir]);
    const content = fs.readFileSync(path.join(dir, 'GEMINI.md'), 'utf8');
    const starts = content.match(/<!-- zero-chatter:start -->/g) || [];
    const ends = content.match(/<!-- zero-chatter:end -->/g) || [];
    assert.equal(starts.length, 1);
    assert.equal(ends.length, 1);
    assert.match(content, /Adaptive Output Modes/);
    assert.doesNotMatch(content, /Natural Token-Slim Rules/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('3. --force on unmanaged file creates .bak backup before overwriting', () => {
  const dir = makeTempDir();
  try {
    const geminiPath = path.join(dir, 'GEMINI.md');
    fs.writeFileSync(geminiPath, '# My custom team rules\nDo not lose this.\n', 'utf8');

    // Without --force in non-TTY, it should refuse and exit non-zero
    const failRes = runCli(['--agent', 'antigravity', '--dir', dir], true);
    assert.notEqual(failRes.status, 0);

    // With --force, it backs up to .bak and installs managed block
    runCli(['--agent', 'antigravity', '--force', '--dir', dir]);
    const backup = fs.readFileSync(`${geminiPath}.bak`, 'utf8');
    assert.equal(backup, '# My custom team rules\nDo not lose this.\n');
    const updated = fs.readFileSync(geminiPath, 'utf8');
    assert.match(updated, /<!-- zero-chatter:start -->/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('4. --memory protects user edits on --force and requires --force-memory to overwrite', () => {
  const dir = makeTempDir();
  try {
    runCli(['--agent', 'antigravity', '--memory', '--dir', dir]);
    const archPath = path.join(dir, 'docs', 'memory', '00-ARCHITECTURE.md');
    assert.equal(fs.existsSync(archPath), true);

    // Simulate user editing their architecture doc
    fs.writeFileSync(archPath, '# Custom Architecture Notes\nImportant domain info.\n', 'utf8');

    // Re-running with --force must preserve user memory files
    runCli(['--agent', 'antigravity', '--memory', '--force', '--dir', dir]);
    assert.equal(fs.readFileSync(archPath, 'utf8'), '# Custom Architecture Notes\nImportant domain info.\n');

    // Running with --force-memory backs up to .bak and overwrites
    runCli(['--agent', 'antigravity', '--memory', '--force-memory', '--dir', dir]);
    assert.equal(fs.readFileSync(`${archPath}.bak`, 'utf8'), '# Custom Architecture Notes\nImportant domain info.\n');
    assert.notEqual(fs.readFileSync(archPath, 'utf8'), '# Custom Architecture Notes\nImportant domain info.\n');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('5. Cursor target creates .cursor/rules/zero-chatter.mdc with frontmatter', () => {
  const dir = makeTempDir();
  try {
    runCli(['--agent', 'cursor', '--dir', dir]);
    const mdcPath = path.join(dir, '.cursor', 'rules', 'zero-chatter.mdc');
    assert.equal(fs.existsSync(mdcPath), true);
    const content = fs.readFileSync(mdcPath, 'utf8');
    assert.match(content, /^---\ndescription: zero-chatter/m);
    assert.match(content, /alwaysApply: true/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('6. --uninstall preserves user rules outside managed block and deletes empty files', () => {
  const dir = makeTempDir();
  try {
    // Case A: File with only managed block -> deleted on uninstall
    runCli(['--agent', 'claude', '--dir', dir]);
    const claudePath = path.join(dir, 'CLAUDE.md');
    assert.equal(fs.existsSync(claudePath), true);
    runCli(['--agent', 'claude', '--uninstall', '--dir', dir]);
    assert.equal(fs.existsSync(claudePath), false);

    // Case B: File with custom user rules + managed block -> preserves custom rules
    runCli(['--agent', 'codex', '--dir', dir]);
    const agentsPath = path.join(dir, 'AGENTS.md');
    const installed = fs.readFileSync(agentsPath, 'utf8');
    fs.writeFileSync(agentsPath, `# User Header\nKeep me.\n\n${installed}`, 'utf8');
    runCli(['--agent', 'codex', '--uninstall', '--dir', dir]);
    const remaining = fs.readFileSync(agentsPath, 'utf8');
    assert.equal(remaining.trim(), '# User Header\nKeep me.');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('7. --dry-run writes zero files, --status reports active mode, invalid flags fail', () => {
  const dir = makeTempDir();
  try {
    const dryRes = runCli(['--agent', 'antigravity', '--memory', '--dry-run', '--dir', dir]);
    assert.match(dryRes.stdout, /\[DRY-RUN\]/);
    assert.equal(fs.existsSync(path.join(dir, 'GEMINI.md')), false);
    assert.equal(fs.existsSync(path.join(dir, 'docs', 'memory')), false);

    runCli(['--agent', 'antigravity', '--mode', 'natural', '--dir', dir]);
    const statusRes = runCli(['--agent', 'antigravity', '--status', '--dir', dir]);
    assert.match(statusRes.stdout, /active \(managed block\)/);
    assert.match(statusRes.stdout, /Mode:\s+natural/);

    assert.notEqual(runCli(['--agent', 'unknown-cli', '--dir', dir], true).status, 0);
    assert.notEqual(runCli(['--agent', 'antigravity', '--mode', 'turbo', '--dir', dir], true).status, 0);
    assert.notEqual(runCli(['--agent', 'antigravity', '--scope', 'universe', '--dir', dir], true).status, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
