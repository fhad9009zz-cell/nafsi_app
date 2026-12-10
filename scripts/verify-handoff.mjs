import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
let failed = false;
const fail = (msg) => { console.error(`❌ ${msg}`); failed = true; };
const ok = (msg) => console.log(`✅ ${msg}`);

const requiredDocs = [
  'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', '.cursorrules',
  '.cursor/rules/nafsi.mdc', '.github/copilot-instructions.md',
  'HANDOFF.md', 'TASKS.md', '.ai/state.json', '.ai/decisions.md',
];
for (const rel of requiredDocs) {
  if (!fs.existsSync(path.join(root, rel))) fail('ملف مفقود: ' + rel);
}
const masterPath = path.join(root, 'AGENTS.md');
if (fs.existsSync(masterPath)) {
  const master = fs.readFileSync(masterPath, 'utf8').trim();
  for (const synced of ['CLAUDE.md', 'GEMINI.md', '.cursorrules', '.cursor/rules/nafsi.mdc', '.github/copilot-instructions.md']) {
    const p = path.join(root, synced);
    if (fs.existsSync(p) && !fs.readFileSync(p, 'utf8').includes(master)) {
      fail('ملف الوكلاء غير متزامن: ' + synced + ' — شغّل node scripts/sync-rules.mjs');
    }
  }
}
try {
  JSON.parse(fs.readFileSync(path.join(root, '.ai/state.json'), 'utf8'));
} catch {
  fail('ملف .ai/state.json غير صالح JSON');
}
if (!failed) ok('ملفات الوصية والتسليم والمزامنة موجودة ومتطابقة');

const appJsonPath = path.join(root, 'app.json');
if (fs.existsSync(appJsonPath)) {
  const raw = fs.readFileSync(appJsonPath, 'utf8');
  const parsed = JSON.parse(raw);
  const perms = parsed?.expo?.android?.permissions ?? [];
  if (perms.some((p) => p.includes('RECORD_AUDIO'))) {
    fail('app.json يسمح بصلاحية RECORD_AUDIO المحظورة');
  } else {
    ok('صلاحية RECORD_AUDIO محظورة بوضوح');
  }
  if (parsed?.expo?.splash) fail('app.json يحتوي splash القديم بدل plugin expo-splash-screen');
  if ('newArchEnabled' in (parsed?.expo ?? {})) fail('app.json يحتوي newArchEnabled الملغى في SDK 55+');
  if (raw.includes('enableSceneSupport')) fail('app.json يحتوي enableSceneSupport الممنوع في SDK 58');
}

const assetsDir = path.join(root, 'assets');
if (fs.existsSync(assetsDir)) {
  const walkSize = (dir) => fs.readdirSync(dir, { withFileTypes: true }).reduce((acc, e) => {
    const full = path.join(dir, e.name);
    return acc + (e.isDirectory() ? walkSize(full) : fs.statSync(full).size);
  }, 0);
  const mb = walkSize(assetsDir) / (1024 * 1024);
  console.log(`📦 حجم assets/: ${mb.toFixed(2)} MB`);
  if (mb > 45) fail('تجاوز حجم assets/ الحد الآمن 45 MB');
}

const scanDir = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.expo', 'android', 'ios'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) scanDir(full);
    else if (/\.(tsx?|jsx?)$/.test(e.name)) {
      const c = fs.readFileSync(full, 'utf8');
      if (c.includes('تبرع')) fail(`رُصد لفظ "تبرع" في ${path.relative(root, full)}`);
    }
  }
};
for (const d of ['app', 'src', 'components', 'lib', 'services', 'store', 'stores']) {
  scanDir(path.join(root, d));
}

try {
  execSync('npx tsc --noEmit', { stdio: 'inherit' });
  ok('نجح فحص TypeScript');
} catch {
  fail('يوجد أخطاء TypeScript حالياً');
}

if (failed) process.exit(1);
console.log('🚀 بوابة التحقق سليمة 100%.');
