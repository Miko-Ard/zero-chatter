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

const BLOCK_START = '<!-- zero-chatter:start -->';
const BLOCK_END = '<!-- zero-chatter:end -->';

const TARGETS = [
  { id: 'antigravity', label: 'Antigravity CLI / IDE', file: 'GEMINI.md', globalPath: path.join(HOME_DIR, '.gemini', 'config', 'GEMINI.md') },
  { id: 'claude', label: 'Claude Code CLI', file: 'CLAUDE.md', globalPath: path.join(HOME_DIR, '.claude', 'CLAUDE.md') },
  { id: 'codex', label: 'OpenAI Codex CLI', file: 'AGENTS.md', globalPath: path.join(HOME_DIR, '.codex', 'AGENTS.md') },
  { id: 'cursor', label: 'Cursor IDE (.cursor/rules/zero-chatter.mdc)', file: path.join('.cursor', 'rules', 'zero-chatter.mdc'), globalPath: null, mdcFrontmatter: true },
  { id: 'windsurf', label: 'Windsurf IDE', file: '.windsurfrules', globalPath: null },
];

const SCOPES = [
  { id: 'project', label: 'Current project folder only (Recommended — isolated to this repo)' },
  { id: 'global', label: 'Global / System-wide (Applies to ALL sessions for this AI tool)' },
];

const MODES = [
  {
    id: 'natural',
    ruleFile: 'zero-chatter-natural.md',
    label: 'Natural (Recommended · ~15–30% savings) — Silent work, clean natural final reply',
  },
  {
    id: 'ultra-slim',
    ruleFile: 'antigravity-silent-rules.md',
    label: 'Ultra-Slim Receipt (Max savings · ~20–37% benchmarked) — Compact STATUS/VERIFY receipt',
  },
];

const MEMORY_CHOICES = [
  { id: 'no', label: 'No (Recommended — lightest for small & medium repos)' },
  { id: 'yes', label: 'Yes — Add docs/memory/ (3 plain .md files for large repos / complex specs)' },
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
    else if (a === '--uninstall') flags.uninstall = true;
    else if (a === '--agent' && argv[i + 1]) { flags.agent = argv[++i]; }
    else if (a === '--scope' && argv[i + 1]) { flags.scope = argv[++i]; }
    else if (a === '--mode' && argv[i + 1]) { flags.mode = argv[++i]; }
    else if (a === '--dir' && argv[i + 1]) { flags.dir = argv[++i]; }
    else {
      console.error(`${C.red}Unknown or incomplete flag: ${a}${C.reset}`);
      process.exit(1);
    }
  }
  return flags;
}

function printHelp() {
  console.log(`
${C.bold}zero-chatter${C.reset} v1.2.0 — Interactive Token-Slim Rules Installer

${C.bold}Interactive TUI:${C.reset}
  npx github:Miko-Ard/zero-chatter

${C.bold}Non-interactive flags:${C.reset}
  --agent <antigravity|claude|codex|cursor|windsurf>
  --scope <project|global>        Install in current folder (default) or globally
  --mode <natural|ultra-slim>     Output mode: natural (default) or ultra-slim
  --memory                        Also install docs/memory/ (3 plain Markdown files)
  --uninstall                     Cleanly remove zero-chatter managed block/file
  --dir <path>                    Target project directory (default: current directory)
  --force                         Overwrite existing non-managed file without prompting
  -h, --help                      Show this help
`);
}

function wrapManagedBlock(content, mdcFrontmatter = false) {
  const prefix = mdcFrontmatter
    ? `---\ndescription: zero-chatter silent execution and token-slim rules\nalwaysApply: true\n---\n\n`
    : '';
  return `${prefix}${BLOCK_START}\n${content.trim()}\n${BLOCK_END}\n`;
}

function upsertManagedBlock(existingContent, newBlock) {
  const re = new RegExp(`${BLOCK_START}[\\s\\S]*?${BLOCK_END}\\r?\\n?`, 'm');
  if (re.test(existingContent)) {
    return { updated: true, content: existingContent.replace(re, newBlock) };
  }
  return { updated: false, content: `${existingContent.trimEnd()}\n\n${newBlock}` };
}

function removeManagedBlock(existingContent) {
  const re = new RegExp(`\\r?\\n?${BLOCK_START}[\\s\\S]*?${BLOCK_END}\\r?\\n?`, 'm');
  if (!re.test(existingContent)) return null;
  return existingContent.replace(re, '').trim();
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
        const extra = options[i].file && !options[i].label.includes(options[i].file) ? ` ${C.dim}(${options[i].file})${C.reset}` : '';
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

function uninstall({ target, scope, targetDir }) {
  const isGlobal = scope === 'global';
  const destPath = isGlobal && target.globalPath ? target.globalPath : path.join(targetDir, target.file);
  if (!fs.existsSync(destPath)) {
    console.log(`${C.yellow}• Not found: ${destPath}${C.reset}`);
    return;
  }
  const existing = fs.readFileSync(destPath, 'utf8');
  const stripped = removeManagedBlock(existing);
  if (stripped === null) {
    console.log(`${C.yellow}! ${destPath} does not contain a zero-chatter managed block. No changes made.${C.reset}`);
    return;
  }
  if (stripped.length === 0 || (target.mdcFrontmatter && /^---[\s\S]*---$/.test(stripped))) {
    fs.unlinkSync(destPath);
    console.log(`${C.green}✓${C.reset} Removed ${C.bold}${destPath}${C.reset}`);
  } else {
    fs.writeFileSync(destPath, `${stripped}\n`, 'utf8');
    console.log(`${C.green}✓${C.reset} Removed zero-chatter block from ${C.bold}${destPath}${C.reset} (kept your other rules)`);
  }
}

async function install({ target, scope, mode, includeMemory, targetDir, force }) {
  const rulesSrc = fs.readFileSync(path.join(PKG_ROOT, 'rules', mode.ruleFile), 'utf8').trimEnd();
  const addendumSrc = fs.readFileSync(path.join(PKG_ROOT, 'obsidian-templates', 'OBSIDIAN-RULES-ADDENDUM.md'), 'utf8').trimEnd();
  const rawBody = includeMemory ? `${rulesSrc}\n\n${addendumSrc}` : rulesSrc;
  const managedBlock = wrapManagedBlock(rawBody, !!target.mdcFrontmatter);

  const isGlobal = scope === 'global';
  if (isGlobal && !target.globalPath) {
    console.log(`${C.yellow}! ${target.label} only supports project-scoped rules. Installing in current folder instead.${C.reset}`);
  }
  const destPath = isGlobal && target.globalPath ? target.globalPath : path.join(targetDir, target.file);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });

  if (fs.existsSync(destPath)) {
    const existing = fs.readFileSync(destPath, 'utf8');
    if (existing.includes(BLOCK_START) && existing.includes(BLOCK_END)) {
      const { content } = upsertManagedBlock(existing, wrapManagedBlock(rawBody, false));
      fs.writeFileSync(destPath, content, 'utf8');
      console.log(`${C.green}✓${C.reset} Updated existing zero-chatter block in ${C.bold}${destPath}${C.reset} (${mode.id} mode)`);
    } else if (force) {
      fs.writeFileSync(destPath, managedBlock, 'utf8');
      console.log(`${C.green}✓${C.reset} Installed ${C.bold}${destPath}${C.reset} (${mode.id} mode)`);
    } else {
      if (!process.stdin.isTTY) {
        console.error(`${C.yellow}! ${destPath} already exists. Use --force to overwrite.${C.reset}`);
        process.exit(1);
      }
      const action = await selectMenu(`${path.basename(destPath)} already exists at ${destPath}. What should we do?`, [
        { id: 'append', label: 'Append managed zero-chatter block (Safe — keeps your existing rules)' },
        { id: 'overwrite', label: 'Overwrite existing file (creates .bak backup first)' },
        { id: 'cancel', label: 'Cancel' },
      ]);
      if (action.id === 'cancel') {
        console.log('Cancelled. No files modified.');
        return;
      }
      if (action.id === 'append') {
        const { content } = upsertManagedBlock(existing, wrapManagedBlock(rawBody, false));
        fs.writeFileSync(destPath, content, 'utf8');
        console.log(`${C.green}✓${C.reset} Appended managed zero-chatter block (${mode.id}) to ${C.bold}${destPath}${C.reset}`);
      } else {
        fs.copyFileSync(destPath, `${destPath}.bak`);
        fs.writeFileSync(destPath, managedBlock, 'utf8');
        console.log(`${C.green}✓${C.reset} Backed up to ${destPath}.bak and installed ${C.bold}${destPath}${C.reset} (${mode.id} mode)`);
      }
    }
  } else {
    fs.writeFileSync(destPath, managedBlock, 'utf8');
    console.log(`${C.green}✓${C.reset} Installed ${C.bold}${destPath}${C.reset} (${mode.id} mode)`);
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
  console.log(`\n${C.green}${C.bold}Done!${C.reset} zero-chatter (${C.bold}${mode.id}${C.reset}) is active ${C.bold}${scopeNote}${C.reset} for ${C.bold}${target.label}${C.reset}.`);
  console.log(`${C.dim}To remove later: npx github:Miko-Ard/zero-chatter --agent ${target.id} --scope ${isGlobal ? 'global' : 'project'} --uninstall${C.reset}\n`);
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  if (flags.help) {
    printHelp();
    return;
  }

  const targetDir = flags.dir ? path.resolve(flags.dir) : process.cwd();

  if (flags.scope && !['project', 'global'].includes(flags.scope)) {
    console.error(`${C.red}Invalid --scope "${flags.scope}". Use "project" or "global".${C.reset}`);
    process.exit(1);
  }
  if (flags.mode && !MODES.some((m) => m.id === flags.mode.toLowerCase())) {
    console.error(`${C.red}Invalid --mode "${flags.mode}". Use "natural" or "ultra-slim".${C.reset}`);
    process.exit(1);
  }

  if (flags.agent) {
    const target = TARGETS.find((t) => t.id === flags.agent.toLowerCase());
    if (!target) {
      console.error(`${C.red}Unknown --agent "${flags.agent}". Valid: ${TARGETS.map((t) => t.id).join(', ')}${C.reset}`);
      process.exit(1);
    }
    const scope = flags.scope || 'project';
    if (flags.uninstall) {
      uninstall({ target, scope, targetDir });
      return;
    }
    const mode = MODES.find((m) => m.id === (flags.mode || 'natural').toLowerCase());
    await install({ target, scope, mode, includeMemory: !!flags.memory, targetDir, force: !!flags.force });
    return;
  }

  console.log(`\n${C.bold}zero-chatter${C.reset} ${C.dim}v1.2.0 — Zero narration during work. Full reasoning. Clean results.${C.reset}\n`);
  const target = await selectMenu('Which AI coding CLI / IDE are you using?', TARGETS);
  const scopeChoice = target.globalPath
    ? await selectMenu(`Install scope for ${target.label}:`, SCOPES)
    : { id: 'project' };
  const mode = await selectMenu('Choose output mode:', MODES);
  const memChoice = await selectMenu('Add optional Markdown Memory Bridge (docs/memory/)?', MEMORY_CHOICES);
  await install({ target, scope: scopeChoice.id, mode, includeMemory: memChoice.id === 'yes', targetDir, force: !!flags.force });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
