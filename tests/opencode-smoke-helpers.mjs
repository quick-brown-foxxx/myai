import { execFile, spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const smokeModel = process.env.MYAI_OPENCODE_SMOKE_MODEL || 'kilo/openai/gpt-5.6-luna';
export const smokeProofToken = 'MYAI_RESOLVED_CONFIG_DIR_SKILL';

export async function resolveOpenCodeCommand() {
  if (process.env.MYAI_OPENCODE_BIN) return process.env.MYAI_OPENCODE_BIN;

  const voltaPackageBinary = await findVoltaPackageBinary();
  if (voltaPackageBinary) return voltaPackageBinary;

  const candidate = await findCommand('opencode');
  if (!candidate) return null;

  return await findWrapperExecTarget(candidate) || candidate;
}

export async function resolveBinary(envVar, names) {
  if (process.env[envVar]) return process.env[envVar];

  for (const name of names) {
    const candidate = await findCommand(name);
    if (candidate) return await findWrapperExecTarget(candidate) || candidate;
  }

  return null;
}

export const resolveOpenCodeV2Command = () =>
  resolveBinary('MYAI_OPENCODE_V2_BIN', ['opencode-v2', 'opencode2']);

export const resolveKiloCommand = () =>
  resolveBinary('MYAI_KILO_BIN', ['kilo']);

export async function getOpencodeVersion(opencode) {
  try {
    const { stdout } = await execFileAsync(opencode, ['--version'], { timeout: 30_000 });
    return stdout.trim();
  } catch {
    return null;
  }
}

export async function findExistingOpenCodeAuth() {
  const dataHome = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local/share');
  const authPath = path.join(dataHome, 'opencode/auth.json');

  try {
    const stat = await fs.promises.stat(authPath);
    return stat.isFile() ? authPath : null;
  } catch {
    return null;
  }
}

export async function preflightOpenCodeSmoke(t, { opencode, model }) {
  t.diagnostic(`opencode binary: ${opencode}`);

  const version = await getOpencodeVersion(opencode);
  assert.ok(version, `opencode CLI did not answer --version: ${opencode}`);
  t.diagnostic(`opencode version: ${version}`);

  const authPath = await findExistingOpenCodeAuth();
  assert.ok(authPath, 'no local opencode auth.json found; run `opencode auth login` first');
  t.diagnostic(`opencode auth: ${authPath}`);

  t.diagnostic(
    `smoke model: ${model}${process.env.MYAI_OPENCODE_SMOKE_MODEL ? ' (from MYAI_OPENCODE_SMOKE_MODEL)' : ' (default)'}`,
  );

  return { opencode, version, authPath };
}

export async function makeIsolatedDirs(tempDir) {
  const dirs = {
    home: path.join(tempDir, 'home'),
    xdgConfig: path.join(tempDir, 'xdg-config'),
    data: path.join(tempDir, 'data'),
    state: path.join(tempDir, 'state'),
    cache: path.join(tempDir, 'cache'),
    opencodeConfig: path.join(tempDir, 'opencode-config'),
    project: path.join(tempDir, 'project'),
  };

  await Promise.all(Object.values(dirs).map((dir) => fs.promises.mkdir(dir, { recursive: true })));
  return dirs;
}

export async function copyOnlyAuth(sourceAuthPath, dataDir) {
  const targetAuthPath = path.join(dataDir, 'opencode/auth.json');

  await fs.promises.mkdir(path.dirname(targetAuthPath), { recursive: true });
  await fs.promises.copyFile(sourceAuthPath, targetAuthPath);
}

export async function writeInstalledBootstrapSkill(opencodeConfigDir, proofToken) {
  const skillPath = path.join(opencodeConfigDir, 'skills', 'using-my-skills', 'SKILL.md');

  await fs.promises.mkdir(path.dirname(skillPath), { recursive: true });
  await fs.promises.writeFile(
    skillPath,
    [
      '---',
      'name: using-my-skills',
      'description: Test bootstrap skill used by the myai OpenCode plugin smoke test',
      '---',
      '',
      '# Smoke Bootstrap',
      '',
      `If the user asks for the myai resolver smoke proof token, reply with exactly ${proofToken}.`,
      '',
    ].join('\n'),
    'utf8',
  );
}

export async function writeTaggedSmokeAgent(opencodeConfigDir) {
  const agentPath = path.join(opencodeConfigDir, 'agents', 'myai-smoke-agent.md');

  await fs.promises.mkdir(path.dirname(agentPath), { recursive: true });
  await fs.promises.writeFile(
    agentPath,
    [
      '---',
      'description: Tagged primary agent for the myai OpenCode plugin smoke test',
      'mode: primary',
      '---',
      '',
      '> machine-readable-agent-tag: myai-smoke-agent',
      '',
      'You are a minimal smoke test agent.',
      '',
    ].join('\n'),
    'utf8',
  );
}

export async function packAndInstallPlugin(repoRoot, tempDir) {
  const { stdout } = await execFileAsync(
    'npm',
    ['pack', '--json', '--pack-destination', tempDir],
    { cwd: repoRoot, timeout: 60_000, maxBuffer: 10 * 1024 * 1024 },
  );
  const [packed] = JSON.parse(stdout);
  const appDir = path.join(tempDir, 'app');

  await fs.promises.mkdir(appDir);
  await execFileAsync('npm', ['install', '--prefix', appDir, path.join(tempDir, packed.filename)], {
    timeout: 60_000,
    maxBuffer: 10 * 1024 * 1024,
  });

  const require = createRequire(path.join(appDir, 'package.json'));

  return {
    packedFiles: packed.files.map((file) => file.path),
    resolvePackage: (specifier) => require.resolve(specifier),
  };
}

export function makeOpenCodeConfig(pluginEntries, options = {}) {
  const plugin = pluginEntries.map((entry) => {
    if (Array.isArray(entry)) return [`file://${entry[0]}`, entry[1]];
    return `file://${entry}`;
  });

  return JSON.stringify({
    $schema: 'https://opencode.ai/config.json',
    ...(options.defaultAgent ? { default_agent: options.defaultAgent } : {}),
    share: 'disabled',
    autoupdate: false,
    snapshot: false,
    plugin,
    permission: {
      bash: 'deny',
      edit: 'deny',
      write: 'deny',
    },
  });
}

export function makeIsolatedEnv(config, dirs) {
  const env = pickEnv(['PATH']);

  return {
    ...env,
    HOME: dirs.home,
    XDG_CONFIG_HOME: dirs.xdgConfig,
    XDG_DATA_HOME: dirs.data,
    XDG_STATE_HOME: dirs.state,
    XDG_CACHE_HOME: dirs.cache,
    OPENCODE_CONFIG_DIR: dirs.opencodeConfig,
    OPENCODE_DISABLE_EXTERNAL_SKILLS: '1',
    OPENCODE_DISABLE_CLAUDE_CODE_SKILLS: '1',
    OPENCODE_DISABLE_PROJECT_CONFIG: '1',
    OPENCODE_CONFIG_CONTENT: config,
    MYAI_OPENCODE_BOOTSTRAP_DEBUG: '1',
    OPENCODE: '1',
    OPENCODE_RUN_ID: 'myai-smoke',
    OPENCODE_PID: String(process.pid),
    OPENCODE_PROCESS_ROLE: 'worker',
  };
}

export async function runJson(command, args, options) {
  const { stdout, stderr } = await execFileAsync(command, args, {
    ...options,
    timeout: 60_000,
    maxBuffer: 10 * 1024 * 1024,
  });

  if (!stdout.trim()) {
    throw new Error(`runJson received empty stdout from: ${command} ${args.join(' ')}\nstderr:\n${stderr}`);
  }

  return JSON.parse(stdout);
}

export function spawnCollect(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      env: options.env,
      cwd: options.cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
    }, options.timeout);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      if (stdout.length > options.maxBuffer) child.kill('SIGTERM');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
      if (stderr.length > options.maxBuffer) child.kill('SIGTERM');
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);

      if (code === 0) {
        resolve({ stdout, stderr });
        return;
      }

      const reason = timedOut ? 'timed out' : `exited with code ${code ?? signal}`;
      const error = new Error(`Command ${reason}: ${command} ${args.join(' ')}\n${stderr}`);
      error.code = code;
      error.signal = signal;
      error.stdout = stdout;
      error.stderr = stderr;
      reject(error);
    });
  });
}

export function extractText(jsonLines) {
  return jsonLines
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((event) => event.type === 'text')
    .map((event) => event.part.text)
    .join('');
}

async function findVoltaPackageBinary() {
  try {
    const { stdout } = await execFileAsync('volta', ['which', 'opencode'], { timeout: 30_000 });
    const candidate = stdout.trim();
    if (!candidate) return null;

    await fs.promises.access(candidate, fs.constants.X_OK);
    return candidate;
  } catch {
    return null;
  }
}

async function findCommand(command) {
  try {
    const { stdout } = await execFileAsync('sh', ['-lc', `command -v ${command}`], { timeout: 30_000 });
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

async function findWrapperExecTarget(candidate) {
  try {
    const content = await fs.promises.readFile(candidate, 'utf8');
    const match = content.match(/^exec\s+(\S*opencode)(?:\s|$)/m);
    if (!match) return null;

    const target = expandHome(match[1]);
    await fs.promises.access(target, fs.constants.X_OK);
    return target;
  } catch {
    return null;
  }
}

function expandHome(target) {
  if (target.startsWith('~/')) return path.join(os.homedir(), target.slice(2));
  if (target.startsWith('$HOME/')) return path.join(os.homedir(), target.slice('$HOME/'.length));
  return target;
}

function pickEnv(names) {
  return Object.fromEntries(
    names
      .filter((name) => process.env[name] !== undefined)
      .map((name) => [name, process.env[name]]),
  );
}
