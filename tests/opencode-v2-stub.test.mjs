import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isolatedEnv,
  makeIsolatedDirs,
  packAndInstallPlugin,
  resolveRuntime,
  spawnCollect,
  writeInstalledBootstrapSkill,
} from './opencode-smoke-helpers.mjs';
import { startStubProvider } from './opencode-stub-server.mjs';

const repoRoot = fileURLToPath(new URL('../', import.meta.url));

async function setup(t, envVar, names, expectedVersion) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'myai-plugin-smoke-'));
  t.after(() => fs.rm(tempDir, { recursive: true, force: true }));
  const dirs = await makeIsolatedDirs(tempDir);
  const runtime = await resolveRuntime(dirs, envVar, names, expectedVersion);
  if (!runtime) {
    t.skip(`No compatible CLI found. Set ${envVar} to its executable.`);
    return null;
  }

  t.diagnostic(`${runtime.command}: ${runtime.version}`);
  const stub = await startStubProvider();
  t.after(() => stub.close());

  const config = {
    providers: {
      stub: {
        package: '@opencode/ai/providers/openai-compatible',
        settings: { baseURL: stub.url, apiKey: 'stub' },
        models: { 'gpt-5-stub': {} },
      },
    },
  };
  return { tempDir, dirs, runtime, stub, config };
}

async function run({ dirs, runtime }, cwd, env = isolatedEnv(dirs)) {
  return spawnCollect(runtime.command, [
    'run', '--standalone', '-m', 'stub/gpt-5-stub', 'Reply with a short greeting.',
  ], { env, cwd, timeout: 20_000, maxBuffer: 1024 * 1024 });
}

test('OpenCode V2 loads the packed plugin and sends both features to a local provider', { timeout: 90_000 }, async (t) => {
  const fixture = await setup(t, 'MYAI_OPENCODE_V2_BIN', ['opencode-v2', 'opencode2', 'opencode'], /(?:^|\s)v?2\./);
  if (!fixture) return;

  const { tempDir, dirs, config, stub } = fixture;
  const installed = await packAndInstallPlugin(repoRoot, tempDir);
  const proofToken = 'MYAI_RESOLVED_CONFIG_DIR_SKILL';
  await writeInstalledBootstrapSkill(dirs.opencodeConfig, proofToken);
  assert.ok(installed.packedFiles.includes('skills/using-my-skills/SKILL.md'));
  assert.ok(installed.packedFiles.includes('.opencode/myai-plugin/using-my-skills/core.js'));

  config.plugins = [{
    package: pathToFileURL(installed.packageDir).href,
    options: { usingMySkills: { enabled: true }, gpt5StyleHelper: { enabled: true } },
  }];
  await fs.writeFile(path.join(dirs.project, 'opencode.json'), JSON.stringify(config));
  await run(fixture, dirs.project, {
    ...isolatedEnv(dirs),
    OPENCODE_CONFIG_DIR: dirs.opencodeConfig,
  });

  assert.ok(stub.requests.some((request) => {
    const prompt = JSON.stringify(request.messages?.filter((message) => message.role === 'system') ?? []);
    return ['MYAI_SKILLS_BOOTSTRAP', proofToken, 'MYAI_GPT5_STYLE_HELPER'].every((marker) => prompt.includes(marker));
  }), 'one system prompt must contain the selected bootstrap and the style helper');
});

test('OpenCode V2 local discovery loads only the project plugin entrypoint', { timeout: 90_000 }, async (t) => {
  const fixture = await setup(t, 'MYAI_OPENCODE_V2_BIN', ['opencode-v2', 'opencode2', 'opencode'], /(?:^|\s)v?2\./);
  if (!fixture) return;

  const { dirs, config, stub } = fixture;
  await fs.cp(path.join(repoRoot, '.opencode/plugins'), path.join(dirs.project, '.opencode/plugins'), { recursive: true });
  await fs.cp(path.join(repoRoot, '.opencode/myai-plugin'), path.join(dirs.project, '.opencode/myai-plugin'), { recursive: true });
  const bundledSkill = path.join('skills', 'using-my-skills', 'SKILL.md');
  await fs.mkdir(path.join(dirs.project, path.dirname(bundledSkill)), { recursive: true });
  await fs.copyFile(path.join(repoRoot, bundledSkill), path.join(dirs.project, bundledSkill));
  await fs.writeFile(path.join(dirs.project, 'opencode.json'), JSON.stringify(config));

  await run(fixture, dirs.project);

  assert.match(stub.requestText(), /MYAI_SKILLS_BOOTSTRAP/);
  const log = await fs.readFile(path.join(dirs.data, 'opencode', 'log', 'opencode.log'), 'utf8');
  assert.doesNotMatch(log, /failed to load plugin/);
});

test('Kilo V2 discovers the project plugin and sends the bundled bootstrap to a local provider', { timeout: 30_000 }, async (t) => {
  const fixture = await setup(t, 'MYAI_KILO_BIN', ['kilo2', 'kilo'], /^kilo2\s|(?:^|\s)v?2\./);
  if (!fixture) return;

  const { dirs, config, stub } = fixture;
  await fs.cp(path.join(repoRoot, '.kilo2'), path.join(dirs.project, '.kilo2'), { recursive: true });
  await fs.cp(path.join(repoRoot, '.opencode/plugins'), path.join(dirs.project, '.opencode/plugins'), { recursive: true });
  await fs.cp(path.join(repoRoot, '.opencode/myai-plugin'), path.join(dirs.project, '.opencode/myai-plugin'), { recursive: true });
  const bundledSkill = path.join('skills', 'using-my-skills', 'SKILL.md');
  await fs.mkdir(path.join(dirs.project, path.dirname(bundledSkill)), { recursive: true });
  await fs.copyFile(path.join(repoRoot, bundledSkill), path.join(dirs.project, bundledSkill));
  await fs.writeFile(path.join(dirs.project, 'kilo2.json'), JSON.stringify(config));
  await run(fixture, dirs.project);

  const requests = stub.requestText();
  assert.ok(requests.includes('MYAI_SKILLS_BOOTSTRAP') && requests.includes('## Workflow Routes'),
    'the provider must receive the bundled bootstrap');
});
