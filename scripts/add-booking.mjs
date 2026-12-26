// Copies the booking page into the built website at /book. Its look and words stay in booking/public,
// and it calls the booking project's /api directly. See booking/README.md.
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const to = path.resolve('public/book');
await rm(to, { recursive: true, force: true });
await cp(path.resolve('booking/public'), to, { recursive: true });
for (const name of ['index.html', 'cancel.html']) {
  const file = path.join(to, name);
  // The address is /book without a slash at the end, so the page's own files need full paths.
  await writeFile(file, (await readFile(file, 'utf8')).replace(/(href|src)="(?=[\w-]+\.(?:css|js|svg)")/g, '$1="/book/'));
}
