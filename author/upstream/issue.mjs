// Files the issue described by report/, or updates the one already opened. Usage: node issue.mjs [--dry-run]
//
// There is at most one opened issue. Closing it means that nothing more has to be said about this version.
// Relies on gh and on nothing from npm: this is executed with the permission to write issues.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const LABEL = 'upstream';
const MARKER = /<!-- fast-check-status version=(\S+) digest=(\S+) -->/;

const isDryRun = process.argv.includes('--dry-run');
const directory = path.join(import.meta.dirname, 'report');
const { version, isTodo, title, digest } = JSON.parse(fs.readFileSync(path.join(directory, 'report.json'), 'utf8'));
const report = fs.readFileSync(path.join(directory, 'report.md'), 'utf8');
const body = `${report}\n<!-- fast-check-status version=${version} digest=${digest} -->\n`;

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' });
const change = (summary, ...calls) => {
  console.log(`${isDryRun ? 'Would do: ' : ''}${summary}`);
  if (isDryRun) return;
  for (const [args, input] of calls) console.log(execFileSync('gh', args, { encoding: 'utf8', input }).trim());
};

function main() {
  if (!isTodo) return console.log('Nothing to file');

  const issues = JSON.parse(gh('issue', 'list', '--label', LABEL, '--state', 'all', '--limit', '200', '--json', 'number,state,body'))
    .map((issue) => ({ ...issue, marker: MARKER.exec(issue.body) }))
    .filter(({ marker }) => marker)
    .map(({ number, state, marker }) => ({ number: String(number), state, version: marker[1], digest: marker[2] }));

  const closed = issues.find((issue) => issue.state === 'CLOSED' && issue.version === version);
  if (closed) return console.log(`#${closed.number} was about v${version} and has been closed`);

  const opened = issues.find((issue) => issue.state === 'OPEN');
  if (!opened) {
    const labels = JSON.parse(gh('label', 'list', '--limit', '200', '--json', 'name')).map(({ name }) => name);
    const createLabel = [['label', 'create', LABEL, '--description', 'What is left to port from fast-check', '--color', '0e7f8a']];
    return change(
      `create "${title}"`,
      ...(labels.includes(LABEL) ? [] : [createLabel]),
      [['issue', 'create', '--title', title, '--label', LABEL, '--body-file', '-'], body],
    );
  }

  if (opened.version === version && opened.digest === digest) return console.log(`#${opened.number} is up to date`);
  return change(
    `update #${opened.number}, now "${title}"`,
    [['issue', 'edit', opened.number, '--title', title, '--body-file', '-'], body],
    // An edit notifies nobody
    ...(opened.version === version ? [] : [[['issue', 'comment', opened.number, '--body', `fast-check v${version} is available, the description has been updated.`]]]),
  );
}

main();
