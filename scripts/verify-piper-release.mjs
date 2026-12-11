import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(process.cwd(), process.argv[2] || 'apps/web/dist');
const textExtensions = new Set(['.css', '.html', '.js', '.json', '.map', '.mjs']);
const prohibited = [
  { label: 'Piper phonemizer package/runtime', pattern: /@diffusionstudio\/piper-wasm/i },
  { label: 'Piper voice-model host', pattern: /huggingface\.co\/diffusionstudio\/piper-voices/i },
];

async function collectTextFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectTextFiles(fullPath));
    else if (entry.isFile() && textExtensions.has(path.extname(entry.name).toLowerCase())) files.push(fullPath);
  }
  return files;
}

const files = await collectTextFiles(root);
if (files.length === 0) {
  console.error(`No built text assets found under ${root}`);
  process.exit(1);
}

const findings = [];
for (const file of files) {
  const content = await readFile(file, 'utf8');
  for (const item of prohibited) {
    if (item.pattern.test(content)) findings.push(`${path.relative(process.cwd(), file)}: ${item.label}`);
  }
}

if (findings.length) {
  console.error('Piper runtime/model-fetch references found in the application build:');
  findings.forEach((finding) => console.error(`- ${finding}`));
  process.exit(1);
}

console.log(`PASS: checked ${files.length} built text assets; no known Piper runtime/model-fetch references found.`);
