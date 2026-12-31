/** The host API as shown in the app. sdk/host.d.ts holds the types; a test keeps both in step. */
export const REFERENCE: { group: string; permission?: string; calls: [string, string][] }[] = [
  {
    group: 'Basics',
    calls: [
      ['host.version', 'API version number.'],
      ['host.capabilities', 'Available capabilities and their versions.'],
      ['host.files[path]', 'Text of a packaged file; bytes for .wasm and .glb.'],
      ['await host.wasm(path, imports)', 'Exports of a packaged .wasm module.'],
      ['host.worker(path)', 'Web Worker from a packaged .js file. No host, require or network inside; ends with the app.'],
      ['error.code', 'On a rejected host call: permission, invalid, limit, unsupported, network, timeout, cancelled or failed.'],
    ],
  },
  {
    group: 'storage',
    permission: 'Allow storage',
    calls: [
      ['await host.storage.get(key)', 'Saved value or null.'],
      ['await host.storage.set(key, value)', 'Saves a JSON value.'],
      ['await host.storage.remove(key)', 'True if a value was removed.'],
      ['await host.storage.keys()', 'All saved keys.'],
    ],
  },
  {
    group: 'fs',
    permission: 'Allow storage',
    calls: [
      ['await host.fs.read(path)', 'File text or null. Up to 10 MB.'],
      ['await host.fs.read(path, { offset, length })', 'One piece of a file of any size.'],
      ['await host.fs.write(path, text)', 'Creates or replaces a file.'],
      ['await host.fs.append(path, text)', 'Adds to the end; builds files past 10 MB.'],
      ['await host.fs.size(path)', 'Length in characters, or null.'],
      ['await host.fs.list()', 'All file paths.'],
      ['await host.fs.remove(path)', 'True if a file was removed.'],
    ],
  },
  {
    group: 'secrets',
    permission: 'Allow secrets',
    calls: [
      ['await host.secrets.get(name)', 'Secret text or null.'],
      ['await host.secrets.set(name, text)', 'Saves to the iOS keychain.'],
      ['await host.secrets.remove(name)', 'True if a secret was removed.'],
      ['await host.secrets.list()', 'Secret names, never values.'],
    ],
  },
  {
    group: 'net',
    calls: [
      [
        'await host.fetch(url, init)',
        'Any http or https URL. Gives status, ok, headers, text, json(). init takes timeout (1000–120000 ms, default 8000), signal from an AbortController and redirect (follow, manual, error).',
      ],
      ['await host.stream(url, init)', 'Same init. read() gives the next text, or null at the end; cancel() stops.'],
      ['await host.socket(url)', 'ws:// or wss://, text only. send(text), receive() gives an array of messages or null once closed, close().'],
    ],
  },
  {
    group: 'clipboard',
    permission: 'Allow clipboard',
    calls: [
      ['await host.clipboard.read()', 'Clipboard text.'],
      ['await host.clipboard.write(text)', 'Copies text.'],
    ],
  },
  {
    group: 'share',
    calls: [
      ['await host.share(text)', 'Share sheet. False if dismissed.'],
      ['await host.share({ file })', 'Shares one of this app’s host.fs files. Needs storage; share 2.'],
    ],
  },
  { group: 'device', calls: [['await host.device()', 'os, version, width, height, fontScale, theme, locale, app.']] },
  { group: 'haptics', calls: [['await host.haptics(type)', 'light, medium, heavy, success, warning, error or selection.']] },
  {
    group: 'photos',
    permission: 'Allow camera and photos',
    calls: [
      ['await host.photos.pick()', 'JPEG { uri, width, height }, or null if cancelled.'],
      ['await host.photos.take()', 'Same, from the camera.'],
    ],
  },
  {
    group: 'notify',
    permission: 'Allow notifications',
    calls: [
      ['await host.notify.schedule(name, { title, body, seconds })', 'Local notification; the same name replaces it.'],
      ['await host.notify.cancel(name)', 'Removes a pending one.'],
      ['await host.notify.list()', 'Pending names (20 at most).'],
    ],
  },
  {
    group: 'launcher',
    permission: 'Allow launcher changes',
    calls: [
      ['await host.launcher.get()', 'The open workspace and its apps.'],
      ['await host.launcher.set({ layout, color, icon, shape, names, background })', 'Changes the workspace. background: color name, small image data URI or null.'],
      ['await host.launcher.app(name, { icon, color, folder })', 'Changes an app icon or folder.'],
    ],
  },
  {
    group: 'folders',
    permission: 'Allow folders',
    calls: [
      ['await host.folders.pick()', '{ id, name } of a folder chosen in Files, or null. Kept across restarts.'],
      ['await host.folders.list() / remove(id)', 'This mini-app\u2019s folders.'],
      ['await host.folders.entries(id, path)', '{ name, dir, size } items.'],
      ['await host.folders.read(id, path) / write(id, path, text, { ifVersion })', 'UTF-8 text files. Needs the development build.'],
      ['await host.folders.pickFile()', 'One file, edited where it is; use path \u2019\u2019.'],
      ['await host.folders.stat(id, path)', '{ dir, size, modified, version, conflicts } or null.'],
      ['await host.folders.mkdir(id, path) / move(id, path, to) / delete(id, path, { recursive })', 'Changes inside the folder.'],
      ['await host.folders.zip(id, path, to) / unzip(id, path, to)', 'Starts a job and gives its id.'],
      ['await host.folders.job(job) / cancel(job)', 'Progress, result or cancellation.'],
      ['await host.folders.readChunk(id, path, { offset, length }) / writeChunk(id, path, data, { offset })', 'Large files, as base64 pieces.'],
      ['await host.folders.hash(id, path)', 'A job giving { sha256, bytes }.'],
      ['await host.folders.watch(id, path) / changes(watch) / unwatch(watch)', 'Poll for changes to a file or folder.'],
    ],
  },
  {
    group: 'Images',
    permission: 'Allow storage or folders',
    calls: [
      ['await host.image.inspect(file)', 'Dimensions, orientation, format and metadata including GPS when present.'],
      ['await host.image.filters()', 'Available Core Image filters, numeric parameter ranges and writable formats.'],
      ['await host.image.process(file, to, options)', 'Apply ordered steps and write a new file. Metadata is stripped by default.'],
      ['await host.image.batch(items, { signal, onProgress })', 'Process one file at a time with progress after each completed write.'],
    ],
  },
  {
    group: 'PDFKit and Quick Look',
    permission: 'Allow storage or folders',
    calls: [
      ['await host.pdf.inspect(file) / text(file, { page })', 'PDF attributes, page count and lock state, or extracted text. Pages start at 0.'],
      ['await host.pdf.render(file, page, to)', 'Render a PNG into exports.'],
      ['await host.pdf.create(texts, to) / merge(files, to)', 'One text per page or concatenate PDFs.'],
      ['await host.pdf.compose(files, pages, to)', 'Select, reorder, rotate and annotate pages.'],
      ['await host.pdf.extract(file, pages, to) / split(file, parts)', 'Copy selected pages to new documents.'],
      ['await host.quickLook.show(files, { index })', 'Full-screen native preview. Resolves on dismissal.'],
    ],
  },
  {
    group: 'crypto',
    calls: [
      ['await host.crypto.hash(data, algorithm) / hmac(key, data, algorithm)', 'Hex digest of base64 data. Needs the development build.'],
      ['await host.crypto.encrypt(key, data) / decrypt(key, data)', 'AES-256-GCM with a 32-byte base64 key.'],
      ['await host.crypto.random(length)', 'Secure random bytes as base64.'],
      ['await host.crypto.derive(password, salt, { iterations, length })', 'Starts a PBKDF2-SHA256 job.'],
      ['await host.crypto.job(job) / cancel(job)', 'Progress, { key } or cancellation.'],
    ],
  },
  {
    group: 'kv',
    permission: 'Allow storage',
    calls: [['await host.kv.get(key) / set(key, value) / remove(key) / keys()', 'JSON values in this mini-app\u2019s database.']],
  },
  {
    group: 'sql',
    permission: 'Allow storage',
    calls: [
      ['await host.sql.query(sql, params)', '{ rows, changes, lastId }. One statement.'],
      ['await host.sql.batch([[sql, params]])', 'All in one transaction.'],
      ['await host.sql.migrate([sql])', 'Applies the steps not yet run.'],
    ],
  },
  { group: 'location', permission: 'Allow location', calls: [['await host.location()', '{ latitude, longitude, accuracy }.']] },
  {
    group: 'Pages',
    calls: [
      ['<link rel="stylesheet" href="style.css">', 'In a packaged .html file: loads a packaged stylesheet.'],
      ['<script src="app.js"></script>', 'Runs before main, sharing host and require. Module scripts are not supported.'],
    ],
  },
  {
    group: 'Page styling',
    calls: [
      ['var(--host-bg | fill | text | dim | line | tint | danger | warn)', 'iOS colors that follow light and dark.'],
      ['var(--host-safe-bottom)', 'Home indicator space, for fixed bottom bars. The body already allows for it.'],
    ],
  },
  {
    group: 'Scripts and apps',
    calls: [['"type": "script" | "app"', 'Manifest. A script ends when it returns; it has no screen or events. Default app.']],
  },
  {
    group: 'ui',
    calls: [
      ['await host.ui.alert(message, { title })', 'Native alert.'],
      ['await host.ui.confirm(message, { title, ok, destructive })', 'True if confirmed.'],
      ['await host.ui.choose(title, options)', 'Action sheet of up to 100 texts. The chosen text, or null.'],
      ['await host.ui.prompt(title, { message, value, secure })', 'Text input dialog. The text, or null.'],
      ['await host.ui.announce(text)', 'VoiceOver reads it.'],
      ['host.ui.importRich(text, format)', 'Limited Markdown or HTML to attributed runs.'],
      ['host.ui.exportRich(runs, format)', 'Export Markdown or HTML. Keep the runs for exact restoration.'],
      ['await host.ui.render(node)', 'Native screen. Call again to update it.'],
      ["{ type: 'column' | 'row', gap, padding, align, children }", 'Layouts.'],
      ["{ type: 'section', title, children }", 'Grouped block.'],
      ["{ type: 'text', value, style, color, align }", 'style: title, headline, body, caption, code.'],
      ["{ type: 'icon', name, size, color, label }", 'SF Symbol.'],
      ["{ type: 'image', src, height, label }", 'PNG or JPEG data: URL.'],
      ["{ type: 'spacer', size } and { type: 'divider' }", 'Space and line.'],
      ['await host.ui.mount(state, (state, set) => node)', 'Draws again after set(patch). Returns { state, set }.'],
      ["{ type: 'button', title, onPress, style, icon, disabled, label }", 'style: filled, plain, danger. label: VoiceOver text.'],
      ["{ type: 'menu', title, items }", 'items: { title, onPress, icon, destructive }. icon: SF Symbol name.'],
      ["{ type: 'contextMenu', items, children }", 'Long press the children for the menu.'],
      ["{ type: 'chart', kind, data, height, title }", 'kind: bar, line, area, point, pie. data: up to 100 { x, y }.'],
      ["{ type: 'reorder', items, onChange }", 'Drag to reorder up to 50 different texts. onChange gets the new order.'],
      ["{ type: 'menu', title, items, style: 'sheet' }", 'Slides up from the bottom. Use it for confirmations.'],
      ["{ type: 'slider', title, value, min, max, step, onChange }", 'onChange gets the number when the finger lifts. 0 to 1 by default.'],
      ["{ type: 'progress', title, value }", 'value from 0 to 1. Without it, a spinner.'],
      ["{ type: 'sheet', title, open, onClose, children }", 'Set open to false in onClose.'],
      ["{ type: 'input', value, label, placeholder, keyboard, secure, multiline, onChange, onSubmit }", 'onChange and onSubmit get the text. keyboard: default, number, decimal, email, url.'],
      ["{ type: 'toggle', title, value, onChange }", 'onChange gets true or false. Store it with set().'],
      ["{ type: 'stepper', title, value, min, max, step, onChange }", 'onChange gets the number.'],
      ["{ type: 'picker', title, value, options, onChange }", 'options: up to 50 texts. onChange gets the choice.'],
      ["{ type: 'datetime', title, value, min, onChange }", 'Native date and time. Values are milliseconds since 1970.'],
      ["{ type: 'navigation', onBack, children }", 'Root only. 1 to 10 screens, last one shows. Remove the last in onBack.'],
      ["{ type: 'screen', title, children }", 'One page of a navigation.'],
    ],
  },
  {
    group: 'modules',
    calls: [
      ["await import('./file.js')", 'Packaged files and npm packages, like require.'],
      ["require('sdk/store')", 'value(key, initial) and collection(key) over storage. Needs Allow storage.'],
      ["require('sdk/format')", 'plural(n, word), bytes(n), ago(time).'],
      ["require('sdk/ui')", 'column, row, section, text, title, caption, button, field, stat, list, confirm.'],
      ["require('name@1.2.3')", 'npm package from esm.sh, saved after the first run. 500 files, 30 MB.'],
    ],
  },
  {
    group: 'permissions',
    calls: [
      ['await host.permissions.list()', 'Granted names, such as storage or net:example.com.'],
      ['await host.permissions.request(name)', 'Asks the user; true if granted. With manifest needs, only listed names.'],
    ],
  },
  {
    group: 'run',
    calls: [
      ['await host.run.progress(value, label)', 'Bar from 0 to 1; null hides it.'],
      ['await host.run.open(name, input)', 'After the user confirms, replaces this run with that mini-app. False if declined.'],
      ['host.run.input', 'What the opener, caller, Shortcuts or link passed, else null. Treat it as untrusted.'],
      ['await host.run.call(name, { input, timeout, signal })', 'Needs Allow running scripts. Runs a script with its own permissions: { status, result, error, logs, ms }.'],
      ['await host.run.save(value)', 'Keeps up to 10 MB for recovery after a stopped or killed run; null clears it.'],
      ['host.run.saved', 'What save() kept, else null.'],
      ['console.log / info / debug / warn / error', 'Written to the run console.'],
    ],
  },
  {
    group: 'job',
    calls: [
      ['await host.job.save({ progress, checkpoint })', 'Starts or updates this app’s job; progress is 0 to 1.'],
      ['await host.job.get()', 'The job, or null. status is running, interrupted or done.'],
      ['await host.job.done(result)', 'Marks it finished and keeps the result.'],
      ['await host.job.clear()', 'Removes it.'],
    ],
  },
  {
    group: 'activity',
    calls: [
      ['await host.activity.show({ title, text, progress })', 'Starts or updates this app’s Live Activity. progress is 0 to 1, or leave it out. Start it while the app is open.'],
      ['await host.activity.end()', 'Removes it.'],
    ],
  },
  {
    group: 'transfer',
    calls: [
      ['const id = await host.transfer.start(url)', 'Downloads in the background, up to 100 MB; 5 at once.'],
      [
        'await host.transfer.upload(url, path, { method })',
        'Sends a host.fs text file in the background (POST or PUT). Needs storage; transfer 2. iOS follows redirects, so the body can reach the redirect target.',
      ],
      ['await host.transfer.resume(id)', 'Continues a failed download. False when there is nothing to resume.'],
      ['await host.transfer.list()', '{ id, url, status, received, total, error }; status is running, done or failed.'],
      ['await host.transfer.read(id)', 'A finished file as base64, up to 7 MB.'],
      ['await host.transfer.remove(id)', 'Cancels it and deletes the file.'],
    ],
  },
  {
    group: 'bluetooth',
    calls: [
      ['await host.bluetooth.state()', "Needs Allow Bluetooth. 'on', 'off', 'denied', 'unsupported' or 'unknown'."],
      ['await host.bluetooth.scan({ seconds, services })', 'Nearby LE devices, strongest first: { id, name, rssi, services }. 1 to 30 s.'],
      ['await host.bluetooth.connect(id)', 'Connects and returns services and characteristics. At most 4; connections end with the run.'],
      ['await host.bluetooth.read(id, service, characteristic)', 'The value as base64.'],
      ['await host.bluetooth.write(id, service, characteristic, data, { response })', 'Up to 512 bytes as base64.'],
      ['await host.bluetooth.subscribe(id, service, characteristic)', 'Starts collecting changes.'],
      ['await host.bluetooth.changes(id, service, characteristic)', 'Values since the last call, the newest 100.'],
      ['await host.bluetooth.disconnect(id)', 'Ends the connection.'],
    ],
  },
  {
    group: 'mcp',
    calls: [
      ['await host.mcp.tools({ url, token, headers, timeout })', 'Tools on a remote MCP server: { name, description, inputSchema }.'],
      ['await host.mcp.call({ url, token, name, arguments })', 'Runs a tool: { content, structuredContent, isError }.'],
    ],
  },
  {
    group: 'git',
    calls: [
      ['await host.git.repos()', 'Local repository names.'],
      ['await host.git.clone({ repo, url, token, username, branch, timeout })', '{ branch }. http or https only; token for private repositories.'],
      ['await host.git.status({ repo })', '{ branch, changes: [{ path, state }] }.'],
      ['await host.git.pull({ repo, token, name, email })', 'Fast-forward or merge. A conflict changes nothing.'],
      ['await host.git.commit({ repo, message, name, email })', 'Commits every change. { id }, or null if nothing changed.'],
      ['await host.git.push({ repo, token })', 'Pushes the current branch. Never forces.'],
      ['await host.git.checkout({ repo, branch, create })', 'Switches branch. Needs a clean tree.'],
      ['await host.git.log({ repo, limit })', 'Newest commits, 20 by default.'],
      ['await host.git.list({ repo, path })', 'Folder entries without .git.'],
      ['await host.git.read({ repo, path, encoding })', 'File text, or base64. Up to 5 MB.'],
      ['await host.git.write({ repo, path, data, encoding })', 'Creates or replaces a file.'],
      ['await host.git.remove({ repo, path })', 'Removes one file or empty folder.'],
      ['await host.git.delete({ repo })', 'Deletes the local repository.'],
    ],
  },
  {
    group: 'ssh',
    calls: [
      [
        'await host.ssh.exec({ host, username, command, password, privateKey, passphrase, port, timeout, acceptNewHostKey })',
        '{ stdout, stderr, code, hostKey }. Output up to 1 MB. The server key is remembered on first use.',
      ],
      ['await host.ssh.list({ ...login, path })', 'SFTP folder entries: { name, type, size, modified }. login is the exec options without command.'],
      ['await host.ssh.read({ ...login, path, encoding })', 'File text, or base64. Up to 5 MB.'],
      ['await host.ssh.write({ ...login, path, data, encoding })', 'Creates or replaces a file. Up to 5 MB.'],
      ['await host.ssh.mkdir({ ...login, path })', 'Makes a folder.'],
      ['await host.ssh.rename({ ...login, path, to })', 'Renames or moves.'],
      ['await host.ssh.remove({ ...login, path })', 'Removes one file or empty folder.'],
    ],
  },
  {
    group: 'network',
    calls: [
      ['await host.network.status()', '{ online, type, expensive, constrained }.'],
      [
        'await host.network.discover(type, { seconds })',
        'Needs Allow local network. { name, host, port } for each service. Types: _http._tcp, _https._tcp, _ssh._tcp, _sftp-ssh._tcp, _smb._tcp, _ipp._tcp, _ipps._tcp, _printer._tcp, _airplay._tcp, _raop._tcp, _googlecast._tcp, _hap._tcp, _companion-link._tcp, _workstation._tcp.',
      ],
    ],
  },
  {
    group: 'events',
    calls: [
      ['const off = await host.on(name, fn)', 'appstate, theme, location (needs Allow location), notification (needs Allow notifications).'],
      ['await off()', 'Unsubscribes. Stop and leaving do this for you.'],
    ],
  },
];

/** Groups and calls matching the query. A group name match keeps all of its calls. */
export function filterReference(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return REFERENCE;
  return REFERENCE.flatMap((entry) => {
    const calls = entry.group.toLowerCase().includes(q) ? entry.calls : entry.calls.filter(([call, what]) => `${call} ${what}`.toLowerCase().includes(q));
    return calls.length ? [{ ...entry, calls }] : [];
  });
}
