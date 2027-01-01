/** Types for the `host` object inside a mini-app (API version 1). */
type McpOptions = { url: string; token?: string; headers?: Record<string, string>; timeout?: number };
type GitRemoteOptions = { token?: string; username?: string; timeout?: number };
type SshFileOptions = {
  host: string;
  port?: number;
  username: string;
  password?: string;
  privateKey?: string;
  passphrase?: string;
  timeout?: number;
  acceptNewHostKey?: boolean;
  path: string;
};

export type ErrorCode = 'permission' | 'invalid' | 'limit' | 'unsupported' | 'network' | 'timeout' | 'cancelled' | 'conflict' | 'failed';
/** 'interrupted': the run ended before done(). */
export type Job = { id: string; status: 'running' | 'interrupted' | 'done'; progress: number; checkpoint: unknown; result: unknown; session: string; updated: number };
/** What a rejected host call throws. */
export interface HostError extends Error {
  code: ErrorCode;
  /** From image.batch and pdf.split: results already written before the failure. */
  completed?: unknown[];
}

export interface Photo {
  uri: string;
  width: number;
  height: number;
}

/** How a called script ended. Check `status` to narrow `result`. */
export type Outcome<T = unknown> = { logs: string[]; ms: number } & (
  | { status: 'ok'; result: T; error: null }
  | { status: 'error' | 'cancelled' | 'timeout'; result: null; error: string | null }
);

export type CapabilityName =
  | 'storage' | 'fs' | 'secrets' | 'net' | 'clipboard' | 'share' | 'device' | 'haptics' | 'photos' | 'notify' | 'location' | 'folders'
  | 'image' | 'pdf' | 'quickLook' | 'crypto' | 'kv' | 'sql' | 'launcher' | 'events' | 'ui' | 'permissions' | 'wasm' | 'worker'
  | 'run' | 'job' | 'activity' | 'transfer' | 'bluetooth' | 'network' | 'ssh' | 'mcp' | 'git';

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';
  headers?: Record<string, string>;
  body?: string;
  /** Milliseconds, 1000 to 120000; default 8000. */
  timeout?: number;
  signal?: AbortSignal;
  redirect?: 'follow' | 'manual' | 'error';
};
export type ResponseHead = { status: number; ok: boolean; headers: Record<string, string> };
export type FetchResponse = ResponseHead & { text: string; json<T = unknown>(): T };
export type StreamResponse = ResponseHead & {
  /** Text that has arrived, or null at the end. An aborted signal rejects `cancelled`. */
  read(options?: { timeout?: number }): Promise<string | null>;
  cancel(): Promise<null>;
};
export type SocketConnection = {
  send(text: string): Promise<null>;
  /** Messages that have arrived, or null once closed. */
  receive(options?: { timeout?: number }): Promise<string[] | null>;
  close(): Promise<null>;
};

export interface Position {
  latitude: number;
  longitude: number;
  accuracy: number | null;
}
export interface Events {
  appstate: 'active' | 'inactive';
  theme: 'light' | 'dark';
  location: Position;
  notification: { name: string; title: string | null; body: string | null };
}

export type Tone = 'text' | 'dim' | 'tint' | 'danger' | 'warn';
export type Align = 'start' | 'center' | 'end' | 'stretch';
export type RichRun = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  heading?: 1 | 2 | 3;
  size?: number;
  color?: string;
  background?: string;
  link?: string;
  align?: 'left' | 'center' | 'right' | 'justified';
};
export type RichSelection = { start: number; length: number };
export type RichCommand =
  | { id: number; action: 'focus' | 'blur' | 'undo' | 'redo' | 'bold' | 'italic' | 'underline' | 'strike' | 'bullet' | 'number' | 'clear' | 'copy' | 'paste' | 'cut' | 'unlink' }
  | { id: number; action: 'select'; selection: RichSelection }
  | { id: number; action: 'heading' | 'size'; value: number }
  | { id: number; action: 'color' | 'background' | 'link' | 'align'; value: string };
export type DragPayload = { kind: 'text' | 'url'; value: string } | { kind: 'image' | 'file'; file: DocumentRef };
export type DragItem = { id: string; label: string; payload: DragPayload };
export type RichEvent = { phase: 'change'; runs: RichRun[]; selection: RichSelection } | { phase: 'selection'; selection: RichSelection } | { phase: 'error'; message: string };
export type DragEvent = {
  phase: 'begin' | 'end' | 'enter' | 'leave' | 'cancel' | 'error' | 'drop' | 'move';
  payload?: DragPayload;
  source?: string;
  target?: string;
  external?: boolean;
  message?: string;
};

export type UiNode =
  | { type: 'richText'; runs: RichRun[]; revision?: number; command?: RichCommand; height?: number; label?: string; onEvent: Handler<RichEvent> }
  | {
      type: 'transfer';
      items: DragItem[];
      columns?: number;
      accept?: DragPayload['kind'][];
      label?: string;
      external?: 'import' | 'export' | 'both';
      onEvent: Handler<DragEvent>;
      onChange?: Handler<string[]>;
    }
  | { type: 'column' | 'row'; gap?: number; padding?: number; align?: Align; children?: UiNode[] }
  | { type: 'section'; title?: string; children?: UiNode[] }
  | { type: 'spacer'; size?: number }
  | { type: 'divider' }
  | { type: 'text'; value: string; style?: 'title' | 'headline' | 'body' | 'caption' | 'code'; color?: Tone; align?: 'left' | 'center' | 'right' }
  | { type: 'icon'; name: string; size?: number; color?: Tone; label?: string }
  | { type: 'image'; src: string; height?: number; label?: string }
  | { type: 'button'; title: string; onPress: Handler; style?: 'filled' | 'plain' | 'danger'; icon?: string; disabled?: boolean; label?: string }
  /** capabilities.ui 6. kind is 'bar' by default. */
  | { type: 'chart'; kind?: 'bar' | 'line' | 'area' | 'point' | 'pie'; data: { x: string; y: number }[]; height?: number; title?: string }
  /** capabilities.ui 6. Drag to reorder; onChange gets the new order. */
  | { type: 'reorder'; items: string[]; onChange: Handler<string[]> }
  /** style 'sheet' (ui 6): slides up from the bottom instead of opening at the button. */
  | { type: 'menu'; title: string; style?: 'menu' | 'sheet'; items: { title: string; onPress: Handler; icon?: string; destructive?: boolean }[] }
  /** capabilities.ui 5. Long press the children. */
  | { type: 'contextMenu'; items: { title: string; onPress: Handler; icon?: string; destructive?: boolean }[]; children?: UiNode[] }
  /** capabilities.ui 5. min 0 and max 1 by default. onChange runs when the finger lifts. */
  | { type: 'slider'; title?: string; value: number; min?: number; max?: number; step?: number; onChange: Handler<number> }
  /** capabilities.ui 5. value from 0 to 1; without it, a spinner. */
  | { type: 'progress'; title?: string; value?: number }
  | { type: 'sheet'; title?: string; open: boolean; onClose: Handler; children?: UiNode[] }
  | {
      type: 'input';
      value?: string;
      label?: string;
      placeholder?: string;
      keyboard?: 'default' | 'number' | 'decimal' | 'email' | 'url';
      secure?: boolean;
      multiline?: boolean;
      onChange?: Handler<string>;
      onSubmit?: Handler<string>;
    }
  | { type: 'toggle'; title: string; value: boolean; onChange: Handler<boolean> }
  | { type: 'stepper'; title: string; value: number; min?: number; max?: number; step?: number; onChange: Handler<number> }
  | { type: 'picker'; title: string; value?: string; options: string[]; onChange: Handler<string> }
  /** value and min are milliseconds since 1970. */
  | { type: 'datetime'; title: string; value: number; min?: number; onChange: Handler<number> }
  /** Root only. The last screen shows; remove it in onBack. */
  | { type: 'navigation'; onBack: Handler; children: Extract<UiNode, { type: 'screen' }>[] }
  | { type: 'screen'; title?: string; children?: UiNode[] };
export type Handler<T = void> = (value: T) => unknown;
export type SetState<S> = (patch?: Partial<S> | ((state: S) => Partial<S>)) => Promise<null>;

/** Local paths are relative to the installed app. Picked files use the grant id alone. */
export type DocumentRef = string | { area: 'documents' | 'assets' | 'exports' | 'user-data'; path: string } | { id: string; path?: string };
export type DocumentDestination = string | { area: 'documents' | 'assets' | 'exports'; path: string } | { id: string; path: string };
export type DocumentOptions = { signal?: AbortSignal; password?: string; passwords?: (string | null)[] };
export type PDFMark = { kind: 'note' | 'freeText' | 'highlight' | 'box'; bounds: [number, number, number, number]; text?: string };
export type PDFSheet = ({ source?: number; page: number } | { text: string }) & { rotate?: number; annotations?: PDFMark[] };
export type PDFResult = { file: Exclude<DocumentDestination, string>; pages: number };
export type PDFInfo = { encrypted: boolean } & ({ locked: true } | { locked: false; pages: number; metadata: Record<string, string>; allowsCopying: boolean });

export type ImageFields = Record<string, string | number | number[]>;
export type ImageInfo = {
  type: string;
  width: number;
  height: number;
  rawWidth: number;
  rawHeight: number;
  orientation: number;
  frames: number;
  hasAlpha: boolean;
  exif: ImageFields;
  gps: ImageFields;
  tiff: ImageFields;
  iptc: ImageFields;
};
export type ImageStep =
  | { op: 'resize'; width?: number; height?: number }
  | { op: 'thumbnail'; maxPixels: number }
  | { op: 'crop'; x?: number; y?: number; width: number; height: number }
  | { op: 'rotate'; degrees: number }
  | { op: 'flip'; axis: 'horizontal' | 'vertical' }
  | { op: 'adjust'; brightness?: number; contrast?: number; saturation?: number; exposure?: number; blur?: number; sharpen?: number }
  | { op: 'filter'; name: string; parameters?: Record<string, number> }
  | { op: 'overlay'; input: DocumentRef; x?: number; y?: number; width?: number; height?: number; opacity?: number }
  | { op: 'watermark'; text: string; x?: number; y?: number; fontSize?: number; opacity?: number };
export type ImageOptions = { steps?: ImageStep[]; quality?: number; metadata?: 'strip' | 'removeGPS' | 'preserve' };
export type ImageResult = { file: Exclude<DocumentDestination, string>; width: number; height: number; type: string; bytes: number; hasAlpha: boolean };
export type ImageProgress = { completed: number; total: number; result: ImageResult };
export type ImageCatalog = { formats: string[]; maxSide: number; maxPixels: number; filters: { name: string; parameters: Record<string, { min: number; max: number; default?: number }> }[] };

export interface Host {
  image: {
    inspect(input: DocumentRef, options?: { signal?: AbortSignal }): Promise<ImageInfo>;
    filters(): Promise<ImageCatalog>;
    process(input: DocumentRef, to: DocumentDestination, options?: ImageOptions & { signal?: AbortSignal }): Promise<ImageResult>;
    batch(items: (ImageOptions & { input: DocumentRef; to: DocumentDestination })[], options?: { signal?: AbortSignal; onProgress?: (event: ImageProgress) => unknown }): Promise<ImageResult[]>;
  };

  pdf: {
    inspect(file: DocumentRef, options?: DocumentOptions): Promise<PDFInfo>;
    text(file: DocumentRef, options?: DocumentOptions & { page?: number }): Promise<string>;
    render(file: DocumentRef, page: number, to: DocumentDestination, options?: DocumentOptions & { maxPixels?: number }): Promise<{ file: PDFResult['file']; width: number; height: number }>;
    create(textPages: string[], to: DocumentDestination, options?: DocumentOptions): Promise<PDFResult>;
    merge(files: DocumentRef[], to: DocumentDestination, options?: DocumentOptions): Promise<PDFResult>;
    extract(file: DocumentRef, pages: number[], to: DocumentDestination, options?: DocumentOptions): Promise<PDFResult>;
    split(file: DocumentRef, parts: { pages: number[]; to: DocumentDestination }[], options?: DocumentOptions): Promise<PDFResult[]>;
    compose(files: DocumentRef[], pages: PDFSheet[], to: DocumentDestination, options?: DocumentOptions): Promise<PDFResult>;
  };
  quickLook: {
    show(files: DocumentRef[], options?: { index?: number; signal?: AbortSignal }): Promise<{ dismissed: true; index: number }>;
  };

  readonly version: 1;
  /** A missing name means this build or this kind of run does not have it. */
  readonly capabilities: Readonly<Record<string, number> & Record<CapabilityName, number>>;
  /** Packaged text files; .wasm and .glb files are bytes. */
  readonly files: Readonly<Record<string, string | Uint8Array>>;
  /** imports needs capabilities.wasm 2. */
  wasm(path: string, imports?: Record<string, Record<string, unknown>>): Promise<Record<string, unknown>>;
  /** A Web Worker from a packaged .js file. No host, require or network inside; it ends when the app stops. */
  worker(path: string): Worker;
  /** `get<T>` only types the result; the saved value is not checked. */
  storage: { get<T = unknown>(key: string): Promise<T | null>; set(key: string, value: unknown): Promise<null>; remove(key: string): Promise<boolean>; keys(): Promise<string[]> };
  fs: {
    /** The whole file (up to 10 MB of characters), or the piece at `range`. */
    read(path: string, range?: { offset?: number; length?: number }): Promise<string | null>;
    write(path: string, text: string): Promise<null>;
    /** Adds to the end, creating the file if needed. Up to 10 MB of characters per call. */
    append(path: string, text: string): Promise<null>;
    /** Length in characters, or null. */
    size(path: string): Promise<number | null>;
    list(): Promise<string[]>;
    remove(path: string): Promise<boolean>;
  };
  secrets: { get(name: string): Promise<string | null>; set(name: string, text: string): Promise<null>; remove(name: string): Promise<boolean>; list(): Promise<string[]> };
  fetch(url: string, init?: RequestOptions): Promise<FetchResponse>;
  /** A response read as it arrives (capabilities.net 3). Takes the same init as fetch. */
  stream(url: string, init?: RequestOptions): Promise<StreamResponse>;
  /** A ws:// or wss:// WebSocket with text messages (capabilities.net 3). */
  socket(url: string, options?: { timeout?: number; signal?: AbortSignal }): Promise<SocketConnection>;
  clipboard: { read(): Promise<string>; write(text: string): Promise<null> };
  /** Text, or one of this app's host.fs files (capabilities.share 2, needs storage). */
  share(content: string | { file: string }): Promise<boolean>;
  device(): Promise<{ os: string; version: string; width: number; height: number; fontScale: number; theme: 'light' | 'dark'; locale: string; app: string }>;
  haptics(type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' | 'selection'): Promise<null>;
  photos: { pick(): Promise<Photo | null>; take(): Promise<Photo | null> };
  notify: {
    schedule(name: string, options: { title: string; body?: string; seconds: number }): Promise<null>;
    cancel(name: string): Promise<null>;
    list(): Promise<string[]>;
  };
  location(): Promise<Position>;
  /** Needs Allow folders and capabilities.folders (development build). Paths are relative to the folder; a picked file takes ''. */
  folders: {
    /** Null when cancelled. Access is kept across restarts. */
    pick(): Promise<{ id: string; name: string } | null>;
    /** One file, edited where it is (iCloud Drive or another provider). Use path '' with it. */
    pickFile(): Promise<{ id: string; name: string; file: true } | null>;
    list(): Promise<{ id: string; name: string; file?: boolean }[]>;
    remove(id: string): Promise<boolean>;
    entries(id: string, path?: string): Promise<{ name: string; dir: boolean; size: number }[]>;
    /** UTF-8, up to 500 KB. Null if there is no such file. */
    read(id: string, path: string): Promise<string | null>;
    /** Up to 10 MB of characters. Gives the new version. With ifVersion, a changed file rejects `conflict`. */
    write(id: string, path: string, text: string, options?: { ifVersion?: string }): Promise<string>;
    stat(id: string, path?: string): Promise<{ dir: boolean; size: number; modified: number; version: string; conflicts: number } | null>;
    mkdir(id: string, path: string): Promise<null>;
    /** Rejects `conflict` if the destination exists. */
    move(id: string, path: string, to: string): Promise<null>;
    delete(id: string, path: string, options?: { recursive?: boolean }): Promise<boolean>;
    /** Starts a job; poll job(). The destination must not exist. Up to 1 GB and 10000 files. */
    zip(id: string, path: string, to: string): Promise<string>;
    unzip(id: string, path: string, to: string): Promise<string>;
    job(job: string): Promise<{ state: 'running' | 'done' | 'failed' | 'cancelled'; done: number; total: number; result?: unknown; code?: string; error?: string }>;
    cancel(job: string): Promise<null>;
    /** Base64 of up to 262144 bytes (default 65536) from offset. */
    readChunk(id: string, path: string, options?: { offset?: number; length?: number }): Promise<{ data: string; size: number; eof: boolean }>;
    /** Writes base64 (up to 10 MB of characters) at offset and drops what followed; offset 0 starts over. Not atomic. Gives the new version. */
    writeChunk(id: string, path: string, data: string, options?: { offset?: number }): Promise<string>;
    /** A job whose result is { sha256, bytes }. */
    hash(id: string, path: string): Promise<string>;
    /** Poll with changes(). Up to 4; closing the mini-app stops them. */
    watch(id: string, path?: string): Promise<string>;
    changes(watch: string): Promise<{ changed: boolean; version: string }>;
    unwatch(watch: string): Promise<null>;
  };
  /** capabilities.crypto (0.60.0+ build). Data and keys are base64; hashes are hex. */
  crypto: {
    hash(data: string, algorithm?: 'sha256' | 'sha384' | 'sha512'): Promise<string>;
    hmac(key: string, data: string, algorithm?: 'sha256' | 'sha384' | 'sha512'): Promise<string>;
    /** AES-256-GCM. Gives nonce, ciphertext and tag together. */
    encrypt(key: string, data: string): Promise<string>;
    decrypt(key: string, data: string): Promise<string>;
    random(length?: number): Promise<string>;
    /** PBKDF2-SHA256 job; its result is { key }. */
    derive(password: string, salt: string, options?: { iterations?: number; length?: number }): Promise<string>;
    job(job: string): Promise<{ state: 'running' | 'done' | 'failed' | 'cancelled'; done: number; total: number; result?: { key: string }; code?: string; error?: string }>;
    cancel(job: string): Promise<null>;
  };
  /** Needs Allow storage and capabilities.kv. */
  kv: {
    get<T = unknown>(key: string): Promise<T | null>;
    set(key: string, value: unknown): Promise<null>;
    remove(key: string): Promise<boolean>;
    keys(): Promise<string[]>;
  };
  /** Needs Allow storage and capabilities.sql. One database per mini-app. */
  sql: {
    query<Row = Record<string, unknown>>(sql: string, params?: (string | number | boolean | null)[]): Promise<{ rows: Row[]; changes: number; lastId: number }>;
    /** All or nothing. */
    batch(statements: (string | [string, (string | number | boolean | null)[]?])[]): Promise<{ changes: number }>;
    /** Runs the steps not yet applied; gives the schema version. */
    migrate(steps: string[]): Promise<number>;
  };
  /** Needs Allow launcher changes. */
  launcher: {
    get(): Promise<{ workspace: Record<string, unknown>; apps: { id: string; name: string; folder?: string; icon?: string; color?: string }[] }>;
    set(patch: { layout?: 'grid' | 'grouped' | 'list' | 'dense' | 'classic' | 'compact' | 'dashboard'; color?: string; icon?: string | null; shape?: 'squircle' | 'circle'; names?: boolean; background?: string | null }): Promise<null>;
    app(name: string, patch: { icon?: string | null; color?: string; folder?: string | null }): Promise<null>;
  };
  /** Draws a native screen in place of the page. Call again to update it. Apps only: scripts have no screen. */
  ui: {
    importRich(value: string, format: 'markdown' | 'html'): RichRun[];
    exportRich(runs: RichRun[], format: 'markdown' | 'html'): string;
    render(root: UiNode): Promise<null>;
    /** Draws view(state) again after each set(). */
    mount<S extends object>(initial: S, view: (state: S, set: SetState<S>) => UiNode): Promise<{ state: S; set: SetState<S> }>;
    /** Dialogs need capabilities.ui 4. One at a time, 5 back to back at most. */
    alert(message: string, options?: { title?: string }): Promise<null>;
    confirm(message: string, options?: { title?: string; ok?: string; destructive?: boolean }): Promise<boolean>;
    /** The chosen option, or null when cancelled. */
    choose(title: string, options: string[]): Promise<string | null>;
    /** The entered text, or null when cancelled. */
    prompt(title: string, options?: { message?: string; value?: string; secure?: boolean }): Promise<string | null>;
    /** Read aloud by VoiceOver. */
    announce(text: string): Promise<null>;
  };
  /** Needs capabilities.permissions. */
  permissions: {
    /** Granted names: "storage", "clipboard", "net:example.com". */
    list(): Promise<string[]>;
    /** Asks the user. With manifest `needs`, only listed names. */
    request(name: string): Promise<boolean>;
  };
  /** capabilities.job 1. One job per app, kept after the run ends and across restarts. Not background execution. */
  job: {
    get(): Promise<Job | null>;
    /** Starts a job if none is unfinished. Omitted fields keep their value. */
    save(update: { progress?: number; checkpoint?: unknown }): Promise<Job>;
    done(result?: unknown): Promise<Job>;
    clear(): Promise<null>;
  };
  /** capabilities.activity 1. One Live Activity per app. */
  activity: {
    show(options: { title: string; text?: string; progress?: number }): Promise<null>;
    end(): Promise<null>;
  };
  /** capabilities.transfer 2. Background downloads and uploads from any host. */
  transfer: {
    start(url: string): Promise<string>;
    /** Sends a host.fs text file (needs storage). The reply, up to 7 MB, is read like a download. */
    upload(url: string, path: string, options?: { method?: 'POST' | 'PUT' }): Promise<string>;
    /** Continues a failed download; false when iOS kept nothing to resume. */
    resume(id: string): Promise<boolean>;
    list(): Promise<{ id: string; url: string; status: 'running' | 'done' | 'failed'; received: number; total: number; error?: string }[]>;
    /** Base64, up to 7 MB. */
    read(id: string): Promise<string>;
    remove(id: string): Promise<null>;
  };
  /** capabilities.bluetooth 1. Needs Allow Bluetooth. Foreground; connections end with the run. UUIDs such as "180F". */
  bluetooth: {
    state(): Promise<'on' | 'off' | 'denied' | 'unsupported' | 'unknown'>;
    /** Strongest signal first. seconds 1 to 30 (default 5). */
    scan(options?: { seconds?: number; services?: string[] }): Promise<{ id: string; name: string; rssi: number; services: string[] }[]>;
    /** Connects and lists services. At most 4 per mini-app. */
    connect(id: string): Promise<{ uuid: string; characteristics: { uuid: string; read: boolean; write: boolean; writeWithoutResponse: boolean; notify: boolean }[] }[]>;
    /** Base64. */
    read(id: string, service: string, characteristic: string): Promise<string>;
    /** Up to 512 bytes as base64. response false uses write without response. */
    write(id: string, service: string, characteristic: string, data: string, options?: { response?: boolean }): Promise<null>;
    subscribe(id: string, service: string, characteristic: string): Promise<null>;
    /** Values received since the last call, the newest 100. */
    changes(id: string, service: string, characteristic: string): Promise<string[]>;
    disconnect(id: string): Promise<null>;
  };
  /** capabilities.git 1. HTTP(S) remotes with a token. Repositories are shared by all apps. */
  git: {
    repos(): Promise<string[]>;
    clone(options: GitRemoteOptions & { repo: string; url: string; branch?: string }): Promise<{ branch: string }>;
    status(options: { repo: string }): Promise<{ branch: string; changes: { path: string; state: 'new' | 'modified' | 'deleted' | 'conflict' }[] }>;
    /** Fast-forwards, or merges with name and email. A conflict changes nothing. */
    pull(options: GitRemoteOptions & { repo: string; name?: string; email?: string }): Promise<{ result: 'current' | 'updated' | 'merged'; id?: string }>;
    /** Stages every change and commits. Null when nothing changed. */
    commit(options: { repo: string; message: string; name: string; email: string }): Promise<{ id: string } | null>;
    push(options: GitRemoteOptions & { repo: string }): Promise<{ branch: string }>;
    checkout(options: { repo: string; branch: string; create?: boolean }): Promise<{ branch: string }>;
    log(options: { repo: string; limit?: number }): Promise<{ id: string; message: string; author: string; time: number }[]>;
    list(options: { repo: string; path?: string }): Promise<{ name: string; type: 'file' | 'dir' | 'link'; size: number }[]>;
    /** Up to 5 MB. Text unless encoding is 'base64'. */
    read(options: { repo: string; path: string; encoding?: 'utf8' | 'base64' }): Promise<string>;
    write(options: { repo: string; path: string; data: string; encoding?: 'utf8' | 'base64' }): Promise<null>;
    /** One file or one empty folder. */
    remove(options: { repo: string; path: string }): Promise<null>;
    /** Deletes the whole local repository. */
    delete(options: { repo: string }): Promise<null>;
  };
  /** capabilities.mcp 1. Tools on a remote MCP server over Streamable HTTP. No OAuth; pass a token. */
  mcp: {
    tools(options: McpOptions): Promise<{ name: string; description?: string; inputSchema: unknown }[]>;
    /** The tool's own result. A tool that failed sets isError. */
    call(options: McpOptions & { name: string; arguments?: Record<string, unknown> }): Promise<{ content: { type: string; text?: string }[]; structuredContent?: unknown; isError?: boolean }>;
  };
  /** capabilities.ssh 2. One command or file operation per connection. The server key is remembered on first use. */
  ssh: {
    exec(options: {
      host: string;
      port?: number;
      username: string;
      command: string;
      password?: string;
      /** OpenSSH or PEM private key text. */
      privateKey?: string;
      passphrase?: string;
      /** Milliseconds, 1000 to 120000; default 30000. */
      timeout?: number;
      /** Trust a changed server key and remember the new one. */
      acceptNewHostKey?: boolean;
    }): Promise<{ stdout: string; stderr: string; code: number | null; hostKey: string }>;
    /** SFTP (ssh 2). Takes the login options of exec, plus path. */
    list(options: SshFileOptions): Promise<{ name: string; type: 'file' | 'dir' | 'link'; size: number; modified: number | null }[]>;
    /** Up to 5 MB. Text unless encoding is 'base64'. */
    read(options: SshFileOptions & { encoding?: 'utf8' | 'base64' }): Promise<string>;
    /** Creates or replaces the file. Up to 5 MB. */
    write(options: SshFileOptions & { data: string; encoding?: 'utf8' | 'base64' }): Promise<null>;
    mkdir(options: SshFileOptions): Promise<null>;
    rename(options: SshFileOptions & { to: string }): Promise<null>;
    /** One file or one empty folder. */
    remove(options: SshFileOptions): Promise<null>;
  };
  /** capabilities.network 1. */
  network: {
    status(): Promise<{ online: boolean; type: 'wifi' | 'cellular' | 'wired' | 'other' | 'none'; expensive: boolean; constrained: boolean }>;
    /** Needs Allow local network. type such as "_http._tcp"; host and port are absent when a service did not resolve. */
    discover(type: string, options?: { seconds?: number }): Promise<{ name: string; host?: string; port?: number }[]>;
  };
  /** Needs capabilities.run. */
  run: {
    /** What the opening mini-app passed to open(), else null. */
    readonly input: unknown;
    /** 0 to 1 shows a bar; null hides it. */
    progress(value: number | null, label?: string): Promise<null>;
    /** Asks the user, then replaces this run with the named mini-app. False if declined. */
    open(name: string, input?: unknown): Promise<boolean>;
    /** Needs capabilities.run 2 and Allow running scripts. Runs a script with its own grants and no screen. */
    call<T = unknown>(name: string, options?: { input?: unknown; timeout?: number; signal?: AbortSignal }): Promise<Outcome<T>>;
    /** What the last unfinished run kept with save(), else null. */
    readonly saved: unknown;
    /** Keeps up to 10 MB for recovery; null clears it. A script that succeeds clears it. */
    save(value: unknown): Promise<null>;
  };
  /** Resolves to a function that unsubscribes. */
  on<K extends keyof Events>(name: K, handler: (data: Events[K]) => void): Promise<() => Promise<void>>;
}
