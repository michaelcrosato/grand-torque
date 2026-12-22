import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Something in a checkout beside this one, such as 52in1. Looks upwards, so that it's found from a worktree as well. */
export function beside(name) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (let dir = here; dir !== path.dirname(dir); dir = path.dirname(dir)) if (existsSync(path.join(dir, name))) return path.join(dir, name);
  return path.resolve(here, '../../../..', name);
}
