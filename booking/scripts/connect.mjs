// Asks Google, in the browser, for permission to use one calendar. Usage: npm run connect -- /path/to/client_secret.json
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { SCOPES } from '../lib/google.mjs';
import { save } from './keychain.mjs';

const file = process.argv[2];
if (!file) { console.error('Give the path of the client file downloaded from Google.'); process.exit(1); }
const client = JSON.parse(await readFile(file, 'utf8')).installed;
if (!client) { console.error('That file is not for a "Desktop app" client.'); process.exit(1); }

const state = randomBytes(24).toString('base64url'), verifier = randomBytes(48).toString('base64url');
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname !== '/' || url.searchParams.get('state') !== state) { res.writeHead(404).end(); return; }
  const finish = (text, code) => { res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }).end(text); console.log(text); server.close(); setTimeout(() => process.exit(code), 200); };
  if (!url.searchParams.get('code')) return finish('Google did not give permission. Nothing was saved.', 1);
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({
      client_id: client.client_id, client_secret: client.client_secret, code: url.searchParams.get('code'),
      code_verifier: verifier, redirect_uri: redirect, grant_type: 'authorization_code' }) });
    const j = await r.json();
    if (!j.refresh_token) throw new Error(`Google gave no lasting permission (${r.status})`);
    if (!SCOPES.every((s) => j.scope.split(' ').includes(s))) throw new Error('One of the calendar boxes was left unticked');
    await save({ clientId: client.client_id, clientSecret: client.client_secret, refreshToken: j.refresh_token, secret: randomBytes(32).toString('hex') });
    finish('Connected. You can close this tab.', 0);
  } catch (e) { finish(`That didn't work: ${e.message}`, 1); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const redirect = `http://127.0.0.1:${server.address().port}/`;
const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
  client_id: client.client_id, redirect_uri: redirect, response_type: 'code', scope: SCOPES.join(' '), state,
  code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
  access_type: 'offline', prompt: 'consent' })}`;
if (process.argv.includes('--print')) console.log(url);
else execFile('open', ['-a', 'Google Chrome', url]);
console.log('Waiting for you to say yes to Google in Chrome.');
setTimeout(() => { console.error('Gave up after ten minutes.'); process.exit(1); }, 600_000).unref();
