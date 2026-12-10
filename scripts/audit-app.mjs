import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const walk = (dir, acc = []) => {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.expo', 'android', 'ios'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, acc);
    else if (/\.(tsx?|jsx?)$/.test(e.name)) acc.push(full);
  }
  return acc;
};

const appFiles = walk(path.join(root, 'app'));
const validRoutes = new Set(['/']);
for (const f of appFiles) {
  const rel = path.relative(path.join(root, 'app'), f).replace(/\\/g, '/').replace(/\.tsx?$/, '');
  if (rel.endsWith('_layout')) continue;
  const clean = '/' + rel.replace(/\(tabs\)\/?/, '').replace(/\/index$/, '');
  validRoutes.add(clean === '' ? '/' : clean);
  if (rel === '(tabs)/index') validRoutes.add('/(tabs)');
  if (rel.startsWith('(tabs)/')) validRoutes.add('/' + rel);
}

const allCode = [...appFiles, ...walk(path.join(root, 'components')), ...walk(path.join(root, 'lib')), ...walk(path.join(root, 'hooks'))];
const brokenRoutes = [];
const emptyHandlers = [];
const threeImports = [];

for (const file of allCode) {
  const rel = path.relative(root, file);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    const pushM = line.match(/(?:router\.(?:push|replace)\(|pathname:\s*)(?:\{[^}]*pathname:\s*)?['"`](\/[a-zA-Z0-9_()\/-]+)/);
    if (pushM && !validRoutes.has(pushM[1])) brokenRoutes.push(`${rel}:${idx + 1} -> ${pushM[1]}`);
    if (/onPress=\{\s*\(\)\s*=>\s*\{\s*\}\s*\}/.test(line) && !line.includes('<Pressable')) {
      emptyHandlers.push(`${rel}:${idx + 1}`);
    }
    if (/from ['"](?:three|@react-three)/.test(line)) threeImports.push(`${rel}:${idx + 1}`);
  });
}

console.log('=== VALID ROUTES ===', Array.from(validRoutes).sort().join(', '));
console.log('=== BROKEN ROUTES ===', brokenRoutes.length ? brokenRoutes : 'NONE ✅');
console.log('=== EMPTY HANDLERS ===', emptyHandlers.length ? emptyHandlers : 'NONE ✅');
console.log('=== THREE.JS IMPORTS ===', threeImports.length ? threeImports : 'NONE');
