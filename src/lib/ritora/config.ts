/**
 * Browser-safe API configuration.
 * The base address is public deployment config; tokens and secrets never live here.
 */
const env = import.meta.env as Record<string, string | undefined>;
const configured = env['VITE_RITORA_API_BASE_URL'];
const raw = typeof configured === 'string' && configured.trim() !== '' ? configured.trim() : 'https://api.manandcam.nl/api/v1';

export const API_BASE_URL = raw.replace(/\/+$/, '');
