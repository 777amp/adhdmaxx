/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import { OFFICE_SAMPLE, ROTATED_PHOTO } from './test-files.ts';
import type { Workspace } from './workspaces';

export const RELEASE = '0.83.7';

/** Must equal RELEASE: a test fails until NEWS is rewritten for a new version. */
export const NEWS_RELEASE = '0.83.7';

export const NEWS = [
  {
    icon: 'wrench.and.screwdriver',
    title: 'SDK fixes',
    body: 'Large SSH, git and MCP calls work. Cancelled streams no longer look complete. ZIP imports explain broken entry paths. No new IPA needed.',
  },
] as const;

export type Check = {
  area: string;
  /** Why this check depends on the one above it. */
  after?: string;
  /** The update may not work without this check: What’s New links to the tests. */
  vital?: boolean;
  title: string;
  steps: string[];
  pass: string;
  /** Native part the installed IPA must have; without it the check is blocked. */
  native?: 'interaction' | 'image' | 'paper' | 'expo-ui' | 'background' | 'app-icon' | 'preview';
  open?: 'add' | 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home' | 'data';
  app?: MiniApp;
  apps?: MiniApp[];
  workspace?: Workspace;
  saves?: { file: string; text: string | Uint8Array }[];
  expect?: string;
  /** Written to Files before the check opens. */
  installs?: { file: string; base64: string }[];
  /** A URL to copy and open from another app. */
  link?: string;
  /** Pass or fail from the recorded runs, oldest first; undefined while another run is needed. */
  judge?: (runs: Run[]) => Mark | undefined;
};

const passes = (runs: Run[]): Mark | undefined => (runs.at(-1)!.output.startsWith('PASS') ? 'pass' : 'fail');
const online = (id: string, name: string, code: string): MiniApp => ({ id, name, storage: false, devMode: true, code });

const paperApp: MiniApp = {
  ...online(
    'test-documents',
    'Document diagnostics',
    `const ui = require('sdk/ui');
let controller;
async function check(set, picked) {
  if(controller)return;
  controller = new AbortController();
  const signal=controller.signal;
  const suffix=Date.now();
  const name=s=>'PDF-'+suffix+'-'+s;
  let grant;
  try {
    await set({status:'Preparing files…'});
    if(!host.capabilities.pdf || !host.capabilities.quickLook)throw Error('Install the 0.81 native build.');
    if(picked){
      grant=await host.folders.pickFile();
      if(!grant){await set({status:'Picker cancelled'});return;}
      const file={id:grant.id};
      let report=grant.name;
      if(/\\.pdf$/i.test(grant.name)){
        const info=await host.pdf.inspect(file,{signal});
        report+=info.locked?' · password required':' · '+info.pages+' pages';
      }
      const result=await host.quickLook.show([file],{signal});
      await set({status:report+' · dismissed '+result.dismissed});
      return;
    }
    const first=await host.pdf.create(['ADHDMaxx sample one','ADHDMaxx sample two'],name('sample.pdf'),{signal});
    const info=await host.pdf.inspect(first.file,{signal});
    const text=await host.pdf.text(first.file,{page:0,signal});
    if(info.pages!==2 || !text.includes('sample one'))throw Error('Page or text mismatch');
    const edited=await host.pdf.compose([first.file],[{page:1,rotate:90},{page:0,annotations:[{kind:'box',bounds:[30,710,240,55]}]}],name('edited.pdf'),{signal});
    const parts=await host.pdf.split(edited.file,[{pages:[0],to:name('one.pdf')},{pages:[1],to:name('two.pdf')}],{signal});
    const merged=await host.pdf.merge(parts.map(p=>p.file),name('merged.pdf'),{signal});
    const image=await host.pdf.render(merged.file,1,name('page.png'),{signal});
    if(merged.pages!==2 || !image.width)throw Error('Output mismatch');
    await set({status:'Swipe through the original, edited PDF and PNG. Tap Done.'});
    const result=await host.quickLook.show([first.file,merged.file,image.file],{signal});
    await set({status:'PASS · 2 pages, text, edits, split, merge and PNG. Closed on item '+(result.index+1)+'. Check exports.'});
  }catch(e){await set({status:(e.code||'error')+' · '+e.message});}
  finally {controller=null;if(grant)await host.folders.remove(grant.id).catch(()=>{});}
}
await host.ui.mount({status:'Allow storage for the self-test and folders for the picker.'},(s,set)=>ui.column(
  {type:'text',value:'Document diagnostics',style:'title'},
  {type:'text',value:s.status},
  ui.button('Run PDF self-test',()=>check(set,false),{style:'filled'}),
  ui.button('Preview a file',()=>check(set,true)),
  ui.button('Cancel work',()=>controller?.abort())
));
`,
  ),
  storage: true,
  folders: true,
};
const imageApp: MiniApp = {
  ...online(
    'test-images',
    'Image diagnostics',
    `const ui = require('sdk/ui');
let running;
async function test(set, pick) {
  if (running) return;
  running = new AbortController();
  const signal = running.signal;
  const prefix = 'image-check-' + Date.now();
  let grant;
  try {
    await set({status:'Preparing image…'});
    if (!host.capabilities.image) throw Error('Install the 0.82 IPA');
    const catalog = await host.image.filters();
    let input;
    if(pick){
      grant = await host.folders.pickFile();
      if (!grant) { await set({status:'Picker cancelled'}); return; }
      input = {id:grant.id};
    } else {
      const pdf = await host.pdf.create(['ADHDMaxx image test'], prefix+'.pdf', {signal});
      input = (await host.pdf.render(pdf.file,0,prefix+'.png',{maxPixels:800,signal})).file;
    }
    const original = await host.image.inspect(input,{signal});
    const mono = catalog.filters.find(f=>f.name==='CIPhotoEffectMono');
    const [tile,thumb] = await host.image.batch([
      {input,to:prefix+'-tile.png',steps:[
        {op:'resize',width:400,height:400},{op:'crop',x:10,y:20,width:360,height:300},
        {op:'rotate',degrees:90},{op:'flip',axis:'horizontal'},
        {op:'adjust',brightness:-0.15,contrast:1.1,saturation:0.8,exposure:-0.1,blur:0.5,sharpen:0.4},
        {op:'watermark',text:'ADHDMaxx',x:16,y:20,fontSize:28}
      ]},
      {input,to:prefix+'-thumb.jpg',quality:0.8,steps:[{op:'thumbnail',maxPixels:180},...(mono?[{op:'filter',name:mono.name}]:[])]}
    ],{signal,onProgress:e=>set({status:'Created '+e.completed+' of '+e.total})});
    if(tile.width!==300 || tile.height!==360 || Math.max(thumb.width,thumb.height)>180)throw Error('Unexpected dimensions');
    const final = await host.image.process(tile.file,prefix+'-overlay.png',{signal,steps:[{op:'overlay',input:thumb.file,width:96,x:15,y:100,opacity:0.75}]});
    const info = await host.image.inspect(final.file,{signal});
    if(info.orientation!==1 || Object.keys(info.gps).length)throw Error('Metadata check failed');
    await set({status:'Swipe to compare original, edit, thumbnail and composite.'});
    await host.quickLook.show([input,tile.file,thumb.file,final.file],{signal});
    await set({status:'PASS · '+original.width+' × '+original.height+' → '+info.width+' × '+info.height+' · '+catalog.filters.length+' filters · '+catalog.formats.join(', ')});
  } catch(e) {await set({status:(e.code||'error')+' · '+e.message});}
  finally {running=null;if(grant)await host.folders.remove(grant.id).catch(()=>{});}
}
await host.ui.mount({status:'Allow storage for the self-test. Allow folders to test your own image.'},(s,set)=>ui.column(
  {type:'text',value:'Image diagnostics',style:'title'},
  {type:'text',value:s.status},
  ui.button('Run image self-test',()=>test(set,false),{style:'filled'}),
  ui.button('Choose an image',()=>test(set,true)),
  ui.button('Cancel work',()=>running?.abort())
));
`,
  ),
  storage: true,
  folders: true,
};
/**
 * Runs a diagnostics app by itself: the self-test, then the file picker. The app's own status lines become
 * the run's result, so the report says why it failed. `ok` is what the picker run may end with.
 */
const selfRun = (app: MiniApp, fn: string, ok: RegExp): MiniApp => ({
  ...app,
  code: `${app.code}
await new Promise((done) => setTimeout(done, 800));
const go = async (pick) => {
  const seen = [];
  await ${fn}(async (s) => { seen.push(s.status); await host.ui.render({ type: 'text', value: s.status }); }, pick);
  return seen;
};
const own = await go(false);
const picked = await go(true);
const last = own.at(-1), chosen = picked.at(-1);
// A preview can open and still show only a name and an icon, which only a person can see.
const shown = await host.ui.confirm('Did every preview show the picture or page itself, not just a name and icon?', { ok: 'Yes' });
const good = shown && last.startsWith('PASS') && ${ok}.test(chosen);
const after = (seen) => (seen.length > 1 ? ' (after: ' + seen.at(-2) + ')' : '');
const out = (good ? 'PASS' : 'FAILED') + ' | self-test: ' + last + (good ? '' : after(own)) + ' | picked: ' + chosen + (good ? '' : after(picked)) + ' | content shown: ' + (shown ? 'yes' : 'no');
await host.ui.render({ type: 'text', value: out });
return out;
`,
});

/** Offline: each call is refused by the host or the guest, and the code shows which one. */
const sdkApp: MiniApp = online(
  'test-sdk-contract',
  'SDK diagnostics',
  `const code = async (call) => { try { await call(); return 'ok'; } catch (e) { return e.code; } };
const big = 'x'.repeat(200000);
const results = {
  ssh: await code(() => host.ssh.write({ data: big })),
  git: await code(() => host.git.write({ data: big })),
  mcp: await code(() => host.mcp.call({ arguments: { big } })),
  pdf: await code(() => host.pdf.create('not a list', 'a.pdf')),
};
const passed = (c) => c === 'invalid' || c === 'unsupported';
const good = Object.values(results).every(passed) && results.pdf === 'invalid';
const out = (good ? 'PASS' : 'FAILED') + ' | ' + Object.entries(results).map(([k, v]) => k + ': ' + v).join(', ');
await host.ui.render({ type: 'text', value: out });
return out;`,
);

export const CHECKS: Check[] = [
  {
    area: 'SDK',
    title: 'Large calls reach the host',
    open: 'run',
    app: sdkApp,
    steps: ['Tap Run. Nothing is sent over the network and no permission is asked.'],
    pass: 'PASS with a code for each of the four calls',
    judge: passes,
  },
  {
    area: 'Images',
    title: 'Image processing',
    native: 'preview',
    installs: [ROTATED_PHOTO],
    open: 'run',
    app: selfRun(imageApp, 'test', /^PASS/),
    steps: [
      'Use the 0.83.4 IPA. After closing each preview, check that the next one still responds.',
      'Tap Run. Allow what it asks. Swipe through the four previews and tap Done.',
      'In the file picker open On My iPhone → ADHDMaxx → assets → test-files and pick rotated-photo.jpg. It should read TOP IS UP the right way up. Tap Done.',
      'Answer the last question.',
    ],
    pass: 'PASS, the images are upright, and the report shows both results',
    judge: passes,
  },
  {
    area: 'Documents',
    title: 'PDFKit and Quick Look',
    native: 'preview',
    installs: [OFFICE_SAMPLE],
    open: 'run',
    app: selfRun(paperApp, 'check', /dismissed true$/),
    steps: [
      'Use the 0.83.4 IPA. After closing each preview, check that the next one still responds.',
      'Tap Run. Allow what it asks. Swipe through the three previews (rotated text, red rectangle, PNG) and tap Done.',
      'In the file picker open On My iPhone → ADHDMaxx → assets → test-files, pick office-sample.docx, read it and tap Done.',
      'Answer the last question.',
    ],
    pass: 'PASS, and the second preview opens and closes',
    judge: passes,
  },
  {
    area: 'Workspace',
    title: 'Apps and Scripts retain separate layouts',
    open: 'home',
    workspace: { id: 'test-launcher-0837', name: 'Test 0.83.7 Launcher', apps: ['test-launcher-a-0837', 'test-launcher-b-0837', 'test-launcher-c-0837', 'test-launcher-d-0837'] },
    apps: [
      { id: 'test-launcher-a-0837', name: 'Atlas', folder: 'Samples', storage: false, code: "return 'Atlas'" },
      { id: 'test-launcher-b-0837', name: 'Beacon', folder: 'Samples', storage: false, kind: 'script', code: "return 'Beacon'" },
      { id: 'test-launcher-c-0837', name: 'Compass', storage: false, code: "return 'Compass'" },
      { id: 'test-launcher-d-0837', name: 'Delta', storage: false, kind: 'script', code: "return 'Delta'" },
    ],
    steps: [
      'Open the sample workspace once. Opening this test again resets the samples.',
      'Open Samples on Apps, then on Scripts. Run Beacon and return.',
      'Use the sliders to choose List for Scripts and Grouped for Apps. Close and reopen ADHDMaxx.',
      'Return to Settings › What to test to mark the result.',
    ],
    pass: 'Atlas appears only in Apps and Beacon only in Scripts. Both layouts survive reopening. Recent on Scripts includes Beacon.',
  },
];
