/**
 * KiloCode canonical plugin entrypoint.
 *
 * KiloCode discovers plugins via {plugin,plugins}/*.{ts,js} in .kilo/ and
 * .kilocode/ config directories. This file is the canonical KiloCode
 * entrypoint; all implementation lives in .opencode/plugins/ to avoid
 * duplication.
 *
 * KiloCode V1 calls the default export's `server(input, options)` hook.
 * KiloCode V2 would call `setup(ctx)`, which the shared hybrid entrypoint
 * already provides.
 */

export { default } from '../../.opencode/plugins/index.js';
