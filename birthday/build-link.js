// Packs the card (page, photos, sounds, names) into one encrypted file for a public website.
// The secret word lives only in birthday/secret.txt (ignored by git) and in the link you send.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const here = __dirname, out = path.join(here, '..', 'docs'), read = f => fs.readFileSync(path.join(here, f));
const keyFile = path.join(here, 'secret.txt');
if (!fs.existsSync(keyFile)) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  fs.writeFileSync(keyFile, Array.from({length: 20}, () => abc[crypto.randomInt(abc.length)]).join(''));
}
const word = fs.readFileSync(keyFile, 'utf8').trim();
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.split(a).join(b); };
const data = (dir, type) => Object.fromEntries(fs.readdirSync(path.join(here, dir)).map(f => [`${dir}/${f}`, `data:${type};base64,` + read(`${dir}/${f}`).toString('base64')]));
const files = {...data('photos', 'image/jpeg'), ...data('sounds', 'audio/mpeg')};

let html = read('index.html').toString();
html = swap(html, '<script src="wish.js"></script>', '');
html = swap(html, "<script>\n{\n", `<script>${read('wish.js')}\nconst PACK = ${JSON.stringify(files)};</script>\n<script>\n{\n`);
html = swap(html, '`photos/${n}.jpg`', 'PACK[`photos/${n}.jpg`]');
html = swap(html, 'fetch(`sounds/${f}.mp3`)', 'fetch(PACK[`sounds/${f}.mp3`])');
html = swap(html, '(h || DEFAULT_NAME)', 'DEFAULT_NAME'); // the part after # is the secret word here, not a name

const iv = crypto.randomBytes(12), key = crypto.createHash('sha256').update(word).digest();
const c = crypto.createCipheriv('aes-256-gcm', key, iv);
const locked = Buffer.concat([iv, c.update(html, 'utf8'), c.final(), c.getAuthTag()]);
fs.mkdirSync(out, {recursive: true});
fs.writeFileSync(path.join(out, 'surprise.bin'), locked);
console.log('packed', (locked.length / 1024).toFixed(0) + ' KB');
