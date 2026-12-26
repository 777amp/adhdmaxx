/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.39.0';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string>; devMode?: boolean; topBar?: boolean };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

const REACT = `import { useState } from 'react';
import { createRoot } from 'react-dom/client';
function App() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>Count {n}</button>;
}
createRoot(document.body.appendChild(document.createElement('div'))).render(<App />);`;
const THREE = `import * as THREE from 'three';
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(300, 300);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 10);
camera.position.z = 2;
const cube = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshNormalMaterial());
scene.add(cube);
renderer.setAnimationLoop(() => { cube.rotation.x += 0.01; cube.rotation.y += 0.01; renderer.render(scene, camera); });`;

export const CHECKS: Check[] = [
  { title: 'React', steps: ['Be online. Tap Run, then tap the button.', 'Turn on airplane mode and run it again.'], pass: 'The count goes up, also offline.', open: 'run', app: app('react', 'Test 0.39.0 React', REACT) },
  { title: 'three.js', steps: ['Be online. Tap Run.'], pass: 'A colored cube spins.', open: 'run', app: app('three', 'Test 0.39.0 three', THREE) },
  { title: 'Files folder', steps: ['Tap Open launcher, hold "Test 0.39.0 folder", tap Save to folder and pick an empty folder.', 'In Files, edit main.js there and change the text.', 'Hold the app, tap Reload from folder, pick it, then run.'], pass: 'The app shows your new text.', open: 'home', app: app('folder', 'Test 0.39.0 folder', "document.body.textContent = 'Old text';") },
];
