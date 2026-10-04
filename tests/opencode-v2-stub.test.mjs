import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  makeIsolatedDirs,
  resolveOpenCodeV2Command,
  spawnCollect,
} from './opencode-smoke-helpers.mjs';
import { startStubProvider } from './opencode-stub-server.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const makeV2Env = (dirs) => ({
  PATH: process.env.PATH,
  HOME: dirs.home,
  XDG_CONFIG_HOME: dirs.xdgConfig,
  XDG_DATA_HOME: dirs.data,
  XDG_STATE_HOME: dirs.state,
  XDG_CACHE_HOME: dirs.cache,
});

const writeGlobalProviderConfig = async (dirs, baseURL) => {
  const configPath = path.join(dirs.xdgConfig, 'opencode', 'opencode.json');
  await fs.promises.mkdir(path.dirname(configPath), { recursive: true });
  await fs.promises.writeFile(configPath, JSON.stringify({
    $schema: 'https://opencode.ai/config.json',
    providers: {
      stub: {
        package: '@opencode/ai/providers/openai-compatible',
        settings: { baseURL, apiKey: 'stub' },
        models: { 'gpt-5-stub': {} },
      },
    },
  }, null, 2), 'utf8');
};

const runV2 = async (opencodeV2, cwd, dirs, args) =>
  spawnCollect(opencodeV2, args, {
    env: makeV2Env(dirs),
    cwd,
    timeout: 120_000,
    maxBuffer: 10 * 1024 * 1024,
  }).catch((error) => error);

test('V2 end-to-end: hybrid plugin injects the myai bootstrap through a real CLI', { timeout: 180_000 }, async (t) => {
  const opencodeV2 = await resolveOpenCodeV2Command();
  if (!opencodeV2) return t.skip('set MYAI_OPENCODE_V2_BIN to run the V2 integration test');

  const stub = await startStubProvider();
  t.after(() => stub.close());

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'myai-v2-bootstrap-'));
  t.after(() => fs.promises.rm(tempDir, { recursive: true, force: true }));
  const dirs = await makeIsolatedDirs(tempDir);
  await writeGlobalProviderConfig(dirs, stub.url);

  await runV2(opencodeV2, repoRoot, dirs, [
    'run', '--standalone', '--agent', 'orchestrator', '-m', 'stub/gpt-5-stub',
    'Reply with the marker you were given.',
  ]);

  assert.match(
    stub.requestText(),
    /You have the myai skill set\./,
    'the provider request must contain the injected bootstrap',
  );
});

test('V2 end-to-end: hybrid plugin injects the GPT-5 style helper through a real CLI', { timeout: 180_000 }, async (t) => {
  const opencodeV2 = await resolveOpenCodeV2Command();
  if (!opencodeV2) return t.skip('set MYAI_OPENCODE_V2_BIN to run the V2 integration test');

  const stub = await startStubProvider();
  t.after(() => stub.close());

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'myai-v2-gpt5-'));
  t.after(() => fs.promises.rm(tempDir, { recursive: true, force: true }));
  const dirs = await makeIsolatedDirs(tempDir);
  await writeGlobalProviderConfig(dirs, stub.url);

  // Bake plugin options through a project-local wrapper so V2 local discovery
  // loads the hybrid entrypoint with GPT-5 helper enabled.
  const entry = path.join(dirs.project, '.opencode/plugins/index.js');
  await fs.promises.mkdir(path.dirname(entry), { recursive: true });
  await fs.promises.writeFile(entry, `
import plugin from ${JSON.stringify(pathToFileURL(path.join(repoRoot, '.opencode/plugins/index.js')).href)};
export default {
  ...plugin,
  setup(ctx) {
    return plugin.setup({ ...ctx, options: { usingMySkills: { enabled: false }, gpt5StyleHelper: { enabled: true } } });
  },
};
`, 'utf8');

  await runV2(opencodeV2, dirs.project, dirs, [
    'run', '--standalone', '-m', 'stub/gpt-5-stub',
    'Reply with the marker you were given.',
  ]);

  assert.match(
    stub.requestText(),
    /MYAI_GPT5_STYLE_HELPER/,
    'the provider request must contain the injected GPT-5 style helper',
  );
});
