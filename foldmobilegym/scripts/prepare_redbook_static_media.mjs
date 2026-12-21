// Prepare the whitelisted companion media as generated public/CDN assets.
// Existing Vite build commands and app URLs remain unchanged.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function noLinks(root, target) {
  const relative = path.relative(root, target);
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw Error('Media path escapes project');
  let current = root;
  for (const part of relative.split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    let stat;
    try { stat = fs.lstatSync(current); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (stat?.isSymbolicLink()) throw Error(`Media path contains link: ${current}`);
  }
}

export function prepareRedbookStaticMedia(projectRoot, { checkOnly = false } = {}) {
  const root = fs.realpathSync(projectRoot);
  const sourceRoot = path.join(root, 'mobilegym-data');
  const destinationRoot = path.join(root, 'public/cdn');
  const manifestPath = path.join(sourceRoot, 'redbook/post-media.manifest.json');
  noLinks(root, manifestPath);
  noLinks(root, destinationRoot);
  if (!fs.existsSync(manifestPath)) throw Error('Missing RedBook image manifest; merge the supplied mobilegym-data before building');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.schema_version !== 1 || !Array.isArray(manifest.files)
    || manifest.files.length !== manifest.images) throw Error('Invalid RedBook image manifest');
  const notesBytes = fs.readFileSync(path.join(root, 'apps/RedBook/data/notes.json'));
  const reviewPath = path.join(root, 'content-review.json');
  noLinks(root, reviewPath);
  const review = fs.existsSync(reviewPath) ? JSON.parse(fs.readFileSync(reviewPath, 'utf8')) : null;
  const approved = review?.schema_version === 1
    && review.reviewed_datasets?.['foldmobilegym/apps/RedBook/data/notes.json'] === sha(Buffer.from(notesBytes.toString('utf8').replace(/\r\n/g, '\n')));
  const removed = new Set(review?.removed_media_sha256 || []);
  if (sha(notesBytes) !== manifest.notes_sha256 && !approved) throw Error('RedBook dataset does not match supplied media');
  const notes = JSON.parse(notesBytes.toString('utf8'));
  if (notes.length !== manifest.posts && !approved) throw Error('RedBook post count mismatch');
  const references = new Set(notes.flatMap(note => [note.cover, ...(note.images || [])]).filter(Boolean)
    .map(reference => `redbook/${reference.replace(/^\.\//, '')}`));
  const plan = [], seen = new Set();
  let imageBytes = 0;
  const excluded = [];
  for (const file of manifest.files) {
    if (approved && removed.has(file.sha256)) { excluded.push(file); continue; }
    if (!/^redbook\/images\/posts\/[a-z0-9_-]+\/\d+\.(jpe?g|png|webp)$/i.test(file.path)
      || seen.has(file.path) || !references.has(file.path)
      || !/^[a-f0-9]{64}$/.test(file.sha256) || !Number.isSafeInteger(file.bytes) || file.bytes <= 0) {
      throw Error('Invalid or unreferenced RedBook image entry');
    }
    seen.add(file.path);
    plan.push({ relative: file.path, expectedHash: file.sha256, expectedBytes: file.bytes });
    imageBytes += file.bytes;
  }
  if (seen.size !== references.size || imageBytes !== manifest.bytes - excluded.reduce((total, file) => total + file.bytes, 0)) throw Error('Incomplete RedBook image manifest');
  const generatedManifest = { ...manifest, posts: notes.length, images: seen.size, bytes: imageBytes, notes_sha256: sha(notesBytes), files: manifest.files.filter(file => !excluded.includes(file)) };
  for (const relative of ['LICENSE', 'NOTICE', 'DISCLAIMER.md', 'README.md', 'redbook/post-media.manifest.json']) {
    plan.push({ relative });
  }
  // Validate the complete plan before writing anything, including destination conflicts.
  for (const item of plan) {
    item.source = path.join(sourceRoot, item.relative);
    item.destination = path.join(destinationRoot, item.relative);
    noLinks(root, item.source); noLinks(root, item.destination);
    const bytes = item.relative === 'redbook/post-media.manifest.json' && approved
      ? Buffer.from(JSON.stringify(generatedManifest, null, 2) + '\n') : fs.readFileSync(item.source);
    item.generatedBytes = item.relative === 'redbook/post-media.manifest.json' && approved ? bytes : null;
    item.hash = sha(bytes);
    if (!bytes.length || (item.expectedHash && (item.hash !== item.expectedHash || bytes.length !== item.expectedBytes))) {
      throw Error(`Missing or corrupt packaged media: ${item.relative}`);
    }
    item.exists = fs.existsSync(item.destination);
    if (item.exists) {
      const current = sha(fs.readFileSync(item.destination));
      if (current === item.hash) continue;
      // Text-only reviews change notes_sha256, even when all photos are unchanged.
      // Only replace a byte-exact previous generated manifest, never a user edit.
      const previous = review?.previous_generated_redbook_index_sha256;
      if (!item.generatedBytes || (current !== sha(fs.readFileSync(item.source))
        && !(Array.isArray(previous) && previous.includes(current)))) {
        throw Error(`Existing generated asset differs: ${item.relative}`);
      }
      item.replaceOwnedManifest = current;
    }
  }
  // Purge exact reviewed bytes in both source and generated output locations.
  // A pre-existing user replacement is never deleted on a filename match.
  const purge = [];
  for (const entry of excluded) for (const folder of [sourceRoot, destinationRoot]) {
    const target = path.join(folder, entry.path);
    noLinks(root, target);
    if (fs.existsSync(target) && sha(fs.readFileSync(target)) === entry.sha256) purge.push(target);
  }
  if (checkOnly && purge.length) throw Error('Removed images remain in generated media; run the normal media preparation');
  if (!checkOnly) for (const target of purge) fs.unlinkSync(target);
  let copied = 0;
  if (!checkOnly) for (const item of plan) {
    if (item.replaceOwnedManifest) {
      noLinks(root, item.destination);
      if (sha(fs.readFileSync(item.destination)) !== item.replaceOwnedManifest) {
        throw Error(`Generated manifest changed during preparation: ${item.relative}`);
      }
      fs.writeFileSync(item.destination, item.generatedBytes);
    }
    if (!item.exists) {
      fs.mkdirSync(path.dirname(item.destination), { recursive: true });
      if (item.generatedBytes) fs.writeFileSync(item.destination, item.generatedBytes, { flag: 'wx' });
      else fs.copyFileSync(item.source, item.destination, fs.constants.COPYFILE_EXCL);
      copied++;
    }
    if (sha(fs.readFileSync(item.destination)) !== item.hash) throw Error(`Static media copy mismatch: ${item.relative}`);
  }
  return { passed: true, checkOnly, images: seen.size, bytes: imageBytes, copied,
    scope: 'Generated public/cdn post images and original notices only' };
}

if (path.resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(prepareRedbookStaticMedia(process.cwd(), { checkOnly: process.argv.includes('--check-only') })));
}
