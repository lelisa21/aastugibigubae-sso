import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { MockUser, Store } from './types';

const DATA_FILE = path.resolve(process.cwd(), 'src/data/mock-data.json');

export async function readStore(): Promise<Store> {
  const raw = await readFile(DATA_FILE, 'utf8');
  return JSON.parse(raw) as Store;
}

export function publicUser(user: MockUser) {
  const { password: _password, ...publicProfile } = user;
  return publicProfile;
}


