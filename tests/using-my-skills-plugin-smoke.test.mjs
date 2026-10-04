import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  copyOnlyAuth,
  extractText,
  makeIsolatedDirs,
  makeIsolatedEnv,
  makeOpenCodeConfig,
  packAndInstallPlugin,
  preflightOpenCodeSmoke,
  resolveOpenCodeCommand,
  runJson,
  smokeModel,
  smokeProofToken,
  spawnCollect,
  writeInstalledBootstrapSkill,
  writeTaggedSmokeAgent,
} from './opencode-smoke-helpers.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('smoke: packed using-my-skills plugin injects bootstrap through real opencode CLI', { timeout: 180_000 }, async (t) => {
  /*
  Scenario: OpenCode loads the installed myai bootstrap plugin in an isolated local smoke
    Given a local machine with an existing OpenCode auth file
    And no global/project OpenCode config, skills, plugins, sessions, or cache are reused
    When real opencode run executes with only the packed myai default plugin available
    Then the model follows the using-my-skills content resolved from OPENCODE_CONFIG_DIR
  */
  if (process.env.CI) {
    t.skip('local smoke only; CI/CD bootstrap is out of scope');
    return;
  }

  const opencode = await resolveOpenCodeCommand();
  if (!opencode) {
    t.skip('set MYAI_OPENCODE_BIN to run the V1 smoke test');
    return;
  }
  const { authPath: existingAuthPath } = await preflightOpenCodeSmoke(t, { opencode, model: smokeModel });

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'myai-opencode-bootstrap-smoke-'));
  t.after(() => fs.promises.rm(tempDir, { recursive: true, force: true }));

  const dirs = await makeIsolatedDirs(tempDir);
  await copyOnlyAuth(existingAuthPath, dirs.data);
  await writeInstalledBootstrapSkill(dirs.opencodeConfig, smokeProofToken);
  await writeTaggedSmokeAgent(dirs.opencodeConfig);

  const installed = await packAndInstallPlugin(repoRoot, tempDir);
  const { packedFiles } = installed;
  const bootstrapEntry = installed.resolvePackage('myai');
  assert.ok(packedFiles.includes('.opencode/plugins/index.js'));
  assert.ok(packedFiles.includes('.opencode/plugins/using-my-skills/index.js'));
  assert.ok(packedFiles.includes('.opencode/plugins/using-my-skills/core.js'));
  assert.ok(packedFiles.includes('skills/using-my-skills/SKILL.md'));
  assert.ok(bootstrapEntry.startsWith(path.join(tempDir, 'app')));

  const config = makeOpenCodeConfig([bootstrapEntry], { defaultAgent: 'myai-smoke-agent' });
  const env = makeIsolatedEnv(config, dirs);
  const debugConfig = await runJson(opencode, ['debug', 'config'], { env });

  assert.deepEqual(debugConfig.plugin, [`file://${bootstrapEntry}`]);
  assert.deepEqual(debugConfig.plugin_origins, [{
    spec: `file://${bootstrapEntry}`,
    source: 'OPENCODE_CONFIG_CONTENT',
    scope: 'local',
  }]);

  t.diagnostic(`running: ${opencode} run --dir ${dirs.project} ... -m ${smokeModel}`);

  const result = await spawnCollect(
    opencode,
    [
      'run',
      '--dir', dirs.project,
      'Reply with exactly the myai resolver smoke proof token from your bootstrap instructions. No other text.',
      '-m', smokeModel,
      '--format', 'json',
      '--print-logs',
      '--log-level', 'INFO',
    ],
    { env, timeout: 120_000, maxBuffer: 10 * 1024 * 1024 },
  );

  assert.equal(extractText(result.stdout).trim(), smokeProofToken);
  assert.match(
    result.stderr,
    /\[myai-bootstrap\] selected \{"source":"/,
    'the resolver must run and select a skill (proves the injection path ran, not just model skill discovery)',
  );
});
