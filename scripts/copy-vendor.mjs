// Copies the browser builds of the npm packages into static/vendor/ so
// Django's staticfiles can serve them.
// Runs automatically after `npm install` / `npm ci`.

import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modules = join(root, 'node_modules');
const vendor = join(root, 'static', 'vendor');

const FILES = [
  ['bootstrap/dist/css/bootstrap.min.css', 'bootstrap/bootstrap.min.css'],
  ['bootstrap/dist/css/bootstrap.min.css.map', 'bootstrap/bootstrap.min.css.map'],
  ['bootstrap/dist/js/bootstrap.bundle.min.js', 'bootstrap/bootstrap.bundle.min.js'],
  ['bootstrap/dist/js/bootstrap.bundle.min.js.map', 'bootstrap/bootstrap.bundle.min.js.map'],
  ['htmx.org/dist/htmx.min.js', 'htmx/htmx.min.js'],
];

rmSync(vendor, { recursive: true, force: true });

for (const [from, to] of FILES) {
  const dest = join(vendor, to);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(join(modules, from), dest);
  console.log(`vendor: ${from} -> static/vendor/${to}`);
}
