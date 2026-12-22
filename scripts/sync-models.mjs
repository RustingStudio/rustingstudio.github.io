// Snapshot the public Hugging Face model cards so builds work offline.
import { mkdir, writeFile, readdir, unlink } from 'node:fs/promises';

const out = new URL('../src/content/models/', import.meta.url);
const hub = 'https://huggingface.co';
async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

const models = await (await get(`${hub}/api/models?author=rusting-studio&full=true`)).json();
const cards = new Map();
for (const model of models) {
  if (model.private || !model.id.startsWith('rusting-studio/')) continue;
  const name = model.id.split('/')[1];
  const source = `${hub}/${model.id}`;
  const raw = await (await get(`${source}/raw/${model.sha}/README.md`)).text();
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\s*([\s\S]*)$/);
  if (!match) throw new Error(`Missing model metadata for ${name}`);
  let body = match[2].replace(/^# .+\r?\n/, '').trimStart();
  // These older setup instructions rely on a discontinued tool.
  if (/^Kaze-3D-v0\.[12]$/.test(name)) {
    body = body.replace(/^## Quick start\n[\s\S]*?(?=^## )/m,
      `## Release notes\n\nThe original inference tool is no longer supported. See the [archived setup instructions](${source}#quick-start) for this release.\n\n`);
  }
  body = body.replace(/(!?)\[([^\]]*)\]\((?![a-z]+:|#)([^)\s]+)\)/gi,
    (_, image, label, file) => `${image}[${label}](${source}/${image ? 'resolve' : 'blob'}/${model.sha}/${file})`);
  cards.set(name.toLowerCase() + '.md', `---\nname: ${JSON.stringify(name)}\nsource: ${source}\ncreated: ${model.createdAt}\n${match[1]}\n---\n${body}`);
}
if (!cards.size) throw new Error('Empty model catalog');
await mkdir(out, { recursive: true });
for (const [file, text] of cards) await writeFile(new URL(file, out), text);
for (const file of await readdir(out)) {
  if (file.endsWith('.md') && !cards.has(file)) await unlink(new URL(file, out));
}
console.log('Synced model cards:', [...cards.keys()].join(', '));
