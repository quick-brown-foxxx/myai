import test from 'node:test';
import assert from 'node:assert/strict';

test('root plugin exposes one hybrid default export for V1 and V2', async () => {
  /*
  Scenario: The packaged root entrypoint serves both OpenCode runtimes
    Given the root plugin module
    When a host imports it
    Then it exposes exactly one default export
    And that export carries an id, a V2 setup function, and a V1 server function
  */
  const module = await import('../.opencode/plugins/index.js');

  assert.deepEqual(Object.keys(module), ['default']);
  assert.equal(typeof module.default.id, 'string');
  assert.equal(typeof module.default.setup, 'function');
  assert.equal(typeof module.default.server, 'function');
});

test('feature modules are implementation only, not plugin entrypoints', async () => {
  /*
  Scenario: V2 local discovery walks into .opencode/plugins/<feature>/index.js
    Given the feature entrypoint and shared core modules
    When OpenCode V2 evaluates them as plugin candidates
    Then none of them exposes a default export
    And the entrypoint modules export only plain functions
  */
  const entryModules = [
    await import('../.opencode/plugins/using-my-skills/index.js'),
    await import('../.opencode/plugins/gpt5-style-helper/index.js'),
  ];
  const coreModules = [
    await import('../.opencode/plugins/using-my-skills/core.js'),
    await import('../.opencode/plugins/gpt5-style-helper/core.js'),
  ];

  for (const module of [...entryModules, ...coreModules]) {
    assert.equal('default' in module, false);
  }

  for (const module of entryModules) {
    const nonFunctions = Object.entries(module)
      .filter(([, value]) => typeof value !== 'function')
      .map(([name]) => name);
    assert.deepEqual(nonFunctions, []);
  }
});
