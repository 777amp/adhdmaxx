/** Per-app secrets. The keychain cannot list keys, so names are indexed for deletion. */
import { HostError } from './errors.ts';
export type Vault = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  names(app: string): Promise<string[]>;
  saveNames(app: string, names: string[]): Promise<void>;
};
const key = (app: string, name: string) => `secret.${app}.${name}`;

export async function secretCall(vault: Vault, app: string, method: string, name: string, value?: unknown) {
  if (method === 'secrets.list') return (await vault.names(app)).sort();
  if (!/^[\w-]{1,64}$/.test(name)) throw new HostError('invalid', 'Secret names use letters, digits, _ and -');
  if (method === 'secrets.get') return vault.get(key(app, name));
  const names = await vault.names(app);
  const others = names.filter((n) => n !== name);
  if (method === 'secrets.remove') {
    await vault.remove(key(app, name));
    await vault.saveNames(app, others);
    return names.includes(name);
  }
  if (typeof value !== 'string' || value.length > 1000) throw new HostError('invalid', 'A secret is text of at most 1000 characters');
  if (others.length >= 20) throw new HostError('limit', 'Too many secrets (limit 20)');
  // Indexed first, so an interrupted write can still be cleaned up.
  await vault.saveNames(app, [...others, name]);
  await vault.set(key(app, name), value);
  return null;
}

export async function clearSecrets(vault: Vault, app: string) {
  for (const name of await vault.names(app)) await vault.remove(key(app, name));
  await vault.saveNames(app, []);
}
