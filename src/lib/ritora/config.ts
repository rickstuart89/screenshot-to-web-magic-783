/**
 * Browser-safe API configuration.
 * The RITORA API is part of this project and is served under /api/public/v1.
 * Setting VITE_RITORA_API_BASE_URL points the website at another server with the same contract.
 * Tokens and secrets never live here.
 */
const env = import.meta.env as Record<string, string | undefined>;
const configured = env['VITE_RITORA_API_BASE_URL'];
const external = typeof configured === 'string' && configured.trim() !== '' ? configured.trim().replace(/\/+$/, '') : null;

/** True when the website talks to the API inside this project instead of a remote one. */
export const USES_BUILT_IN_API = external === null;

/** Where the API lives: a full address for a remote server, a path on this site otherwise. */
export const API_BASE_URL = external ?? '/api/public/v1';
