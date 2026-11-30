export const BLOB_PREFIX = 'antarfile/';

// UUID prevents filename collisions without exposing a sequential identifier.
const VALID_PATH = /^antarfile\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}--[^/\\]{1,220}$/i;

export function isValidPathname(pathname) {
  return typeof pathname === 'string' && VALID_PATH.test(pathname);
}

export function displayName(pathname) {
  if (!isValidPathname(pathname)) return 'File';
  return pathname.substring(BLOB_PREFIX.length + 38); // UUID (36 chars) + "--" (2)
}
