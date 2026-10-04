import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  makeIsolatedDirs,
  resolveKiloCommand,
  resolveOpenCodeCommand,
  resolveOpenCodeV2Command,
  spawnCollect,
} from './opencode-smoke-helpers.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoPlugin = path.join(repoRoot, '.opencode/plugins/index.js');

const shimSource = (markerPath) => `
import plugin from ${JSON.stringify(pathToFileURL(repoPlugin).href)};
import fs from 'node:fs';
const marker = ${JSON.stringify(markerPath)};
export default {
  ...plugin,
  async setup(ctx) {
    fs.appendFileSync(marker, 'setup\\n');
    return plugin.setup(ctx);
  },
  async server(input, options) {
    fs.appendFileSync(marker, 'server\\n');
    return plugin.server(input, options);
  },
};
`;

const discoveryEnv = (dirs, home = dirs.home) => ({
  PATH: process.env.PATH,
  HOME: home,
  XDG_CONFIG_HOME: dirs.xdgConfig,
  XDG_DATA_HOME: dirs.data,
  XDG_STATE_HOME: dirs.state,
  XDG_CACHE_HOME: dirs.cache,
  MYAI_PLUGIN_DEBUG: '1',
});

const writeShim = async (filePath, markerPath) => {
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  await fs.promises.writeFile(filePath, shimSource(markerPath), 'utf8');
};

const readMarker = async (markerPath) => {
  try {
    return await fs.promises.readFile(markerPath, 'utf8');
  } catch {
    return '';
  }
};

test('loader contract: V1 calls server() on the hybrid default export', { timeout: 120_000 }, async (t) => {
  if (process.env.CI) return t.skip('local binary test');

  const opencode = await resolveOpenCodeCommand();
  if (!opencode) return t.skip('set MYAI_OPENCODE_BIN to run the V1 loader test');
  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'myai-loader-v1-'));
  t.after(() => fs.promises.rm(tempDir, { recursive: true, force: true }));

  const dirs = await makeIsolatedDirs(tempDir);
  const marker = path.join(tempDir, 'marker.txt');
  await writeShim(path.join(dirs.project, '.opencode/plugins/index.js'), marker);

  await spawnCollect(
    opencode,
    ['run', '--dir', dirs.project, '-m', 'fake/provider', 'hi', '--log-level', 'DEBUG'],
    { env: discoveryEnv(dirs), timeout: 90_000, maxBuffer: 10 * 1024 * 1024 },
  ).catch(() => {});

  const markerText = await readMarker(marker);
  assert.match(markerText, /server/, `expected server() call, got: ${JSON.stringify(markerText)}`);
});

test('loader contract: V2 calls setup() on the hybrid default export', { timeout: 120_000 }, async (t) => {
  if (process.env.CI) return t.skip('local binary test');

  const opencodeV2 = await resolveOpenCodeV2Command();
  if (!opencodeV2) return t.skip('set MYAI_OPENCODE_V2_BIN to run the V2 loader test');

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'myai-loader-v2-'));
  t.after(() => fs.promises.rm(tempDir, { recursive: true, force: true }));

  const dirs = await makeIsolatedDirs(tempDir);
  const marker = path.join(tempDir, 'marker.txt');
  await writeShim(path.join(dirs.project, '.opencode/plugins/index.js'), marker);

  await spawnCollect(
    opencodeV2,
    ['run', '--standalone', '-m', 'fake/provider', 'hi'],
    { env: discoveryEnv(dirs), cwd: dirs.project, timeout: 90_000, maxBuffer: 10 * 1024 * 1024 },
  ).catch(() => {});

  const markerText = await readMarker(marker);
  assert.match(markerText, /setup/, `expected setup() call, got: ${JSON.stringify(markerText)}`);
  assert.doesNotMatch(markerText, /server/, `V2 must not call server(): ${JSON.stringify(markerText)}`);
});

test('loader contract: KiloCode calls server() on the hybrid default export', { timeout: 120_000 }, async (t) => {
  if (process.env.CI) return t.skip('local binary test');

  const kilo = await resolveKiloCommand();
  if (!kilo) return t.skip('set MYAI_KILO_BIN to run the KiloCode loader test');

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'myai-loader-kilo-'));
  t.after(() => fs.promises.rm(tempDir, { recursive: true, force: true }));

  const dirs = await makeIsolatedDirs(tempDir);
  const marker = path.join(tempDir, 'marker.txt');
  await writeShim(path.join(dirs.project, '.kilo/plugin/index.js'), marker);

  // KiloCode's launcher needs the real HOME to locate its own binary; only the
  // XDG dirs are isolated.
  await spawnCollect(
    kilo,
    ['run', '--dir', dirs.project, '-m', 'fake/provider', 'hi'],
    { env: discoveryEnv(dirs, os.homedir()), timeout: 90_000, maxBuffer: 10 * 1024 * 1024 },
  ).catch(() => {});

  const markerText = await readMarker(marker);
  assert.match(markerText, /server/, `expected server() call, got: ${JSON.stringify(markerText)}`);
});
