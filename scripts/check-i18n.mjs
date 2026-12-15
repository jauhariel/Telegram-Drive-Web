import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGUAGES, TRANSLATIONS } from '../public/i18n.js';

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];

const baseKeys = Object.keys(TRANSLATIONS.id);
const baseSet = new Set(baseKeys);

function placeholders(value) {
  return [...String(value).matchAll(/\{\{(\w+)\}\}/g)]
    .map((match) => match[1])
    .sort()
    .join(',');
}

for (const language of LANGUAGES) {
  const dictionary = TRANSLATIONS[language.code];
  if (!dictionary) {
    problems.push(`${language.code}: missing translation dictionary`);
    continue;
  }
  for (const key of baseKeys) {
    if (!(key in dictionary)) {
      problems.push(`${language.code}: missing key ${key}`);
      continue;
    }
    if (typeof dictionary[key] !== 'string' || !dictionary[key].trim()) {
      problems.push(`${language.code}: empty value for ${key}`);
    }
    if (placeholders(dictionary[key]) !== placeholders(TRANSLATIONS.id[key])) {
      problems.push(`${language.code}: placeholder mismatch for ${key}`);
    }
  }
  for (const key of Object.keys(dictionary)) {
    if (!baseSet.has(key)) problems.push(`${language.code}: unknown key ${key}`);
  }
}

const usedKeys = new Set();
for (const sourceFile of ['public/app.js', 'public/share.js']) {
  const source = fs.readFileSync(path.join(webRoot, sourceFile), 'utf8');
  for (const match of source.matchAll(/\bt\(\s*['"]([^'"]+)['"]/g)) {
    usedKeys.add(match[1]);
  }
}
for (const htmlFile of ['public/index.html', 'public/share.html']) {
  const htmlSource = fs.readFileSync(path.join(webRoot, htmlFile), 'utf8');
  for (const match of htmlSource.matchAll(
    /data-i18n(?:-placeholder|-title|-aria-label)?="([^"]+)"/g,
  )) {
    usedKeys.add(match[1]);
  }
}
for (const key of usedKeys) {
  if (!baseSet.has(key)) problems.push(`UI references unknown key ${key}`);
}

if (problems.length) {
  console.error(`[i18n-check]\n${problems.map((problem) => `- ${problem}`).join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(
    `[i18n-check] ${LANGUAGES.length} languages, ${baseKeys.length} keys, ${usedKeys.size} referenced keys all present.`,
  );
}
