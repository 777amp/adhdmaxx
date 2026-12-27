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

export const EXAMPLES = [
  { file: 'example-kit.zip', pack: KIT },
  { file: 'example-page.zip', pack: PAGE },
];
export const exampleZip = (file: string) => zipApp(EXAMPLES.find((e) => e.file === file)!.pack);
