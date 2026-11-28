import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Source contracts only: runnable on a clean checkout without npm ci or js-yaml.
// These checks describe the current lightweight workflow, not a full rebuild.
const root = path.resolve(import.meta.dirname, '../..');
const source = fs.readFileSync(path.join(root, '.github/workflows/lightweight-checks.yml'), 'utf8').replace(/\r\n?/g, '\n');
const active = source.split('\n').filter(line => !/^\s*#/.test(line)).join('\n');

function assertToolTestCoverage(text) {
  assert.match(text, /node --test tools\/release\/test_\*\.mjs tools\/reviews\/test_\*\.mjs(?:\s|$)/,
    'CI must discover both complete source-only tool test groups');
  assert.doesNotMatch(text, /node --test[^\n]*(?:--test-skip-pattern|--test-name-pattern)/,
    'Do not silently narrow tool test coverage');
}

function requireCommand(command) {
  assert.ok(active.includes(command), `Missing lightweight check: ${command}`);
}

test('lightweight workflow runs on push, pull requests and manual dispatch with read-only permissions', () => {
  for (const event of ['push', 'pull_request', 'workflow_dispatch']) {
    assert.match(active, new RegExp(`^  ${event}:\\s*$`, 'm'));
  }
  assert.match(active, /^permissions:\n  contents: read\n(?:\s*\n)*jobs:/m);
  assert.doesNotMatch(active, /pull_request_target|write-all|contents:\s*write|id-token:\s*write/);
});

test('third-party actions stay SHA-pinned and checkout does not persist credentials', () => {
  const actions = [...active.matchAll(/^\s+- uses: (\S+)/gm)].map(match => match[1]);
  assert.equal(actions.length, 3);
  for (const action of actions) assert.match(action, /^actions\/(checkout|setup-node|setup-python)@[a-f0-9]{40}$/);
  assert.match(active, /- uses: actions\/checkout@[a-f0-9]{40}[^\n]*\n\s+with:\n\s+persist-credentials: false/);
});

test('source checks use bounded supported runtimes without browser downloads', () => {
  assert.match(active, /^    runs-on: ubuntu-24\.04$/m);
  assert.match(active, /^    timeout-minutes: 25$/m);
  assert.match(active, /node-version: '24\.14\.0'/);
  assert.match(active, /python-version: '3\.11\.9'/);
  assert.match(active, /PUPPETEER_SKIP_DOWNLOAD: 'true'/);
  assert.doesNotMatch(active, /playwright install|puppeteer browsers install|secrets\./);
});

test('both release and review tool source contracts actually run in CI', () => {
  assertToolTestCoverage(active);
  for (const folder of ['tools/release', 'tools/reviews']) {
    assert.ok(fs.readdirSync(path.join(root, folder)).some(name => /^test_.*\.mjs$/.test(name)));
  }
});

test('a bootstrap-only or filtered replacement cannot satisfy tool-test coverage', () => {
  assert.throws(() => assertToolTestCoverage('node --test tools/reviews/test_review_bootstrap.mjs'));
  assert.throws(() => assertToolTestCoverage('node --test tools/release/test_*.mjs tools/reviews/test_*.mjs --test-skip-pattern regression'));
});

test('source, publication inventory and metadata screening remain real gates', () => {
  for (const command of [
    'node tools/release/check_source.mjs',
    'python tools/media/publication_inventory.py --check',
    'python -m unittest tools.release.test_audit_public_history -v',
    'python -m unittest tools.release.test_audit_tracked_image_metadata tools.release.test_audit_media_archive_metadata -v',
    'node --test tools/media/test_capture_safety.mjs',
  ]) requireCommand(command);
  assert.doesNotMatch(active, /publication_inventory\.py --write|continue-on-error:\s*true/);
});

test('agent and synthetic media tests do not disappear from the lightweight workflow', () => {
  for (const command of [
    'node --test foldagent/tests/*.test.mjs',
    'python -m unittest discover -s foldagent_runtime/tests -v',
    "python -m unittest discover -s tools/media -p 'test_*.py' -v",
  ]) requireCommand(command);
});

test('locked frontend installation, TypeScript and source-only tests are retained', () => {
  for (const command of ['working-directory: foldmobilegym', 'npm ci --no-audit --no-fund',
    'npx --no-install tsc --noEmit', 'npx --no-install vitest run']) requireCommand(command);
  for (const zone of ['America/New_York', 'Australia/Lord_Howe']) requireCommand(`TZ: ${zone}`);
  const excluded = [...active.matchAll(/--exclude ([\w/.-]+)/g)].map(match => match[1]).sort();
  assert.deepEqual(excluded, [
    'tests/mapHomeBootstrap.test.ts', 'tests/mapSymbolFonts.test.ts',
    'tests/redbookAvatarAssets.test.ts', 'tests/redbookPostAssets.test.ts',
  ].sort(), 'Only the four separately distributed media suites are excluded');
});
