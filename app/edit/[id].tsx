import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, Keyboard, ScrollView, Switch, View } from 'react-native';
import { API_VERSION, IMPORT_MAX, patchApp, type MiniApp } from '../../src/core';
import { inspect } from '../../src/install';
import { installPicked } from '../../src/install-flow';
import { binarySize, checkFiles, copyFile, copyFolder, ENTRY, renameFile, isBinary, readAsset, wasmName, ZIP_MAX } from '../../src/pack';
import { parseHosts } from '../../src/net';
import { mb } from '../../src/limits';
import { readCapped } from '../../src/read-capped';
import { clearNotifications } from '../../src/notify';
import { shortcuts } from '../../src/shortcuts-native';
import { runLink } from '../../src/links';
import { load, loadApp, remove, update } from '../../src/store';
import { notifier } from '../../src/system';
import type { EditorPrefs } from '../../src/editor';
import { FileExplorer } from '../../src/file-explorer';
import { useCodeEditor } from '../../src/code-editor';
import { useKeyboardInset } from '../../src/keyboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chips } from '../../src/launcher';
import { Action, Field, Row, Section, space, State } from '../../src/ui';
import { HintTarget } from '../../src/hint-target';

export default function Edit() {
  const { id, from, file, line, at } = useLocalSearchParams<{ id: string; from?: string; file?: string; line?: string; at?: string }>();
  const [app, setApp] = useState<MiniApp | null>();
  const [error, setError] = useState('');
  const [typing, setTyping] = useState(false);
  // Opened from a console error: start on its file and the code tab.
  const [open, setOpen] = useState(() => (at && file ? file : ENTRY));
  const [tags, setTags] = useState<string>();
  const [tab, setTab] = useState<'settings' | 'files' | 'code'>(at ? 'code' : 'settings');
  const options = tab === 'settings';
  // A later error jump reuses this screen: follow it to its file.
  const [jump, setJump] = useState(at);
  if (at !== jump) {
    setJump(at);
    if (at) {
      setOpen(file || ENTRY);
      setTab('code');
    }
  }
  const show = (path: string) => {
    setOpen(path);
    setTab('code');
  };
  const [hosts, setHosts] = useState<string>();
  const [version, setVersion] = useState<string>();
  const fail = useCallback((e: unknown) => setError(String(e)), []);
  const [prefs, setPrefs] = useState<Partial<EditorPrefs>>();
  useFocusEffect(
    useCallback(() => {
      load().then((l) => setPrefs(l.editor), fail);
    }, [fail]),
  );
  const { ref: keyboardRef, inset: keyboardInset } = useKeyboardInset();
  const { bottom } = useSafeAreaInsets();
  const current = app?.files && Object.hasOwn(app.files, open) && !isBinary(open) ? open : ENTRY;
  const source = !app ? '' : current === ENTRY ? app.code : app.files![current]!;
  const language = current === ENTRY ? (app?.ts ? 'main.ts' : 'main.js') : current;
  const jumpTo = file || (app?.ts ? 'main.ts' : 'main.js');
  const [saved, setSaved] = useState<'Saved' | 'Saving…' | 'Not saved'>('Saved');
  const writes = useRef(0);
  const save = (patch: Partial<MiniApp>) => {
    if (!app) return;
    setApp((a) => a && { ...a, ...patch });
    // Only the edited fields are written, over the latest stored app.
    const mine = ++writes.current;
    setSaved('Saving…');
    update((l) => ({ ...l, apps: patchApp(l.apps, id, patch) }), [id]).then(
      () => mine === writes.current && setSaved('Saved'),
      (e) => {
        setSaved('Not saved');
        fail(e);
      },
    );
  };
  const editor = useCodeEditor(
    language,
    source,
    (text) => save(current === ENTRY ? { code: text } : { files: { ...app?.files, [current]: text } }),
    at && line && app ? { path: jumpTo, line: Number(line), at } : undefined,
    prefs,
  );
  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardWillHide', () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  // Reloaded on every return: permissions or a rollback may have changed the app meanwhile.
  useFocusEffect(
    useCallback(() => {
      loadApp(id).then((found) => {
        setApp(found ?? null);
        // Typed drafts are older than what was just read.
        setTags(undefined);
        setHosts(undefined);
        setVersion(undefined);
      }, fail);
    }, [id, fail]),
  );

  // Undo history is kept per file name, so it follows the entry code when its name changes.
  const keepHistory = (ts: boolean) => {
    if (ts !== !!app?.ts) editor.move(ts ? 'main.js' : 'main.ts', ts ? 'main.ts' : 'main.js');
  };
  const rejected = (e: unknown) => Alert.alert('File not added', e instanceof Error ? e.message : String(e));
  const addFile = (path: string, text: string) => {
    if (app?.files && Object.hasOwn(app.files, path)) throw new Error('That file already exists');
    const files = { ...app?.files, [path]: text };
    checkFiles(files);
    save({ files });
    if (!isBinary(path)) show(path);
  };
  // A binary file has no text to edit: offer the line that loads it and leave the code on screen.
  const showBinary = (path: string) => {
    const model = /\.glb$/i.test(path);
    const call = model ? `host.files['${path}']` : `host.wasm('${path}')`;
    const line = model ? call : `await ${call}`;
    Alert.alert(path, `${binarySize(app!.files![path]!)} bytes. ${model ? 'Its bytes are' : 'Load it with'}: ${line}`, [
      { text: 'Close', style: 'cancel' },
      {
        text: 'Add to main',
        onPress: () => {
          if (!app!.code.includes(call)) {
            const code = `const ${wasmName(path, app!.code)} = ${line};\n${app!.code}`;
            editor.write(app!.ts ? 'main.ts' : 'main.js', app!.code, code);
            save({ code });
          }
          show(ENTRY);
        },
      },
    ]);
  };
  const importAsset = async () => {
    const file = (await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true })).assets?.[0];
    if (!file) return;
    const bytes = await readCapped(new File(file.uri), ZIP_MAX, `File is too large (limit ${mb(ZIP_MAX)})`);
    const asset = readAsset(file.name, bytes);
    if (asset.kind === 'file') return addFile(asset.path, asset.text);
    if (asset.kind === 'app') {
      const done = await installPicked(inspect(file.name, bytes));
      if (!done) return;
      if (done.app.id !== id) return router.replace(`/edit/${done.app.id}`);
      // This app was updated: drop stale editor state.
      for (const path of ['main.js', 'main.ts', ...Object.keys(app!.files ?? {})]) editor.forget(path);
      setApp(done.app);
      setVersion(undefined);
      setTags(undefined);
      setHosts(undefined);
      setOpen(ENTRY);
      return;
    }
    if (asset.code.length > IMPORT_MAX) throw new Error(`File is too large (limit ${mb(IMPORT_MAX)})`);
    Alert.alert('Replace main source?', `${file.name} replaces the current code.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Replace',
        style: 'destructive',
        onPress: () => {
          keepHistory(asset.ts);
          editor.write(asset.ts ? 'main.ts' : 'main.js', app!.code, asset.code);
          save({ code: asset.code, ts: asset.ts });
          show(ENTRY);
        },
      },
    ]);
  };
  const newFile = () =>
    ActionSheetIOS.showActionSheetWithOptions({ options: ['Cancel', 'New file', 'Import file'], cancelButtonIndex: 0 }, (i) => {
      if (i === 1)
        Alert.prompt('New file', 'Name ending in .ts, .js, .json, .html or .css', (name) => {
          try {
            if (isBinary(name.trim())) throw new Error('Use Import file for .wasm and .glb');
            addFile(name.trim(), '');
          } catch (e) {
            rejected(e);
          }
        });
      if (i === 2) importAsset().catch(rejected);
    });
  const removeFile = (path: string) =>
    Alert.alert(`Delete ${path}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const { [path]: _, ...files } = app?.files ?? {};
          editor.forget(path);
          save({ files });
          if (open === path) setOpen(ENTRY);
        },
      },
    ]);
  const rename = (from: string, to: string) => {
    try {
      const files = renameFile(app!.files!, from, to);
      editor.move(from, to);
      save({ files });
      if (current === from && !isBinary(to)) setOpen(to);
    } catch (e) {
      Alert.alert('Not renamed', e instanceof Error ? e.message : String(e));
    }
  };
  const duplicate = (path: string) => {
    try {
      const copy = copyFile(app!.files!, path);
      save({ files: copy.files });
      if (!isBinary(copy.path)) setOpen(copy.path);
    } catch (e) {
      Alert.alert('Not copied', e instanceof Error ? e.message : String(e));
    }
  };
  const duplicateFolder = (folder: string) => {
    try {
      save({ files: copyFolder(app!.files!, folder) });
    } catch (e) {
      Alert.alert('Not copied', e instanceof Error ? e.message : String(e));
    }
  };
  const confirmDelete = () =>
    Alert.alert('Delete mini-app?', 'Its stored data is deleted too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove(id).then(() => router.dismissAll(), fail) },
    ]);

  return (
    <View ref={keyboardRef} style={{ flex: 1, paddingBottom: keyboardInset }}>
      <Stack.Screen
        options={{
          title: app?.name ?? 'Edit',
          headerRight: () =>
            typing ? (
              <Action title="Done" onPress={Keyboard.dismiss} />
            ) : (
              <View style={{ flexDirection: 'row' }}>
                <Action title="SDK reference" icon="book" onPress={() => router.push('/reference')} />
                <HintTarget label="Run">
                  <Action
                    title="Run"
                    icon="play.fill"
                    onPress={() => {
                      Keyboard.dismiss();
                      if (from === 'run') router.back();
                      else router.push(`/run/${id}?from=edit`);
                    }}
                  />
                </HintTarget>
              </View>
            ),
        }}
      />
      <ScrollView
        {...editor.scroll}
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets={options}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.m, gap: space.m }}
      >
        {error ? <State error={error} /> : app === undefined ? <State loading /> : app === null ? <State message="Mini-app not found" /> : null}
        {app ? (
          <Chips
            options={{ settings: 'Settings', files: 'Files', code: 'Code' }}
            value={tab}
            onPick={(next) => {
              Keyboard.dismiss();
              setTab(next);
            }}
          />
        ) : null}
        {app && options && (
          <>
            <Field accessibilityLabel="Name" value={app.name} onChangeText={(name) => save({ name })} />
            <Section title="Organize" footer="Folder and tags apply in every workspace.">
              <Field
                accessibilityLabel="Folder"
                placeholder="Folder"
                value={app.folder ?? ''}
                onChangeText={(folder) => save({ folder })}
                onEndEditing={() => save({ folder: app.folder?.trim() })}
                style={{ paddingHorizontal: 0 }}
              />
              <Field
                accessibilityLabel="Tags, comma separated"
                placeholder="Tags, comma separated"
                autoCapitalize="none"
                value={tags ?? app.tags?.join(', ') ?? ''}
                style={{ paddingHorizontal: 0 }}
                onChangeText={(text) => {
                  setTags(text);
                  save({
                    tags: [
                      ...new Set(
                        text
                          .split(',')
                          .map((t) => t.trim())
                          .filter(Boolean),
                      ),
                    ].slice(0, 10),
                  });
                }}
              />
            </Section>
            <Section title="Display" footer="This mini-app only.">
              <Row label="Run as script">
                <Switch accessibilityLabel="Run as script" value={app.kind === 'script'} onValueChange={(on) => save({ kind: on ? 'script' : undefined })} />
              </Row>
              {shortcuts && app.kind === 'script' ? (
                <Row label="Allow in Shortcuts">
                  <Switch accessibilityLabel="Allow in Shortcuts" value={!!app.shortcuts} onValueChange={(on) => save({ shortcuts: on })} />
                </Row>
              ) : null}
              <Row label="Allow links">
                <Switch accessibilityLabel="Allow links" value={!!app.links} onValueChange={(links) => save({ links })} />
              </Row>
              {app.links ? (
                <Row label="Link">
                  <Action title="Copy link" onPress={() => Clipboard.setStringAsync(runLink(app.id)).catch(fail)} />
                </Row>
              ) : null}
              <Row label="Development mode">
                <Switch accessibilityLabel="Development mode" value={!!app.devMode} onValueChange={(devMode) => save({ devMode })} />
              </Row>
              <Row label="Top bar">
                <Switch accessibilityLabel="Top bar" value={!!app.topBar} onValueChange={(topBar) => save({ topBar })} />
              </Row>
            </Section>
            <Section title="Permissions" footer="Granted to this mini-app only. Revoke any time in Settings.">
              <Row label="Allow storage">
                <Switch accessibilityLabel="Allow storage" value={app.storage} onValueChange={(storage) => save({ storage })} />
              </Row>
              <Row label="Allow secrets">
                <Switch accessibilityLabel="Allow secrets" value={!!app.secrets} onValueChange={(secrets) => save({ secrets })} />
              </Row>
              <Row label="Allow clipboard">
                <Switch accessibilityLabel="Allow clipboard" value={!!app.clipboard} onValueChange={(clipboard) => save({ clipboard })} />
              </Row>
              <Row label="Allow camera and photos">
                <Switch accessibilityLabel="Allow camera and photos" value={!!app.photos} onValueChange={(photos) => save({ photos })} />
              </Row>
              <Row label="Allow notifications">
                <Switch
                  accessibilityLabel="Allow notifications"
                  value={!!app.notify}
                  onValueChange={(notify) => {
                    save({ notify });
                    if (!notify) clearNotifications(notifier, app.id).catch(fail);
                  }}
                />
              </Row>
              <Row label="Allow location">
                <Switch accessibilityLabel="Allow location" value={!!app.location} onValueChange={(location) => save({ location })} />
              </Row>
              <Row label="Allow folders">
                <Switch accessibilityLabel="Allow folders" value={!!app.folders} onValueChange={(folders) => save({ folders })} />
              </Row>
              <Row label="Allow Bluetooth">
                <Switch accessibilityLabel="Allow Bluetooth" value={!!app.bluetooth} onValueChange={(bluetooth) => save({ bluetooth })} />
              </Row>
              <Row label="Allow local network">
                <Switch accessibilityLabel="Allow local network" value={!!app.lan} onValueChange={(lan) => save({ lan })} />
              </Row>
              <Row label="Allow launcher changes">
                <Switch accessibilityLabel="Allow launcher changes" value={!!app.launcher} onValueChange={(launcher) => save({ launcher })} />
              </Row>
              <Row label="Allow running scripts">
                <Switch accessibilityLabel="Allow running scripts" value={!!app.scripts} onValueChange={(scripts) => save({ scripts })} />
              </Row>
              <Row label="Allowed hosts" />
              <Field
                accessibilityLabel="Allowed hosts, comma separated"
                placeholder="e.g. api.github.com, example.com"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                value={hosts ?? app.hosts?.join(', ') ?? ''}
                style={{ paddingHorizontal: 0 }}
                onChangeText={(text) => {
                  setHosts(text);
                  save({ hosts: parseHosts(text) });
                }}
              />
            </Section>
            <Section title="Package">
              <Field
                accessibilityLabel="Version"
                placeholder="Version, e.g. 1.0.0"
                keyboardType="numbers-and-punctuation"
                value={version ?? app.version ?? ''}
                style={{ paddingHorizontal: 0 }}
                onChangeText={(text) => {
                  setVersion(text);
                  if (!text || /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(text)) save({ version: text || undefined });
                }}
              />
              <Row label="Needs host API" value={String(app.sdk ?? API_VERSION)} />
            </Section>
            <Section title="Language">
              <Row label="TypeScript">
                <Switch
                  accessibilityLabel="TypeScript"
                  value={!!app.ts}
                  onValueChange={(ts) => {
                    keepHistory(ts);
                    save({ ts });
                  }}
                />
              </Row>
            </Section>
            <Action title="Delete" danger onPress={confirmDelete} />
          </>
        )}
        {app && tab === 'files' && (
          <FileExplorer
            paths={Object.keys(app.files ?? {})}
            current={current}
            entryName={app.ts ? 'main.ts' : ENTRY}
            onOpen={(path) => (isBinary(path) ? showBinary(path) : show(path))}
            onAdd={newFile}
            onRename={rename}
            onCopy={duplicate}
            onCopyFolder={duplicateFolder}
            onDelete={removeFile}
          />
        )}
        {app && tab === 'code' && (
          <>
            <Row label={current === ENTRY ? (app.ts ? 'main.ts' : ENTRY) : current} value={saved} onPress={() => setTab('files')} />
            {editor.field}
          </>
        )}
      </ScrollView>
      {app && tab === 'code' && <View style={{ paddingBottom: keyboardInset ? 0 : bottom }}>{editor.bar}</View>}
    </View>
  );
}
