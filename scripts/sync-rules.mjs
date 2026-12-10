import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const master = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
const banner = '<!-- متزامن تلقائياً من AGENTS.md — عدّل AGENTS.md ثم شغّل: node scripts/sync-rules.mjs -->\n\n';
const targets = ['CLAUDE.md', 'GEMINI.md', '.cursorrules', '.github/copilot-instructions.md'];

for (const rel of targets) {
  const out = path.join(root, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, banner + master, 'utf8');
  console.log(`✅ تمت المزامنة: ${rel}`);
}

const mdcOut = path.join(root, '.cursor/rules/nafsi.mdc');
fs.mkdirSync(path.dirname(mdcOut), { recursive: true });
fs.writeFileSync(mdcOut, '---\ndescription: دستور ووصية تطبيق نفسي الشاملة\nalwaysApply: true\n---\n\n' + master, 'utf8');
console.log('✅ تمت المزامنة: .cursor/rules/nafsi.mdc');
