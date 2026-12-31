/** N-D05: host.mcp. Tools on a remote MCP server over Streamable HTTP, both the 2026-07-28 and the older session protocol. */
import { HostError } from './errors.ts';

export type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body?: string; signal: AbortSignal }) => Promise<Response>;

const MODERN = '2026-07-28';
const LEGACY = '2025-06-18';
const MAX = 2_000_000;
const CLIENT = { name: 'ADHDMaxx', version: '1' };

type Message = { id?: unknown; result?: any; error?: { code?: number; message?: string } };
type Target = { url: string; headers: Record<string, string>; send: Fetch; signal: AbortSignal };
type Rpc = (method: string, params: Record<string, unknown>, name?: string) => Promise<any>;

const failed = (status: number) =>
  new HostError(status === 401 || status === 403 ? 'permission' : 'network', `The MCP server answered HTTP ${status}`);

/** The reply to `id`, from a JSON body or an event stream that may stay open. */
async function reply(response: Response, id: number): Promise<Message | undefined> {
  const stream = response.headers.get('content-type')?.includes('text/event-stream');
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  let text = reader ? '' : await response.text();
  const find = (data: string): Message | undefined => {
    try {
      const parsed = JSON.parse(data);
      return (Array.isArray(parsed) ? parsed : [parsed]).find((m) => m?.id === id);
    } catch {
      return undefined;
    }
  };
  const event = () => {
    const events = text.split(/\r?\n\r?\n/);
    for (const e of events) {
      const data = e.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart()).join('\n');
      const found = data ? find(data) : undefined;
      if (found) return found;
    }
    return undefined;
  };
  while (reader) {
    const { done, value } = await reader.read();
    text += done ? decoder.decode() : decoder.decode(value, { stream: true });
    if (text.length > MAX) {
      await reader.cancel();
      throw new HostError('limit', 'The MCP reply is larger than 2 MB');
    }
    const found = stream ? event() : undefined;
    if (found) {
      await reader.cancel();
      return found;
    }
    if (done) break;
  }
  if (text.length > MAX) throw new HostError('limit', 'The MCP reply is larger than 2 MB');
  return stream ? event() : find(text);
}

async function post(t: Target, body: object, extra: Record<string, string>) {
  return t.send(t.url, {
    method: 'POST',
    headers: { ...t.headers, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...extra },
    body: JSON.stringify(body),
    signal: t.signal,
  });
}

function result(message: Message | undefined) {
  if (!message) throw new HostError('failed', 'The MCP server sent no reply');
  if (message.error) throw new HostError('failed', String(message.error.message ?? message.error.code));
  if (message.result?.resultType === 'input_required') throw new HostError('unsupported', 'This tool asks follow-up questions, which are not supported');
  return message.result ?? {};
}

function modern(t: Target): Rpc {
  let id = 0;
  return async (method, params, name) => {
    const _meta = {
      'io.modelcontextprotocol/protocolVersion': MODERN,
      'io.modelcontextprotocol/clientInfo': CLIENT,
      'io.modelcontextprotocol/clientCapabilities': {},
    };
    const n = ++id;
    const response = await post(t, { jsonrpc: '2.0', id: n, method, params: { ...params, _meta } }, {
      'MCP-Protocol-Version': MODERN,
      'Mcp-Method': method,
      ...(name ? { 'Mcp-Name': name } : {}),
    });
    const message = await reply(response, n);
    if (!response.ok && !message?.error) throw failed(response.status);
    return result(message);
  };
}

async function legacy(t: Target): Promise<{ rpc: Rpc; close: () => Promise<void> }> {
  let id = 0;
  const headers: Record<string, string> = {};
  const rpc: Rpc = async (method, params) => {
    const n = ++id;
    const response = await post(t, { jsonrpc: '2.0', id: n, method, params }, headers);
    if (!response.ok) throw failed(response.status);
    const session = response.headers.get('mcp-session-id');
    if (session) headers['Mcp-Session-Id'] = session;
    return result(await reply(response, n));
  };
  const hello = await rpc('initialize', { protocolVersion: LEGACY, capabilities: {}, clientInfo: CLIENT });
  headers['MCP-Protocol-Version'] = String(hello.protocolVersion ?? LEGACY);
  await (await post(t, { jsonrpc: '2.0', method: 'notifications/initialized' }, headers)).text();
  const close = async () => {
    if (!headers['Mcp-Session-Id']) return;
    try {
      await t.send(t.url, { method: 'DELETE', headers: { ...t.headers, ...headers }, signal: t.signal });
    } catch {
      // The server expires it.
    }
  };
  return { rpc, close };
}

async function list(rpc: Rpc) {
  const tools: unknown[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 20; page++) {
    const got = await rpc('tools/list', cursor ? { cursor } : {});
    tools.push(...(got.tools ?? []));
    cursor = got.nextCursor;
    if (!cursor) break;
  }
  return tools;
}

export async function mcpCall(send: Fetch, method: string, value: unknown, abort: AbortController): Promise<unknown> {
  if (method !== 'mcp.tools' && method !== 'mcp.call') throw new HostError('invalid', `Unknown method ${method}`);
  const o = (value ?? {}) as Record<string, unknown>;
  if (typeof o.url !== 'string' || !/^https?:\/\//.test(o.url)) throw new HostError('invalid', 'url must start with https:// or http://');
  if (method === 'mcp.call' && (typeof o.name !== 'string' || !/^[\x21-\x7e]{1,200}$/.test(o.name))) throw new HostError('invalid', 'name is required');
  const limit = o.timeout ?? 30_000;
  if (typeof limit !== 'number' || limit < 1000 || limit > 120_000) throw new HostError('invalid', 'timeout: 1000 to 120000');
  const headers: Record<string, string> = { ...(o.headers as Record<string, string> | undefined) };
  if (typeof o.token === 'string' && o.token) headers.Authorization = `Bearer ${o.token}`;
  const t: Target = { url: o.url, headers, send, signal: abort.signal };
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    abort.abort();
  }, limit);
  let close = async () => {};
  try {
    // Listing is read-only, so it also finds the protocol; a tool is never run twice.
    let rpc = modern(t);
    let tools: unknown[];
    try {
      tools = await list(rpc);
    } catch (e) {
      if (abort.signal.aborted || (e instanceof HostError && (e.code === 'permission' || e.code === 'limit'))) throw e;
      ({ rpc, close } = await legacy(t));
      tools = await list(rpc);
    }
    if (method === 'mcp.tools') return tools;
    return await rpc('tools/call', { name: o.name, arguments: o.arguments ?? {} }, o.name as string);
  } catch (e) {
    if (late) throw new HostError('timeout', 'The MCP server did not answer in time');
    if (abort.signal.aborted) throw new HostError('cancelled', 'Cancelled');
    if (e instanceof HostError) throw e;
    throw new HostError('network', e instanceof Error ? e.message : String(e));
  } finally {
    await close();
    clearTimeout(timer);
  }
}
