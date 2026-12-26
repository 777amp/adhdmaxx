/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.21.0';

const app = (id: string, name: string, code: string, photos = false) => ({ id: `test-${id}`, name, code, storage: false, photos });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'reference'; app?: ReturnType<typeof app>; expect?: string };

const show = (call: string, word: string) => `const photo = await host.photos.${call}();
if (!photo) return 'cancelled';
const img = document.createElement('img');
img.src = photo.uri;
img.style.maxWidth = '100%';
document.body.append(img);
return '${word} ' + (Math.max(photo.width, photo.height) <= 1024);`;

export const CHECKS: Check[] = [
  {
    title: 'Opens by itself',
    steps: ['Apply the update and open ADHDMaxx.'],
    pass: 'This screen appeared without tapping anything, and only the first time.',
  },
  {
    title: 'Pick a photo',
    steps: ['Tap Run.', 'Choose any photo.'],
    pass: 'The photo shows, then "Result: picked true".',
    open: 'run',
    expect: 'picked true',
    app: app('pick', 'Test 0.21.0 photo', show('pick', 'picked'), true),
  },
  {
    title: 'Take a photo',
    steps: ['Tap Run and allow the camera.', 'Wait 10 seconds, take a photo, tap Use Photo.'],
    pass: 'The photo shows, then "Result: took true". Not Stopped.',
    open: 'run',
    expect: 'took true',
    app: app('take', 'Test 0.21.0 camera', show('take', 'took'), true),
  },
  {
    title: 'Permission off',
    steps: ['Tap Run.'],
    pass: 'Red "Photos permission not granted". No picker.',
    open: 'run',
    expect: 'Photos permission not granted',
    app: app('nophoto', 'Test 0.21.0 no photos', 'return await host.photos.pick();'),
  },
  {
    title: 'SDK reference',
    steps: ['Tap Open reference.'],
    pass: 'A list of host functions, including host.photos.pick.',
    open: 'reference',
  },
];
