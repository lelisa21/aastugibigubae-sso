import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { MockUser, Store } from './types';

const DATA_FILE = path.resolve(process.cwd(), 'src/data/mock-data.json');

export async function readStore(): Promise<Store> {
  const raw = await readFile(DATA_FILE, 'utf8');
  return JSON.parse(raw) as Store;
}

export async function writeStore(store: Store): Promise<void> {
  await writeFile(DATA_FILE, JSON.stringify(store, null, 2) + '\n', 'utf8');
}

export function publicUser(user: MockUser, includeInitialPassword = false) {
  const { password_hash: _passwordHash, initial_password: initialPassword, ...safe } = user;
  return includeInitialPassword ? { ...safe, initial_password: initialPassword } : safe;
}
