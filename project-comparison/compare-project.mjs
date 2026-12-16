import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const ignored = new Set(['.git', '.next', '.next-dev', 'node_modules']);

export function inventory(root) {
  const paths = new Map();
  function visit(parent) {
    const entries = readdirSync(join(root, parent), { withFileTypes: true });
    entries.sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory())
      || a.name.localeCompare(b.name, 'en'));
    for (const entry of entries) {
      if (ignored.has(entry.name) || (!parent && entry.name === 'project-comparison')) continue;
      const path = parent ? parent + '/' + entry.name : entry.name;
      if (entry.isDirectory()) {
        paths.set(path, 'folder');
        visit(path);
      } else {
        paths.set(path, entry.isFile() ? 'file' : 'link or special file');
      }
    }
  }
  visit('');
  return paths;
}

function compare(other) {
  const left = inventory(project);
  const right = inventory(other);
  const changes = [];
  const skipped = [];
  let differences = 0;
  let matched = 0;
  for (const path of new Set([...left.keys(), ...right.keys()])) {
    if (left.get(path) !== right.get(path)) {
      const label = !left.has(path) ? 'Only in other' : !right.has(path) ? 'Only in current' : 'Different type';
      console.log(label, path);
      differences++;
    } else if (left.get(path) !== 'folder') {
      if (left.get(path) !== 'file' || /^\.env(?:\.|$)/i.test(basename(path))) {
        skipped.push(path);
      } else if (!readFileSync(join(project, path)).equals(readFileSync(join(other, path)))) {
        changes.push(path);
      } else {
        matched++;
      }
    }
  }
  for (const path of changes) console.log('Changed content', path);
  for (const path of skipped) console.log('Path only', path);
  console.log('Structure', differences ? 'DIFFERENT' : 'SAME', '(' + differences + ' differences)');
  console.log('File contents', matched, 'identical,', changes.length, 'changed,', skipped.length, 'skipped');
  if (differences || changes.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node project-comparison/compare-project.mjs "C:\\path\\to\\other-project"');
    const other = realpathSync(process.argv[2]);
    if (realpathSync(project) === other) console.log('Both paths point to the same directory.');
    compare(other);
  } catch (error) {
    console.error('Comparison incomplete.', error.message);
    process.exitCode = 2;
  }
}
