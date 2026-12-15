import { hash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const heading = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function buildNews(directory) {
  const files = readdirSync(directory).filter(name => name.endsWith('.html')).sort().reverse();
  const entries = [];
  let day;
  let html = '';
  for (const file of files) {
    const match = /^(\d{4}-\d{2}-\d{2})-(?:[01]\d|2[0-3])[0-5]\d-[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.exec(file);
    const date = new Date(match?.[1]);
    if (!match || isNaN(date.getTime()) || date.toISOString().slice(0,10) !== match[1]) {
      throw new Error(`Invalid What’s new filename or date: ${file}`);
    }
    const section = readFileSync(`${directory}/${file}`, 'utf8').trimEnd();
    if (!file.endsWith('-0000-archive.html')) {
      if (!/^\s*<section>.*<h4>.+?<\/h4>.*<\/section>$/s.test(section) || section.split('<section>').length !== 2) {
        throw new Error(`Expected one section with a heading in ${file}`);
      }
      entries.push(file);
    }
    if (day !== match[1]) {
      day = match[1];
      html += `  <h3><time datetime="${day}">${heading.format(date)}</time></h3>\n`;
    }
    html += section + '\n';
  }

  // A branch can merge after a newer entry, leaving the first headline unchanged.
  const revision = entries.length ? hash('sha256', entries.join('\n')) : '';
  return { revision, html };
}

if (import.meta.main) {
  const { revision, html } = buildNews('whats-new');
  writeFileSync('public/whats-new.js', `import { petArt, residentArt } from './art.js';
import { landmark, supplyIcon } from './landmarks.js';

export const revision = '${revision}';
export const updates = \`
${html}\`;
`);
}
