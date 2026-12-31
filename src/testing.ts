/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.83.0';

/** Must equal RELEASE: a test fails until NEWS is rewritten for a new version. */
export const NEWS_RELEASE = '0.83.0';

export const NEWS = [
  { icon: 'textformat', title: 'Rich text and drag and drop', body: 'Format documents and drag items between compatible controls or Files. Requires the 0.83 IPA.' },
  { icon: 'photo', title: 'Image processing', body: 'Edit, convert and preview images in your Files workspace. Requires the 0.82 IPA.' },
  { icon: 'doc', title: 'PDFKit and Quick Look', body: 'Create, edit and preview documents from mini-apps. Requires the 0.81 IPA.' },
  { icon: 'folder', title: 'On My iPhone', body: 'Open ADHDMaxx in Files to edit projects. Return to Home to approve external edits. Requires a new IPA.' },
  { icon: 'line.3.horizontal', title: 'Drag handles', body: 'Reorderable lists now show a handle, so dragging moves the row instead of scrolling. No new IPA needed.' },
  { icon: 'app', title: 'Choose your app icon', body: 'Settings > App icon has four new colours. Needs a new IPA.' },
  { icon: 'exclamationmark.triangle', title: 'Old IPA is now flagged', body: 'Checks that need a newer IPA say so instead of running. The Delete check now shows that it worked.' },
  { icon: 'bolt', title: 'Scripts run in the background', body: 'Shortcuts can run an allowed script without opening the app. Needs the 0.79.0 IPA. The test now adds its script for you.' },
  { icon: 'chart.bar', title: 'Charts, menus and MCP', body: 'Mini-apps can draw charts, reorder rows, use native menus and sliders, and call remote MCP tools.' },
  { icon: 'arrow.triangle.branch', title: 'Git', body: 'Mini-apps can clone, commit and push over HTTPS. Needs the 0.76.0 IPA.' },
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
  native?: 'interaction' | 'image' | 'paper' | 'expo-ui' | 'background' | 'app-icon';
  open?: 'add' | 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home' | 'data';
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

const passes = (runs: Run[]): Mark | undefined => (runs.at(-1)!.output.startsWith('PASS') ? 'pass' : 'fail');
const online = (id: string, name: string, code: string): MiniApp => ({ id, name, storage: false, devMode: true, code });

const streamApp = online(
  'test-net-stream',
  'Maxx Stream',
  `const s = await host.stream('https://httpbin.org/drip?numbytes=5&duration=3&delay=0', { timeout: 20000 });
let text = '', reads = 0;
for (let part = await s.read(); part !== null; part = await s.read()) { text += part; reads++; }
return (s.ok && text.length === 5 ? 'PASS' : 'FAILED') + ': ' + text.length + ' characters in ' + reads + ' reads';`,
);
const socketApp = online(
  'test-net-socket',
  'Maxx WebSocket',
  `const s = await host.socket('wss://ws.postman-echo.com/raw', { timeout: 20000 });
await s.send('hello maxx');
const got = await s.receive();
await s.close();
return (got && got.includes('hello maxx') ? 'PASS' : 'FAILED') + ': ' + got;`,
);
const openApp = online(
  'test-net-open',
  'Maxx Open network',
  `const viaHost = (await host.fetch('https://example.com', { timeout: 20000 })).status;
let viaPage;
try { viaPage = (await fetch('https://httpbin.org/get')).status; } catch (e) { viaPage = e.message; }
return (viaHost === 200 && viaPage === 200 ? 'PASS' : 'FAILED') + ': host ' + viaHost + ', page ' + viaPage;`,
);

const sshApp: MiniApp = {
  ...online(
    'test-ssh',
    'Maxx SSH',
    `const ask = async (label, secure) => { const v = await host.ui.prompt(label, { secure }); if (!v) throw new Error('Cancelled'); return v; };
const r = await host.ssh.exec({ host: await ask('SSH server address'), username: await ask('User name'), password: await ask('Password', true), command: 'echo maxx' });
return (r.code === 0 && r.stdout.trim() === 'maxx' ? 'PASS' : 'FAILED') + ': ' + r.stdout.trim();`,
  ),
};

const sftpApp: MiniApp = {
  ...online(
    'test-sftp',
    'Maxx SFTP',
    `const ask = async (label, secure) => { const v = await host.ui.prompt(label, { secure }); if (!v) throw new Error('Cancelled'); return v; };
const login = { host: await ask('SSH server address'), username: await ask('User name'), password: await ask('Password', true) };
const dir = 'maxx-test-' + Date.now();
await host.ssh.mkdir({ ...login, path: dir });
await host.ssh.write({ ...login, path: dir + '/a.txt', data: 'maxx' });
await host.ssh.rename({ ...login, path: dir + '/a.txt', to: dir + '/b.txt' });
const names = (await host.ssh.list({ ...login, path: dir })).map((e) => e.name).join();
const text = await host.ssh.read({ ...login, path: dir + '/b.txt' });
await host.ssh.remove({ ...login, path: dir + '/b.txt' });
await host.ssh.remove({ ...login, path: dir });
return (names === 'b.txt' && text === 'maxx' ? 'PASS' : 'FAILED') + ': ' + names + ' ' + text;`,
  ),
};

const gitApp: MiniApp = {
  ...online(
    'test-git',
    'Maxx Git',
    `const repo = 'maxx-test-' + Date.now();
await host.git.clone({ repo, url: 'https://github.com/octocat/Hello-World.git' });
await host.git.write({ repo, path: 'maxx.txt', data: 'maxx' });
await host.git.commit({ repo, message: 'maxx', name: 'maxx', email: 'maxx@example.com' });
const [last] = await host.git.log({ repo, limit: 1 });
await host.git.delete({ repo });
return (last.message === 'maxx' ? 'PASS' : 'FAILED') + ': ' + last.message;`,
  ),
};

const gitPushApp: MiniApp = {
  ...online(
    'test-git-push',
    'Maxx Git push',
    `const ask = async (label, secure) => { const v = await host.ui.prompt(label, { secure }); if (!v) throw new Error('Cancelled'); return v; };
const repo = 'maxx-push-' + Date.now();
const url = await ask('HTTPS URL of a test repository');
const token = await ask('Access token', true);
await host.git.clone({ repo, url, token });
await host.git.checkout({ repo, branch: repo, create: true });
await host.git.write({ repo, path: 'maxx.txt', data: 'maxx' });
await host.git.commit({ repo, message: 'maxx', name: 'maxx', email: 'maxx@example.com' });
const sent = await host.git.push({ repo, token });
await host.git.delete({ repo });
return (sent.branch === repo ? 'PASS' : 'FAILED') + ': pushed';`,
  ),
};

/** The finished script: adding it also allows it in Shortcuts, so there is nothing to write. */
const headlessApp: MiniApp = { ...online('test-headless', 'Maxx Background', `return 'PASS ' + host.run.input;`), kind: 'script', shortcuts: true };

const chartApp = online(
  'test-native-chart',
  'Maxx Charts',
  `await host.ui.mount({ order: ['One', 'Two', 'Three'], deleted: false }, (s, set) => ({ type: 'column', children: [
  { type: 'chart', title: 'Bars', data: [{ x: 'Mon', y: 3 }, { x: 'Tue', y: 7 }, { x: 'Wed', y: 5 }] },
  { type: 'chart', kind: 'pie', title: 'Pie', data: [{ x: 'A', y: 1 }, { x: 'B', y: 2 }] },
  { type: 'reorder', items: s.order, onChange: (order) => set({ order }) },
  { type: 'text', value: 'Order: ' + s.order.join(', ') },
  { type: 'menu', style: 'sheet', title: 'Delete', items: [{ title: 'Delete it', destructive: true, onPress: () => set({ deleted: true }) }] },
  { type: 'text', value: s.deleted ? 'Deleted: yes' : 'Deleted: no' },
] }));`,
);

const mcpApp = online(
  'test-mcp',
  'Maxx MCP',
  `const url = await host.ui.prompt('MCP server URL');
if (!url) throw new Error('Cancelled');
const token = await host.ui.prompt('Token, or leave empty', { secure: true });
const tools = await host.mcp.tools({ url, token: token || undefined });
return (tools.length ? 'PASS' : 'FAILED') + ': ' + tools.length + ' tools';`,
);

const menuApp = online(
  'test-native-ui',
  'Maxx Menus',
  `await host.ui.mount({ said: 'nothing yet', level: 0.5 }, (s, set) => ({ type: 'column', children: [
  { type: 'text', value: 'Chose: ' + s.said },
  { type: 'menu', title: 'Menu', items: [{ title: 'Copy', icon: 'doc.on.doc', onPress: () => set({ said: 'copy' }) }, { title: 'Delete', icon: 'trash', destructive: true, onPress: () => set({ said: 'delete' }) }] },
  { type: 'contextMenu', items: [{ title: 'Pin', icon: 'pin', onPress: () => set({ said: 'pin' }) }], children: [{ type: 'text', value: 'Long press this line', style: 'headline' }] },
  { type: 'slider', title: 'Level', value: s.level, onChange: (level) => set({ level }) },
  { type: 'progress', title: 'Same level', value: s.level },
] }));`,
);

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
const richApp: MiniApp = {
  ...online(
    'test-rich',
    'Rich text diagnostics',
    "const ui = require('sdk/ui');\nlet serial = 0;\nconst initial = host.ui.importRich('# Rich text\\nSelect some **words** and try the formatting bar.','markdown');\nconst saved = await host.storage.get('draft');\nawait host.ui.mount({runs:saved || initial,revision:0,status:'Select text or place the cursor.'},(s,set)=>{\n  const send = (action,value) => set({command:{id:++serial,action,value}});\n  const restore = runs => set({runs,revision:s.revision+1,command:undefined,status:'Restored'});\n  return ui.column(\n    {type:'richText',label:'Document',runs:s.runs,height:230,revision:s.revision,command:s.command,onEvent:e=>{\n      if(e.phase==='error')return set({status:e.message});\n      const status='Cursor '+e.selection.start+' · '+e.selection.length+' selected';\n      return set(e.phase==='change'?{runs:e.runs,status}:{status});\n    }},\n    ui.text(s.status),\n    {type:'row',children:[\n      ui.button('Select all',()=>set({command:{action:'select',id:++serial,selection:{start:0,length:s.runs.map(r=>r.text).join('').length}}})),\n      ui.button('Bold',()=>send('bold')),\n      ui.button('Undo',()=>send('undo')),\n      ui.button('Redo',()=>send('redo'))\n    ]},\n    ui.button('Save draft',async()=>{await host.storage.set('draft',s.runs);await set({status:'Saved'})}),\n    ui.button('Restore draft',async()=>restore(await host.storage.get('draft')||initial)),\n    ui.button('Show Markdown',()=>set({status:host.ui.exportRich(s.runs,'markdown').slice(0,800)})),\n    ui.button('Load HTML sample',()=>restore(host.ui.importRich('<h2>Sample</h2><br><u>Underline</u> and <a href=\"https://example.org\">a link</a>','html')))\n  );\n});\n",
  ),
  storage: true,
  clipboard: true,
};
const dragApp: MiniApp = {
  ...online(
    'test-drag',
    'Drag and drop diagnostics',
    "const ui = require('sdk/ui');\nconst items = ['North','South','East','West'].map(id=>({id,label:id,payload:{kind:'text',value:id}}));\nitems.push({id:'url',label:'Example link',payload:{kind:'url',value:'https://example.org'}});\nawait host.ui.mount({items,columns:2,status:'Drag a tile onto another tile or into the drop area.'},(s,set)=>{\n  const notify=e=>{\n    if(e.phase==='drop'){\n      const p=e.payload;\n      if(p.file)return set({last:p.file,status:'File · '+(p.file.path||p.file.id)});\n      return set({status:p.kind+' · '+p.value.slice(0,250)});\n    }\n    if(['error','cancel','begin'].includes(e.phase))return set({status:e.message||e.phase});\n  };\n  return ui.column(\n    ui.text('Drag to reorder or export',{style:'headline'}),\n    {type:'transfer',items:s.items,columns:s.columns,external:'export',onChange:order=>set({items:order.map(id=>s.items.find(i=>i.id===id))}),onEvent:notify},\n    ui.button(s.columns===1?'Show grid':'Show list',()=>set({columns:s.columns===1?2:1})),\n    {type:'transfer',items:[],label:'Drop text, links, files or images',accept:['image','file','text','url'],external:'import',onEvent:notify},\n    ui.text(s.status),\n    ui.button('Add a file to drag',async()=>{\n      const g=await host.folders.pickFile();\n      if(g)await set({items:[...s.items,{id:g.id,label:g.name.slice(0,100),payload:{kind:/[.](png|jpe?g|heic)$/i.test(g.name)?'image':'file',file:{id:g.id}}}]});\n    }),\n    ui.button('Preview last drop',async()=>{if(s.last)await host.quickLook.show([s.last]);else await set({status:'Drop an image or file first'})})\n  );\n});\n",
  ),
  storage: true,
  folders: true,
};
export const CHECKS: Check[] = [
  {
    area: 'Native UI',
    title: 'Drag and drop',
    native: 'interaction',
    open: 'run',
    app: dragApp,
    steps: ['Move tiles in list and grid. Drop a link on the target.', 'Pick a file, drag it to Files and import an image from Files. Preview it and test cancellation.'],
    pass: 'Order changes, the target receives typed drops and previews open.',
  },
  {
    area: 'Native UI',
    title: 'Rich text',
    native: 'interaction',
    open: 'run',
    app: richApp,
    steps: ['Select text and use the accessory bar. Test multiple styles, lists, links, Undo and Redo.', 'Save, edit, restore and reopen. Try Markdown and HTML.'],
    pass: 'Formatting, selection and drafts survive the editing checks.',
  },
  {
    area: 'Images',
    title: 'Image processing',
    native: 'image',
    open: 'run',
    app: imageApp,
    steps: [
      'Run the self-test. Swipe through the previews and tap Done.',
      'Choose a rotated HEIC or transparent PNG. Verify orientation, overlay and watermark.',
      'Check exports, cancel a run and retry.',
    ],
    pass: 'PASS after dismissal, correct orientation and no GPS in the output.',
  },
  {
    area: 'Documents',
    title: 'PDFKit and Quick Look',
    native: 'paper',
    open: 'run',
    app: paperApp,
    steps: [
      'Run the PDF self-test. Swipe through three previews and tap Done.',
      'Verify rotated text, the red rectangle and PNG. Check exports in Files.',
      'Preview an Office file, then cancel the picker and try again.',
    ],
    pass: 'PASS after dismissal, new files in exports, repeated previews work.',
  },
  {
    area: 'Settings',
    title: 'App icon',
    native: 'app-icon',
    steps: ['Open Settings, tap App icon and pick Terminal.', 'Go to the home screen and look, then pick Original again.'],
    pass: 'The home screen icon changes both times',
    open: 'settings',
  },
  {
    area: 'Shortcuts',
    title: 'Script in background',
    native: 'background',
    steps: [
      'Needs the 0.79.0 IPA.',
      'Tap Add script.',
      'In Shortcuts add Run Script in Background, pick Maxx Background, set Input to maxx, add Show Result.',
      'Swipe ADHDMaxx away, then run the shortcut.',
    ],
    pass: 'Shortcuts shows PASS maxx and ADHDMaxx does not open',
    app: headlessApp,
    open: 'add',
  },
  {
    area: 'Native UI',
    title: 'Charts and reorder',
    native: 'expo-ui',
    steps: ['Needs the 0.77.0 IPA.', 'Tap Run. Drag the ≡ handle beside Three above One.', 'Tap Delete, then Delete it in the sheet. The line below must change to Deleted: yes.'],
    pass: 'Both charts draw and the Order line follows the drag',
    app: chartApp,
    open: 'run',
  },
  { area: 'Network', title: 'MCP tools', steps: ['Tap Run, then enter a remote MCP server URL and its token.'], pass: 'PASS: and the number of tools', app: mcpApp, open: 'run', judge: passes },
  {
    area: 'Native UI',
    title: 'Menus and slider',
    native: 'expo-ui',
    steps: ['Needs the 0.77.0 IPA.', 'Tap Run. Choose from Menu, then long press the line and choose Pin.', 'Drag the slider and let go.'],
    pass: 'Menus open at the button or line, the text shows each choice, and the bar follows the slider',
    app: menuApp,
    open: 'run',
  },
  { area: 'Network', title: 'Git clone and commit', steps: ['Needs the 0.76.0 IPA.', 'Tap Run and wait.'], pass: 'PASS: maxx', app: gitApp, open: 'run', judge: passes },
  {
    area: 'Network',
    title: 'Git push',
    steps: ['Needs the 0.76.0 IPA.', 'Tap Run, then enter a test repository URL and a token that can write to it.', 'It leaves one maxx-push branch there.'],
    pass: 'PASS: pushed',
    app: gitPushApp,
    open: 'run',
    judge: passes,
  },
  {
    area: 'Network',
    title: 'SFTP files',
    steps: ['Needs the 0.75.0 IPA.', 'Tap Run, then enter your server address, user and password.', 'It makes and removes one test folder.'],
    pass: 'PASS: b.txt maxx',
    app: sftpApp,
    open: 'run',
    judge: passes,
  },
  {
    area: 'Network',
    title: 'SSH command',
    steps: ['Needs the 0.74.0 IPA.', 'Tap Run, then enter your server address, user and password.'],
    pass: 'PASS: maxx',
    app: sshApp,
    open: 'run',
    judge: passes,
  },
  { area: 'Network', vital: true, title: 'Streamed response', steps: ['Tap Run and wait a few seconds.'], pass: 'PASS: 5 characters, in 2 or more reads', app: streamApp, open: 'run', judge: passes },
  { area: 'Network', title: 'WebSocket echo', steps: ['Tap Run.'], pass: 'PASS: hello maxx', app: socketApp, open: 'run', judge: passes },
  { area: 'Network', title: 'Network without an allow list', steps: ['Tap Run.'], pass: 'PASS: host 200, page 200', app: openApp, open: 'run', judge: passes },
];
