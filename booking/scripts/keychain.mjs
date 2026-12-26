// Keeps the Google permission in this Mac's Keychain. Values go through stdin, never arguments or files.
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';

const SERVICE = 'oceanheart-booking';
export async function load() {
  try {
    const { stdout } = await promisify(execFile)('/usr/bin/security', ['find-generic-password', '-s', SERVICE, '-a', 'google', '-w']);
    return JSON.parse(Buffer.from(stdout.trim(), 'base64').toString());
  } catch { throw new Error('No saved Google permission. Run: npm run connect'); }
}
export async function save(value) {
  const data = Buffer.from(JSON.stringify(value)).toString('base64');
  const p = spawn('/usr/bin/security', ['-i'], { stdio: ['pipe', 'ignore', 'ignore'] });
  p.stdin.end(`add-generic-password -U -s ${SERVICE} -a google -w ${data}\n`);
  await new Promise((ok, no) => p.on('close', (c) => (c ? no(new Error('Keychain refused')) : ok())));
  const back = await load();
  if (back.refreshToken !== value.refreshToken) throw new Error('Keychain did not keep the permission');
}
