/** R51: example packages. They use only the public SDK, so they install like any other package. */
import { zipApp } from './pack.ts';

const ADD_WASM = 'AGFzbQEAAAABBwFgAn9/AX8DAgEABwcBA2FkZAAACgkBBwAgACABags=';

/** TypeScript, a reusable component, WASM, native UI, storage and networking. */
export const KIT = {
  name: 'Example kit',
  packageId: 'example.kit',
  version: '1.0.0',
  ts: true,
  needs: ['storage', 'net:httpbin.org'],
  code: `import { card } from './lib/card';
const { add } = await host.wasm('add.wasm');
const attempt = async (job: () => Promise<string>) => {
  try {
    return await job();
  } catch (e) {
    return (e as Error).message;
  }
};
await host.ui.mount({ total: 0, saved: 'Not saved', net: 'Not requested' }, (s: any, set: any) => ({
  type: 'column',
  gap: 12,
  padding: 16,
  children: [
    card('WASM', String(s.total), 'Add one', () => set({ total: add(s.total, 1) })),
    card('Storage', s.saved, 'Save total', async () =>
      set({ saved: await attempt(async () => { await host.storage.set('total', s.total); return 'Saved ' + (await host.storage.get('total')); }) }),
    ),
    card('Network', s.net, 'Request', async () =>
      set({ net: await attempt(async () => 'Status ' + (await host.fetch('https://httpbin.org/get')).status) }),
    ),
  ],
}));
`,
  files: {
    'add.wasm': ADD_WASM,
    'lib/card.ts': `export const card = (title: string, value: string, action: string, onPress: () => void) => ({
  type: 'section',
  title,
  children: [
    { type: 'text', value },
    { type: 'button', title: action, onPress },
  ],
});
`,
  },
};

/** An HTML page with its own stylesheet and script. */
export const PAGE = {
  name: 'Example page',
  packageId: 'example.page',
  version: '1.0.0',
  code: "console.log('Page loaded');",
  files: {
    'index.html': `<link rel="stylesheet" href="style.css">
<h1>Example page</h1>
<label>Name <input id="name" autocomplete="off"></label>
<button id="greet">Greet</button>
<p id="out"></p>
<script src="page.js"></script>
`,
    'style.css': 'h1 { color: var(--host-tint) }\nlabel, input, button { display: block; width: 100% }\nbutton { margin-top: 12px }\n',
    'page.js': "document.getElementById('greet').onclick = () => {\n  document.getElementById('out').textContent = 'Hello ' + (document.getElementById('name').value || 'there');\n};\n",
  },
};

/** A script: files and secrets, no screen. */
export const VAULT = {
  name: 'Example vault',
  packageId: 'example.vault',
  version: '1.0.0',
  kind: 'script' as const,
  needs: ['storage', 'secrets'],
  code: `await host.fs.write('notes/hello.txt', 'hello');
if ((await host.secrets.get('token')) === null) await host.secrets.set('token', 'demo-' + Date.now());
const text = await host.fs.read('notes/hello.txt');
const files = (await host.fs.list()).length;
const secrets = (await host.secrets.list()).join();
return text + ', files ' + files + ', secrets ' + secrets;
`,
};

/** React and TSX from npm (downloaded once), with host events. */
export const REACT = {
  name: 'Example React',
  packageId: 'example.react',
  version: '1.0.1',
  ts: true,
  code: "import './app';",
  files: {
    'app.tsx': `import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

function App() {
  const [count, setCount] = useState(0);
  const [theme, setTheme] = useState('loading');
  useEffect(() => {
    host.device().then((d: { theme: string }) => setTheme(d.theme));
    const stop = host.on('theme', setTheme);
    return () => void stop.then((off: () => void) => off());
  }, []);
  return (
    <main>
      <h1>Count: {count}</h1>
      <button onClick={() => setCount(count + 1)}>Add one</button>
      <p>Theme: {theme}</p>
    </main>
  );
}

const root = document.createElement('div');
document.body.append(root);
createRoot(root).render(<App />);
`,
  },
};

export const EXAMPLES = [
  { file: 'example-kit.zip', pack: KIT },
  { file: 'example-page.zip', pack: PAGE },
  { file: 'example-vault.zip', pack: VAULT },
  { file: 'example-react.zip', pack: REACT },
];
export const exampleZip = (file: string) => zipApp(EXAMPLES.find((e) => e.file === file)!.pack);
