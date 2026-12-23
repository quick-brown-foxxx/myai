import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export function isolatedEnv(dirs) {
  return {
    PATH: process.env.PATH,
    HOME: dirs.home,
    XDG_CONFIG_HOME: dirs.xdgConfig,
    XDG_DATA_HOME: dirs.data,
    XDG_STATE_HOME: dirs.state,
    XDG_CACHE_HOME: dirs.cache,
  };
}

export async function resolveRuntime(dirs, envVar, names, expectedVersion) {
  const configured = process.env[envVar];
  for (const name of configured ? [configured] : names) {
    try {
      const { stdout } = await execFileAsync(name, ['--version'], {
        cwd: dirs.project,
        env: isolatedEnv(dirs),
        timeout: 10_000,
      });
      const version = stdout.trim();
      if (expectedVersion.test(version)) return { command: name, version };
      if (configured) throw new Error(`Unexpected version: ${version}`);
    } catch (error) {
      if (configured || error.code !== 'ENOENT') {
        throw new Error(`${envVar}: could not use ${name}: ${error.message}`, { cause: error });
      }
    }
  }
  return null;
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

export async function packAndInstallPlugin(repoRoot, tempDir) {
  const { stdout } = await execFileAsync(
    'npm',
    ['pack', '--ignore-scripts', '--json', '--cache', path.join(tempDir, 'npm-cache'),
      '--pack-destination', tempDir],
    { cwd: repoRoot, timeout: 60_000, maxBuffer: 10 * 1024 * 1024 },
  );
  const [packed] = JSON.parse(stdout);
  const appDir = path.join(tempDir, 'app');
  const packageDir = path.join(appDir, 'node_modules', packed.name);

  // The runtime plugin uses only built-ins. Unpack the published layout without
  // fetching dependencies used by the repo's validator.
  await fs.promises.mkdir(packageDir, { recursive: true });
  await execFileAsync('tar', [
    '-xzf', path.join(tempDir, packed.filename), '--strip-components=1', '-C', packageDir,
  ], { timeout: 10_000 });

  return {
    packedFiles: packed.files.map((file) => file.path),
    packageDir,
  };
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
