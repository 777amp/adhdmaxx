/** Host calls that need no screen: shared by the run screen and called scripts. */
import type { MiniApp, Request } from './core';
import { bluetoothCall } from './bluetooth';
import { bluetoothBridge } from './bluetooth-native';
import { cryptoCall } from './crypto';
import { cryptoBridge } from './crypto-native';
import { dbCall } from './db';
import { sqlBridge } from './db-native';
import { deviceCall } from './device';
import { HostError } from './errors';
import { folderCall } from './folders';
import { folderBridge } from './folders-native';
import { launcherCall } from './launcher-sdk';
import { native } from './native';
import { NET_OPEN_MAX, netFetch } from './net';
import { networkCall } from './network';
import { networkBridge } from './network-native';
import { notifyCall } from './notify';
import { folderGrants, fsCall, jobCall, saveState, secrets, storageCall, update } from './store';
import { notifier } from './system';
import { activityCall } from './activity';
import { transferCall } from './transfer';
import { transferBridge } from './transfer-native';

export async function serviceCall(app: MiniApp, hosts: string[], m: Request, requests: Map<number, AbortController>): Promise<unknown> {
  if (m.method.startsWith('storage.')) return storageCall(app.id, m.method, m.key, m.value);
  if (m.method.startsWith('fs.')) return fsCall(app.id, m.method, m.key, m.value);
  if (m.method.startsWith('folders.')) return folderCall(folderBridge, folderGrants, app.id, m.method, m.key, m.value);
  if (m.method.startsWith('bluetooth.')) return bluetoothCall(bluetoothBridge, app.id, m.method, m.key, m.value);
  if (m.method.startsWith('network.')) return networkCall(networkBridge, m.method, m.key, m.value);
  if (m.method.startsWith('crypto.')) return cryptoCall(cryptoBridge, app.id, m.method, m.key, m.value);
  if (m.method.startsWith('sql.') || m.method.startsWith('kv.')) return dbCall(sqlBridge, app.id, m.method, m.key, m.value);
  if (m.method.startsWith('secrets.')) return secrets(app.id, m.method, m.key, m.value);
  if (m.method.startsWith('job.')) return jobCall(app.id, m.method, m.value);
  if (m.method.startsWith('activity.')) return activityCall(app.id, m.method, m.value);
  // The body comes from this app's files, never from the request itself.
  if (m.method === 'transfer.upload') {
    const body = await fsCall(app.id, 'fs.read', m.key, undefined);
    return transferCall(transferBridge, app.id, hosts, m.method, m.key, { ...(m.value as object), body });
  }
  if (m.method.startsWith('transfer.')) return transferCall(transferBridge, app.id, hosts, m.method, m.key, m.value);
  if (m.method === 'run.save') return saveState(app.id, m.value);
  if (m.method === 'net.abort') {
    requests.get(Number(m.key))?.abort();
    return null;
  }
  if (m.method === 'net.fetch') {
    if (requests.size >= NET_OPEN_MAX) throw new HostError('limit', `Too many requests at once (limit ${NET_OPEN_MAX})`);
    const abort = new AbortController();
    requests.set(m.id, abort);
    try {
      return await netFetch(m.key, m.value, hosts, fetch, abort);
    } finally {
      requests.delete(m.id);
    }
  }
  if (m.method.startsWith('launcher.')) {
    let result: unknown = null;
    await update((l) => {
      const r = launcherCall(l, m.method, m.key, m.value);
      result = r.result;
      return r.lib;
    });
    return result;
  }
  if (m.method.startsWith('notify.')) return notifyCall(notifier, app.id, m.method, m.key, m.value);
  // The path is checked and read inside this app's own files only.
  if (m.method === 'share.file') return deviceCall(native, m.method, m.key, await fsCall(app.id, 'fs.read', m.key, undefined));
  return deviceCall(native, m.method, m.key, m.value);
}
