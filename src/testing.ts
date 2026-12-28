/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import { toBase64 } from './pack.ts';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.63.13';

export const NEWS = [{ icon: 'cube', title: '3D models', body: 'Apps can package .glb models and load them offline.' }] as const;

export type Check = {
  area: string;
  /** Why this check depends on the one above it. */
  after?: string;
  /** The update may not work without this check: What’s New links to the tests. */
  vital?: boolean;
  title: string;
  steps: string[];
  pass: string;
  open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home' | 'data';
  app?: MiniApp;
  apps?: MiniApp[];
  workspace?: Workspace;
  saves?: { file: string; text: string | Uint8Array }[];
  expect?: string;
  /** A URL to copy and open from another app. */
  link?: string;
  /** Pass or fail from the recorded runs, oldest first; undefined while another run is needed. */
  judge?: (runs: Run[]) => Mark | undefined;
};

/** A textured triangle as a .glb, built here so no binary file is kept in the repository. */
const triangleGlb = () => {
  const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGP4z8DAAMIM/4EAAB/uBfsL2WiLAAAAAElFTkSuQmCC'), (c) => c.charCodeAt(0));
  const points = new Uint8Array(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1]).buffer);
  const pad = (n: number) => Math.ceil(n / 4) * 4;
  const binary = pad(points.length + png.length);
  const json = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }],
    textures: [{ source: 0 }],
    images: [{ bufferView: 2, mimeType: 'image/png' }],
    buffers: [{ byteLength: binary }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 24 },
      { buffer: 0, byteOffset: points.length, byteLength: png.length },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0] },
      { bufferView: 1, componentType: 5126, count: 3, type: 'VEC2' },
    ],
  });
  const text = pad(json.length);
  const out = new Uint8Array(28 + text + binary);
  const view = new DataView(out.buffer);
  const words = (at: number, ...values: number[]) => values.forEach((v, i) => view.setUint32(at + i * 4, v, true));
  words(0, 0x46546c67, 2, out.length, text, 0x4e4f534a);
  out.set(
    Uint8Array.from(json.padEnd(text), (c) => c.charCodeAt(0)),
    20,
  );
  words(20 + text, binary, 0x004e4942);
  out.set(points, 28 + text);
  out.set(png, 28 + text + points.length);
  return toBase64(out);
};

const modelTest: MiniApp = {
  id: 'test-glb',
  name: 'Test 0.63.13 Model',
  storage: false,
  devMode: true,
  code: `const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');
const bytes = host.files['triangle.glb'];
const gltf = await new Promise((ok, no) => new GLTFLoader().parse(bytes.slice().buffer, '', ok, no));
const mesh = gltf.scene.getObjectByProperty('isMesh', true);
const image = mesh && mesh.material.map && mesh.material.map.image;
if (!image || image.width !== 2) throw new Error('texture missing');
return 'GLB OK';`,
  files: { 'triangle.glb': triangleGlb() },
};

const judge = (runs: Run[]): Mark | undefined => (runs.some((r) => r.output.startsWith('GLB OK')) ? 'pass' : undefined);

export const CHECKS: Check[] = [
  {
    area: '3D models',
    vital: true,
    title: 'Load a textured model',
    steps: ['While online, tap Run and wait for GLB OK. The first run downloads three.'],
    pass: 'It returns GLB OK.',
    app: modelTest,
    open: 'run',
    judge,
  },
  {
    area: '3D models',
    after: 'Needs the download from the check above.',
    title: 'Load it offline, also after export',
    steps: ['Turn on Airplane Mode and turn Wi-Fi off. Tap Run again.', 'On Home, export Test 0.63.13 Model as .zip, save it to Files, import it and run the imported copy.'],
    pass: 'Both runs return GLB OK with no network.',
    app: modelTest,
    open: 'run',
  },
];
