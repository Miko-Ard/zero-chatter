#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');
const HOME_DIR = os.homedir();

const TARGETS = [
  { id: 'antigravity', label: 'Antigravity CLI / IDE', file: 'GEMINI.md', globalPath: path.join(HOME_DIR, '.gemini', 'config', 'GEMINI.md') },
  { id: 'claude', label: 'Claude Code CLI', file: 'CLAUDE.md', globalPath: path.join(HOME_DIR, '.claude', 'CLAUDE.md') },
  { id: 'codex', label: 'OpenAI Codex CLI', file: 'AGENTS.md', globalPath: path.join(HOME_DIR, '.codex', 'AGENTS.md') },
  { id: 'cursor', label: 'Cursor IDE', file: '.cursorrules', globalPath: null },
  { id: 'windsurf', label: 'Windsurf IDE', file: '.windsurfrules', globalPath: null },
];

const SCOPES = [
  { id: 'project', label: 'Current project folder only (Recommended — isolated to this repo)' },
  { id: 'global', label: 'Global / System-wide (Applies to ALL sessions for this AI tool)' },
];

const MODES = [
  { id: 'rules', label: 'Rules only (Recommended — lightest, 201 words)' },
  { id: 'memory', label: 'Rules + Markdown Memory Bridge (docs/memory/, for large repos / complex specs)' },
];

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') flags.help = true;
    else if (a === '--memory') flags.memory = true;
    else if (a === '--force') flags.force = true;
    else if (a === '--agent' && argv[i + 1]) { flags.agent = argv[++i]; }
    else if (a === '--scope' && argv[i + 1]) { flags.scope = argv[++i]; }
    else if (a === '--dir' && argv[i + 1]) { flags.dir = argv[++i]; }
  }
  return flags;
}

function printHelp() {
  console.log(`
${C.bold}zero-chatter${C.reset} — Interactive Token-Slim Rules Installer

${C.bold}Interactive TUI:${C.reset}
  npx github:Miko-Ard/zero-chatter

${C.bold}Non-interactive flags:${C.reset}
  --agent <antigravity|claude|codex|cursor|windsurf>
  --scope <project|global>   Install in current folder only (default) or globally
  --memory                   Also install docs/memory/ (3 plain Markdown files)
  --dir <path>               Target project directory (default: current directory)
  --force                    Overwrite existing rules file without prompting
  -h, --help                 Show this help
`);
}

function selectMenu(title, options) {
  return new Promise((resolve) => {
    let idx = 0;
    const render = (first = false) => {
      if (!first) {
        process.stdout.write(`\x1b[${options.length + 2}A`);
      }
      process.stdout.write(`\x1b[0J${C.bold}${C.cyan}? ${title}${C.reset} ${C.dim}(↑/↓ + Enter)${C.reset}\n`);
      for (let i = 0; i < options.length; i++) {
        const prefix = i === idx ? `${C.green}❯${C.reset}` : ' ';
        const text = i === idx ? `${C.bold}${options[i].label}${C.reset}` : `${C.dim}${options[i].label}${C.reset}`;
        const extra = options[i].file ? ` ${C.dim}(${options[i].file})${C.reset}` : '';
        process.stdout.write(`  ${prefix} ${text}${extra}\n`);
      }
      process.stdout.write('\n');
    };

    readline.emitKeypressEvents(process.stdin);
    if (process.stdin.isTTY) process.stdin.setRawMode(true);
    process.stdin.resume();
    render(true);

    const onKey = (_, key) => {
      if (key.ctrl && key.name === 'c') {
        if (process.stdin.isTTY) process.stdin.setRawMode(false);
        process.stdout.write('\nCancelled.\n');
        process.exit(0);
      }
      if (key.name === 'up' || key.name === 'k') {
        idx = (idx - 1 + options.length) % options.length;
        render(false);
      } else if (key.name === 'down' || key.name === 'j') {
        idx = (idx + 1) % options.length;
        render(false);
      } else if (key.name === 'return') {
        process.stdin.removeListener('keypress', onKey);
        if (process.stdin.isTTY) process.stdin.setRawMode(false);
        process.stdin.pause();
        resolve(options[idx]);
      }
    };

    process.stdin.on('keypress', onKey);
  });
}

async function install({ target, scope, includeMemory, targetDir, force }) {
  const rulesSrc = fs.readFileSync(path.join(PKG_ROOT, 'rules', 'antigravity-silent-rules.md'), 'utf8').trimEnd();
  const addendumSrc = fs.readFileSync(path.join(PKG_ROOT, 'obsidian-templates', 'OBSIDIAN-RULES-ADDENDUM.md'), 'utf8').trimEnd();
  const finalRules = includeMemory ? `${rulesSrc}\n\n${addendumSrc}\n` : `${rulesSrc}\n`;

  const isGlobal = scope === 'global';
  if (isGlobal && !target.globalPath) {
    console.log(`${C.yellow}! ${target.label} only supports project-scoped rules. Installing in current folder instead.${C.reset}`);
  }
  const destPath = isGlobal && target.globalPath ? target.globalPath : path.join(targetDir, target.file);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });

  if (fs.existsSync(destPath) && !force) {
    if (!process.stdin.isTTY) {
      console.error(`${C.yellow}! ${destPath} already exists. Use --force to overwrite.${C.reset}`);
      process.exit(1);
    }
    const action = await selectMenu(`${path.basename(destPath)} already exists at ${destPath}. What should we do?`, [
      { id: 'append', label: 'Append zero-chatter rules to the end of existing file (Safe)' },
      { id: 'overwrite', label: 'Overwrite existing file' },
      { id: 'cancel', label: 'Cancel' },
    ]);
    if (action.id === 'cancel') {
      console.log('Cancelled. No files modified.');
      return;
    }
    if (action.id === 'append') {
      fs.appendFileSync(destPath, `\n\n${finalRules}`, 'utf8');
      console.log(`${C.green}✓${C.reset} Appended zero-chatter rules to ${C.bold}${destPath}${C.reset}`);
    } else {
      fs.writeFileSync(destPath, finalRules, 'utf8');
      console.log(`${C.green}✓${C.reset} Installed ${C.bold}${destPath}${C.reset}`);
    }
  } else {
    fs.writeFileSync(destPath, finalRules, 'utf8');
    console.log(`${C.green}✓${C.reset} Installed ${C.bold}${destPath}${C.reset}`);
  }

  if (includeMemory) {
    const memDir = path.join(targetDir, 'docs', 'memory');
    fs.mkdirSync(memDir, { recursive: true });
    for (const f of ['00-ARCHITECTURE.md', '01-DECISION-LOG.md', '02-ACTIVE-TASK.md']) {
      const dst = path.join(memDir, f);
      if (!fs.existsSync(dst) || force) {
        fs.copyFileSync(path.join(PKG_ROOT, 'obsidian-templates', f), dst);
        console.log(`${C.green}✓${C.reset} Created ${C.bold}${path.join('docs', 'memory', f)}${C.reset}`);
      } else {
        console.log(`${C.dim}• Skipped existing ${path.join('docs', 'memory', f)}${C.reset}`);
      }
    }
  }

  const scopeNote = isGlobal && target.globalPath ? 'globally (all sessions)' : 'in this project folder only';
  console.log(`\n${C.green}${C.bold}Done!${C.reset} zero-chatter is active ${C.bold}${scopeNote}${C.reset} for ${C.bold}${target.label}${C.reset}.`);
  console.log(`${C.dim}Optional: for extra CLI log savings, install rtk-ai/rtk.${C.reset}\n`);
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  if (flags.help) {
    printHelp();
    return;
  }

  const targetDir = flags.dir ? path.resolve(flags.dir) : process.cwd();

  if (flags.agent) {
    const target = TARGETS.find((t) => t.id === flags.agent.toLowerCase());
    if (!target) {
      console.error(`${C.red}Unknown agent: ${flags.agent}${C.reset}`);
      process.exit(1);
    }
    const scope = flags.scope === 'global' ? 'global' : 'project';
    await install({ target, scope, includeMemory: !!flags.memory, targetDir, force: !!flags.force });
    return;
  }

  console.log(`\n${C.bold}zero-chatter${C.reset} ${C.dim}v1.0.0 — Zero narration. Full reasoning. Verified results.${C.reset}\n`);
  const target = await selectMenu('Which AI coding CLI / IDE are you using?', TARGETS);
  const scopeChoice = target.globalPath
    ? await selectMenu(`Install scope for ${target.label}:`, SCOPES)
    : { id: 'project' };
  const mode = await selectMenu('Choose installation profile:', MODES);
  await install({ target, scope: scopeChoice.id, includeMemory: mode.id === 'memory', targetDir, force: !!flags.force });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
