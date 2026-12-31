import { documentRequests, paperCall } from './paper';
import { paperBridge } from './paper-native';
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
import { gitCall } from './git';
import { folderBridge } from './folders-native';
import { launcherCall } from './launcher-sdk';
import { mcpCall } from './mcp';
import { native } from './native';
import { NET_OPEN_MAX, netFetch } from './net';
import { networkCall } from './network';
import { networkBridge } from './network-native';
import { sshCall } from './ssh';
import { gitBridge, sshBridge, sshKeys } from './ssh-native';
import { netSocket, netStream, type Session, type Socket } from './stream';
import { notifyCall } from './notify';
import { folderGrants, fsCall, jobCall, saveState, secrets, storageCall, update } from './store';
import { notifier } from './system';
import { activityCall } from './activity';
import { transferCall } from './transfer';
import { transferBridge } from './transfer-native';

/** Open streams and sockets of each run. Their controllers stay in `requests`, so stopping the run closes them. */
const sessions = new WeakMap<Map<number, AbortController>, Map<number, Session>>();

const networkOpen = (requests: Map<number, AbortController>) => [...requests.values()].filter((c) => !documentRequests.has(c)).length;

export async function serviceCall(app: MiniApp, m: Request, requests: Map<number, AbortController>, lifetime: AbortSignal): Promise<unknown> {
  if (lifetime.aborted) throw new HostError('cancelled', 'Run ended');
  if (requests.has(m.id)) throw new HostError('conflict', 'Duplicate request');
  if (m.method.startsWith('image.') || m.method.startsWith('pdf.') || m.method === 'quickLook.show') return paperCall(paperBridge, folderGrants, app, m, requests);
  if (m.method.startsWith('storage.')) return storageCall(app.id, m.method, m.key, m.value);
  if (m.method.startsWith('fs.')) return fsCall(app.id, m.method, m.key, m.value);
  if (m.method.startsWith('folders.')) return folderCall(folderBridge, folderGrants, app.id, m.method, m.key, m.value, lifetime);
  if (m.method.startsWith('bluetooth.')) return bluetoothCall(bluetoothBridge, app.id, m.method, m.key, m.value);
  if (m.method.startsWith('network.')) return networkCall(networkBridge, m.method, m.key, m.value);
  if (m.method.startsWith('ssh.')) return sshCall(sshBridge, sshKeys, m.method, m.value);
  if (m.method.startsWith('git.')) return gitCall(gitBridge, m.method, m.value);
  if (m.method.startsWith('crypto.')) return cryptoCall(cryptoBridge, app.id, m.method, m.key, m.value, lifetime);
  if (m.method.startsWith('sql.') || m.method.startsWith('kv.')) return dbCall(sqlBridge, app.id, m.method, m.key, m.value);
  if (m.method.startsWith('secrets.')) return secrets(app.id, m.method, m.key, m.value);
  if (m.method.startsWith('job.')) return jobCall(app.id, m.method, m.value);
  if (m.method.startsWith('activity.')) return activityCall(app.id, m.method, m.value);
  // The body comes from this app's files, never from the request itself.
  if (m.method === 'transfer.upload') {
    const body = await fsCall(app.id, 'fs.read', m.key, undefined);
    if (lifetime.aborted) throw new HostError('cancelled', 'Run ended');
    return transferCall(transferBridge, app.id, m.method, m.key, { ...(m.value as object), body });
  }
  if (m.method.startsWith('transfer.')) return transferCall(transferBridge, app.id, m.method, m.key, m.value);
  if (m.method === 'run.save') return saveState(app.id, m.value);
  if (m.method === 'net.abort') {
    requests.get(Number(m.key))?.abort();
    return null;
  }
  if (m.method === 'net.read' || m.method === 'net.send' || m.method === 'net.close') {
    const id = Number(m.key);
    const session = sessions.get(requests)?.get(id);
    const gone = !session || !requests.has(id) || requests.get(id)?.signal.aborted;
    const end = () => {
      if (!session || sessions.get(requests)?.get(id) !== session) return;
      sessions.get(requests)?.delete(id);
      requests.delete(id);
    };
    if (m.method === 'net.close') {
      session?.close();
      end();
      return null;
    }
    if (gone) {
      end();
      if (m.method === 'net.read') return null;
      throw new HostError('network', 'Socket is closed');
    }
    if (m.method === 'net.send') {
      session.send?.(m.value);
      return null;
    }
    try {
      const got = await session.read((m.value as { timeout?: unknown } | undefined)?.timeout);
      if (got === null) end();
      return got;
    } catch (e) {
      // A quiet source stays open; anything else has ended it.
      if (!(e instanceof HostError && (e.code === 'timeout' || e.code === 'invalid'))) end();
      throw e;
    }
  }
  if (m.method === 'net.stream' || m.method === 'net.socket') {
    if (networkOpen(requests) >= NET_OPEN_MAX) throw new HostError('limit', `Too many requests at once (limit ${NET_OPEN_MAX})`);
    const abort = new AbortController();
    requests.set(m.id, abort);
    try {
      const made =
        m.method === 'net.stream' ? await netStream(m.key, m.value, fetch, abort) : { head: {}, session: await netSocket(m.key, m.value, (url) => new WebSocket(url) as unknown as Socket, abort) };
      if (abort.signal.aborted) {
        made.session.close();
        throw new HostError('cancelled', 'Request cancelled');
      }
      if (!sessions.has(requests)) sessions.set(requests, new Map());
      sessions.get(requests)!.set(m.id, made.session);
      abort.signal.addEventListener(
        'abort',
        () => {
          if (requests.get(m.id) !== abort) return;
          sessions.get(requests)?.delete(m.id);
          requests.delete(m.id);
        },
        { once: true },
      );
      return { ...made.head, id: String(m.id) };
    } catch (e) {
      requests.delete(m.id);
      throw e;
    }
  }
  if (m.method.startsWith('mcp.')) {
    if (networkOpen(requests) >= NET_OPEN_MAX) throw new HostError('limit', `Too many requests at once (limit ${NET_OPEN_MAX})`);
    const abort = new AbortController();
    requests.set(m.id, abort);
    try {
      return await mcpCall(fetch, m.method, m.value, abort);
    } finally {
      requests.delete(m.id);
    }
  }
  if (m.method === 'net.fetch') {
    if (networkOpen(requests) >= NET_OPEN_MAX) throw new HostError('limit', `Too many requests at once (limit ${NET_OPEN_MAX})`);
    const abort = new AbortController();
    requests.set(m.id, abort);
    try {
      return await netFetch(m.key, m.value, fetch, abort);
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
  if (m.method === 'share.file') {
    const file = await fsCall(app.id, 'fs.read', m.key, undefined);
    if (lifetime.aborted) throw new HostError('cancelled', 'Run ended');
    return deviceCall(native, m.method, m.key, file);
  }
  return deviceCall(native, m.method, m.key, m.value);
}
