// Encrypt the finished pages with one password, so that they can sit on a public host.
// usage: node lock.mjs OPEN_DIR PAGES_DIR PASSWORD_FILE [DATA_DIR DATA_URL]
// The small password pages go to PAGES_DIR, in the website. The encrypted files go to DATA_DIR, by default this repository.
// Files already in DATA_DIR that hold the same content stay as they are, so an added date does not upload the old ones again.
// Each file is AES-256-GCM: 12 random bytes, then the data and its tag. The key is PBKDF2-SHA-256 of the password.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; const [,, from, pages, pwf, to = path.dirname(path.dirname(fileURLToPath(import.meta.url))), url = 'https://omry.github.io/construction-site-3d/'] = process.argv, C = crypto.subtle, enc = new TextEncoder(), ROUNDS = 600000;
const pw = fs.readFileSync(pwf, 'utf8').replace(/\r?\n$/, '').normalize('NFC'); if ([...pw].length < 12) { console.error('Use a password of at least 12 characters. Anyone can download the files and try to guess it.'); process.exit(1); }
const gate = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'gate.html'), 'utf8'), old = path.join(pages, 'index.html'), had = fs.existsSync(old);
const salt = had ? fs.readFileSync(old, 'utf8').match(/SALT='([0-9a-f]{32})'/)[1] : Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('hex');
const key = await C.importKey('raw', await C.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: Buffer.from(salt, 'hex'), iterations: ROUNDS}, await C.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']), 256), 'AES-GCM', false, ['encrypt', 'decrypt']);
const read = async (f, aad) => { const b = fs.readFileSync(f); return Buffer.from(await C.decrypt({name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: enc.encode(aad)}, key, b.subarray(12))); };
if (had) try { await read(path.join(to, 'page.bin'), 'page.bin'); } catch { console.error('This is not the password of the pages already there. Nothing was changed.'); process.exit(1); }
let made = 0, kept = 0; for (const f of fs.readdirSync(from, {recursive: true}).filter(f => fs.statSync(path.join(from, f)).isFile())) {
  const dir = path.dirname(f) == '.' ? '' : path.dirname(f) + '/', base = path.basename(f), html = base == 'index.html', name = html ? 'page.bin' : base.endsWith('.bin') ? base : base + '.bin', out = path.join(to, dir + name), data = fs.readFileSync(path.join(from, f)); fs.mkdirSync(path.dirname(out), {recursive: true});
  if (html) { fs.mkdirSync(path.join(pages, dir), {recursive: true}); fs.writeFileSync(path.join(pages, f), gate.replace('@SALT@', salt).replace('@ROUNDS@', ROUNDS).replace('@DIR@', dir).replace('@DATA@', url)); }
  if (fs.existsSync(out) && (await read(out, dir + name).catch(() => null))?.equals(data)) { kept++; continue; }
  const iv = crypto.getRandomValues(new Uint8Array(12)); fs.writeFileSync(out, Buffer.concat([iv, Buffer.from(await C.encrypt({name: 'AES-GCM', iv, additionalData: enc.encode(dir + name)}, key, data))])); made++;
  if (!(await read(out, dir + name)).equals(data)) throw Error('read back ' + out); }
console.log(made, 'files encrypted,', kept, 'unchanged');
