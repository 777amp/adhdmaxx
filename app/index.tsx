import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppState, Alert, FlatList, Pressable, ScrollView, Share, Text, useWindowDimensions, View } from 'react-native';
import { copyApp, fromTemplate, groups, newId, visibleApps, type MiniApp } from '../src/core';
import { loadFromFolder, saveToFolder } from '../src/folder';
import { inspect, rollback, updateApp, versionName } from '../src/install';
import { installPicked } from '../src/install-flow';
import { clearNotifications } from '../src/notify';
import { notifier } from '../src/system';
import { toBase64, decodeText, ZIP_MAX, zipApp, type Pack } from '../src/pack';
import { mb } from '../src/limits';
import { readCapped } from '../src/read-capped';
import type { Change } from '../src/documents';
import { disk } from '../src/documents-native';
import { scanDocuments, acceptDocument, load, loadApp, remove, updateWorkspace, update, type Library } from '../src/store';
import { NEWS, RELEASE } from '../src/testing';
import { pickImage } from '../src/pick-image';
import { ArrangeGrid } from '../src/arrange-grid';
import { AppIcon, Backdrop, appTint, Chips, FolderIcon, IconPicker, MenuRow, Sheet, Squircle, Tile, workspaceColor } from '../src/launcher';
import { Action, Row, confirmDestructive, Icon, size, space, State, type IconName } from '../src/ui';
import {
  activeWorkspace,
  configure,
  sectionView,
  transientReset,
  scopedSelection,
  inSection,
  SECTIONS,
  LAYOUTS,
  type ViewPrefs,
  type SectionKey,
  arrange,
  FILE_MAX,
  importWorkspace,
  collections,
  members,
  renameFolder,
  rows,
  saveWorkspace,
  tiles,
  workspaces,
  type Workspace,
} from '../src/workspaces';

import { launcherMetrics } from '../src/workspace-style';

type Panel = { type: 'views' | 'batch' | 'spaces' | 'add' | 'templates' } | { type: 'folder'; name: string } | { type: 'app' | 'icon' | 'move'; id: string };

export default function Home() {
  const [lib, setLib] = useState<Library>();
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [tagsBySection, setTagsBySection] = useState({ apps: '', scripts: '' });
  const [panel, setPanel] = useState<Panel>();
  const [editing, setEditing] = useState(false);
  const pending = useRef<() => void>(undefined);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const base = useMemo(() => (lib ? activeWorkspace(lib) : undefined), [lib]);
  const section: SectionKey = base?.lastSection === 'scripts' ? 'scripts' : 'apps';
  const group = tagsBySection[section];
  const setGroup = (value: string) => setTagsBySection((old) => ({ ...old, [section]: value }));
  const ws = useMemo(() => base && sectionView(base, section), [base, section]);
  const [filters, setFilters] = useState<Record<SectionKey, 'all' | 'favorites' | 'recent' | 'pinned'>>({ apps: 'all', scripts: 'all' });
  const filter = filters[section];
  const [selected, select] = useState<string[]>();
  const selecting = !!selected;
  const selectedIds = useMemo(() => new Set(selected), [selected]);
  const inside = useMemo(() => (lib && ws ? members(lib.apps, ws).filter((a) => inSection(a, section)) : []), [lib, ws, section]);
  const all = useMemo(() => groups(inside), [inside]);
  const active = all.includes(group) ? group : '';
  const layout = ws?.layout ?? 'grid';
  const { width, fontScale } = useWindowDimensions();
  const { columns, side, grid: icons } = launcherMetrics(width, layout === 'grouped' ? 'grid' : layout, fontScale, ws?.iconSize, ws?.density);
  const circle = ws?.shape === 'circle';
  const wide = layout === 'dashboard' && icons ? (ws?.wide ?? []) : [];
  const shown = useMemo(() => {
    if (!ws) return [];
    const found = visibleApps(inside, query, false, active);
    if (filter === 'recent') {
      const lookup = new Map(found.map((a) => [a.id, a]));
      return (ws.recent ?? []).flatMap((id) => lookup.get(id) ?? []);
    }
    const favorites = new Set(ws.favorites);
    return arrange(
      found.filter((a) => filter === 'all' || (filter === 'pinned' ? a.pinned : favorites.has(a.id))),
      ws,
    );
  }, [inside, query, active, filter, ws]);
  const lines = useMemo(() => {
    const entries = tiles(shown, !query && !active && filter === 'all' && !selecting && layout !== 'grouped');
    const groups = layout === 'grouped' && !selecting && filter !== 'recent' ? collections(entries, SECTIONS[section]) : [{ title: '', entries }];
    return groups.flatMap((g) =>
      rows(g.entries, selecting ? 1 : columns, layout === 'dashboard' ? ws?.wide : []).map((row, i, items) => ({
        row,
        heading: i === 0 && g.title ? g.title : undefined,
        last: i === items.length - 1,
      })),
    );
  }, [shown, query, active, filter, selecting, layout, columns, ws, section]);
  const flush = () => {
    clearTimeout(closing.current);
    const job = pending.current;
    pending.current = undefined;
    job?.();
  };
  /** Closes the popup first: iOS cannot present over a closing modal. */
  const close = (job?: () => void) => {
    pending.current = job;
    setPanel(undefined);
    clearTimeout(closing.current);
    if (job) closing.current = setTimeout(flush, 600);
  };
  const fail = useCallback((e: unknown) => setError(String(e)), []);
  const [changes, setChanges] = useState<Change[]>([]);
  const refresh = useCallback(() => {
    load().then((l) => {
      setLib(l);
      setError('');
      if (disk) scanDocuments().then(setChanges, fail);
    }, fail);
  }, [fail]);
  useFocusEffect(
    useCallback(() => {
      refresh();
      if (!disk) return;
      const sub = AppState.addEventListener('change', (s) => {
        if (s === 'active') refresh();
      });
      const timer = setInterval(() => {
        if (AppState.currentState === 'active')
          disk!('poll', '', '', {}).then((r) => {
            if (r.changed) refresh();
          }, fail);
      }, 2500);
      return () => {
        sub.remove();
        clearInterval(timer);
      };
    }, [refresh, fail]),
  );
  // Once per release: show what is new.
  useEffect(() => {
    let unseen = false;
    update((l) => {
      unseen = NEWS.length > 0 && l.seenTests !== RELEASE;
      return { ...l, seenTests: RELEASE };
    }).then(() => {
      if (unseen) router.push('/whatsnew');
    }, fail);
  }, [fail]);

  /** A new app also joins the open workspace's collection. */
  const join = (l: Library, id: string) => {
    const w = activeWorkspace(l);
    return saveWorkspace(l, { ...w, apps: w.apps ? [...w.apps, id] : undefined, lastSection: l.apps.find((a) => a.id === id)?.kind === 'script' ? 'scripts' : 'apps' });
  };
  /** Changes the open workspace. */
  const change = (patch: (w: Workspace) => Partial<Workspace>) =>
    updateWorkspace((l) => {
      const w = activeWorkspace(l);
      return w.id === ws?.id ? saveWorkspace(l, { ...w, ...patch(w) }) : l;
    }).then(setLib, fail);
  const workspaceId = base?.id;
  const scope = useRef({ id: workspaceId, section });
  // Reset before the changed section paints, not during render.
  useLayoutEffect(() => {
    const next = { id: workspaceId, section };
    const reset = transientReset(scope.current, next);
    scope.current = next;
    if (reset === 'none') return;
    setEditing(false);
    select(undefined);
    setPanel((old) => (old?.type === 'batch' ? undefined : old));
    if (reset === 'all') {
      setTagsBySection({ apps: '', scripts: '' });
      setFilters({ apps: 'all', scripts: 'all' });
    }
  }, [workspaceId, section]);
  const open = (id: string) =>
    updateWorkspace((l) => ({ ...l, active: id })).then((l) => {
      setLib(l);
      setGroup('');
      select(undefined);
    }, fail);
  const createWorkspace = () =>
    Alert.prompt('New workspace', undefined, (name) => {
      if (!name.trim()) return;
      const id = newId();
      updateWorkspace((l) => ({ ...saveWorkspace(l, { id, name: name.trim(), apps: [], layout: 'grid' }), active: id })).then(
        (l) => {
          setLib(l);
          router.push(`/workspace?id=${id}`);
        },
        (e) => Alert.alert('Not created', e instanceof Error ? e.message : String(e)),
      );
    });
  const importSpace = async () => {
    const file = (await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true })).assets?.[0];
    if (!file) return;
    const text = decodeText(file.name, await readCapped(new File(file.uri), FILE_MAX, 'Workspace file is too large'));
    let missing: string[] = [];
    setLib(
      await updateWorkspace((l) => {
        const r = importWorkspace(l, text, newId());
        missing = r.missing;
        return r.lib;
      }),
    );
    setGroup('');
    if (missing.length) Alert.alert('Some apps are not installed', missing.join(', '));
  };
  const add = async (pack: Pick<Pack, 'name' | 'code'> & Partial<Pack> & { devMode?: boolean }) => {
    const id = newId();
    setLib(await update((l) => join({ ...l, apps: [...l.apps, { ...pack, id, storage: false }] }, id)));
    router.push(`/edit/${id}`);
  };
  const importFile = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    const file = picked.assets?.[0];
    if (!file) return;
    const bytes = await readCapped(new File(file.uri), ZIP_MAX, `File is too large (limit ${mb(ZIP_MAX)})`);
    const done = await installPicked(inspect(file.name, bytes), join);
    if (!done) return;
    setLib(done.library);
    router.push(`/edit/${done.app.id}`);
  };
  const importFailed = (e: unknown) => Alert.alert('Import failed', e instanceof Error ? e.message : String(e));
  const fromOne = (id: string) => {
    const next = newId();
    update((l) => join({ ...l, apps: fromTemplate(l.apps, id, next) }, next), [id]).then((l) => {
      setLib(l);
      router.push(`/edit/${next}`);
    }, fail);
  };
  const duplicate = (id: string) => {
    const next = newId();
    update((l) => join({ ...l, apps: copyApp(l.apps, id, next) }, next), [id]).then(setLib, fail);
  };
  const confirmDelete = (app: MiniApp) =>
    Alert.alert(`Uninstall ${app.name}?`, 'Private data will be deleted. On Files builds, project files and user data move to exports.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Uninstall', style: 'destructive', onPress: () => remove(app.id).then(refresh, fail) },
    ]);
  const pin = (id: string) => update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)) })).then(setLib, fail);
  const replace = (id: string, next: (a: MiniApp) => MiniApp, full: string[] = []) =>
    update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? next(a) : a)) }), full).then(
      (l) => {
        setLib(l);
        return true;
      },
      (e) => {
        fail(e);
        return false;
      },
    );
  // An update or rollback can remove Notifications; its scheduled ones go too.
  const swap = (app: MiniApp, next: (a: MiniApp) => MiniApp) =>
    replace(app.id, next, [app.id]).then((ok) => (ok && app.notify && !next(app).notify ? clearNotifications(notifier, app.id).catch(fail) : undefined));
  const setActive = (app: MiniApp) => {
    replace(app.id, (a) => ({ ...a, disabled: !a.disabled })).then((ok) => {
      if (ok && !app.disabled) clearNotifications(notifier, app.id).catch(fail);
    });
  };
  const exportZip = async (app: MiniApp) => {
    const out = new File(Paths.cache, `${app.name.replace(/[^\w .-]/g, '_') || 'app'}.zip`);
    const body = zipApp({ ...app, packageId: app.packageId ?? app.id });
    if (disk) {
      const saved = await disk('export', out.name, '', { body: toBase64(body) });
      await Share.share({ url: saved.uri });
      return;
    }
    out.create({ overwrite: true });
    out.write(body);
    await Share.share({ url: out.uri });
  };
  const toggle = (list: string[] = [], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const beginEditing = () => {
    setQuery('');
    setGroup('');
    select(undefined);
    setEditing(true);
  };
  const actions = (app: MiniApp) => {
    const choices: [string, () => void][] = [
      ['Rearrange items', () => beginEditing()],
      ['Edit', () => router.push(`/edit/${app.id}`)],
      ['Data', () => router.push(`/data/${app.id}`)],
      ['Duplicate', () => duplicate(app.id)],
      [
        'Share code',
        () => {
          loadApp(app.id)
            .then((a) => Share.share({ title: app.name, message: a!.code }))
            .catch(fail);
        },
      ],
      [
        app.pinned ? 'Unpin' : 'Pin',
        () => {
          pin(app.id);
        },
      ],
      [
        'Export .zip',
        () => {
          loadApp(app.id)
            .then((a) => exportZip(a!))
            .catch((e) => Alert.alert('Export failed', String(e)));
        },
      ],
    ];
    const failed = (e: unknown) => Alert.alert('Folder sync failed', e instanceof Error ? e.message : String(e));
    choices.push([
      'Save to folder',
      () => {
        loadApp(app.id)
          .then((a) => saveToFolder(a!))
          .catch(failed);
      },
    ]);
    choices.push([
      'Reload from folder',
      () => {
        loadFromFolder()
          .then((pack) => swap(app, (a) => updateApp(a, pack)))
          .catch(failed);
      },
    ]);
    if (layout === 'dashboard')
      choices.push([
        ws?.wide?.includes(app.id) ? 'Small tile' : 'Wide tile',
        () => {
          change((w) => ({ wide: toggle(w.wide, app.id) }));
        },
      ]);
    if (ws?.apps)
      choices.push([
        'Remove from workspace',
        () => {
          change((w) => ({ apps: w.apps!.filter((x) => x !== app.id) }));
        },
      ]);
    if (app.previous)
      choices.push([
        `Roll back to ${versionName(app.previous.version)}`,
        () => {
          confirmDestructive(`Roll back ${app.name}?`, 'Code returns to the earlier version. Stored data is not rolled back.', 'Roll back', () => swap(app, rollback));
        },
      ]);
    choices.push([
      app.template ? 'Remove from templates' : 'Use as template',
      () => {
        replace(app.id, (a) => ({ ...a, template: !a.template }));
      },
    ]);
    choices.push([app.disabled ? 'Activate' : 'Deactivate', () => setActive(app)]);
    choices.push(['Uninstall', () => confirmDelete(app)]);
    return choices;
  };
  const picked = panel && 'id' in panel ? lib?.apps.find((a) => a.id === panel.id) : undefined;
  const folders = useMemo(() => [...new Set((lib?.apps ?? []).flatMap((a) => (a.folder ? [a.folder] : [])))], [lib]);
  const batch = (patch: Pick<MiniApp, 'folder' | 'pinned'>) => {
    const ids = new Set(selected);
    update((l) => {
      // A delayed sheet/alert action must not modify items in a hidden section.
      const eligible = scopedSelection(l, { id: workspaceId, section }, ids);
      if (!eligible.size) return l;
      return { ...l, apps: l.apps.map((a) => (eligible.has(a.id) ? { ...a, ...patch } : a)) };
    }).then((l) => {
      setLib(l);
      select(undefined);
    }, fail);
  };
  const moveTo = (id: string, folder?: string) => {
    replace(id, (a) => ({ ...a, folder }));
    close();
  };
  const newFolder = (id: string) =>
    Alert.prompt('New folder', undefined, (name) => {
      if (name.trim()) moveTo(id, name.trim().slice(0, 30));
    });
  const relabel = (from: string, to?: string) => update((l) => ({ ...l, apps: renameFolder(l.apps, from, to) })).then(setLib, fail);
  const folderOptions = (name: string) =>
    Alert.alert(name, 'Applies in every workspace. No app is deleted.', [
      { text: 'Rename', onPress: () => Alert.prompt('Rename folder', undefined, (to) => to.trim() && relabel(name, to), 'plain-text', name) },
      { text: 'Remove folder', style: 'destructive', onPress: () => relabel(name) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  const tags = all.filter((g) => g.startsWith('#'));
  const inFolder = panel?.type === 'folder' ? shown.filter((a) => a.folder === panel.name) : [];
  const viewChange = (patch: (view: ViewPrefs) => ViewPrefs) => change((w) => configure(w, section, patch(sectionView(w, section))));
  const run = (id: string) => {
    router.push(`/run/${id}`);
    void viewChange((v) => ({ recent: [id, ...(v.recent ?? []).filter((x) => x !== id)].slice(0, 30) }));
  };
  /** Folders move as one tile, so the saved order is every app of every tile. */
  const entriesAll = editing && ws ? tiles(arrange(inside, ws), true) : [];
  const reorder = (ids: string[]) => {
    const byId = new Map(entriesAll.map((e) => [e.id, e.apps.map((a) => a.id)]));
    return viewChange(() => ({ byName: false, order: ids.flatMap((id) => byId.get(id) ?? []) }));
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: editing ? SECTIONS[section] : '',
          headerTitle: editing
            ? undefined
            : () => (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {(['apps', 'scripts'] as const).map((k) => (
                    <Pressable
                      key={k}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: k === section }}
                      onPress={() => {
                        if (k !== section) {
                          select(undefined);
                          change(() => ({ lastSection: k }));
                        }
                      }}
                      style={{ minHeight: size.touch, justifyContent: 'center', paddingHorizontal: space.s }}
                    >
                      <Text style={{ fontWeight: k === section ? '700' : '400', fontSize: 16, color: k === section ? workspaceColor.text : workspaceColor.dim }}>{SECTIONS[k]}</Text>
                    </Pressable>
                  ))}
                </View>
              ),
          headerSearchBarOptions: editing
            ? undefined
            : {
                placeholder: 'Search',
                autoCapitalize: 'none',
                onChangeText: (e) => setQuery(e.nativeEvent.text),
                onCancelButtonPress: () => setQuery(''),
              },
          contentStyle: { backgroundColor: workspaceColor.bg },
          headerLeft: editing ? () => null : () => <WorkspaceButton label="Settings" icon="gearshape" onPress={() => router.push('/settings')} />,
          headerRight: editing
            ? () => <Action title="Done" onPress={() => setEditing(false)} />
            : () => (
                <WorkspaceButton
                  label="Add"
                  icon="plus"
                  onPress={() => {
                    select(undefined);
                    setPanel({ type: 'add' });
                  }}
                />
              ),
        }}
      />
      <Backdrop value={ws?.background}>
        {editing && ws ? (
          <ArrangeGrid
            key={`${ws.id}:${section}:${columns}`}
            columns={icons ? columns : 1}
            items={entriesAll.map((e) => ({
              id: e.id,
              label: e.app?.name ?? e.folder!,
              pinned: e.apps.some((a) => a.pinned),
              lead: e.app ? <AppIcon app={e.app} side={icons ? side : 34} circle={circle} /> : <FolderIcon apps={e.apps} side={icons ? side : 36} />,
            }))}
            onFolder={(id) => setPanel({ type: 'move', id })}
            onMove={reorder}
            onSettings={() => {
              setEditing(false);
              router.push(`/workspace?id=${ws.id}&section=${section}`);
            }}
          />
        ) : (
          <FlatList
            contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: space.l, gap: icons ? space.s : 0 }}
            key={`${ws?.id ?? ''}:${section}`}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            data={lines}
            keyExtractor={({ row }) => `${columns}:${row[0]!.id}`}
            contentInsetAdjustmentBehavior="automatic"
            ListHeaderComponent={
              lib ? (
                <View style={{ gap: space.s }}>
                  {changes.map((c) =>
                    c.missing ? (
                      <Text key={c.path} style={{ color: workspaceColor.warn }}>
                        Missing in Files · {c.path}. Restore the folder or uninstall.
                      </Text>
                    ) : (
                      <Action
                        key={c.path}
                        title={`${c.id ? 'Review' : 'Add'} · ${c.path}`}
                        onPress={() =>
                          Alert.alert(c.path, c.id ? 'Trust these edited files with the existing permissions? Only approve changes you recognize.' : 'Add this project without grants?', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Trust and load', onPress: () => acceptDocument(c, join).then(refresh, fail) },
                          ])
                        }
                      />
                    ),
                  )}
                  {error ? <State error={error} retry={refresh} /> : null}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Workspace ${ws!.name}`}
                      accessibilityHint="Switches workspace"
                      onPress={() => setPanel({ type: 'spaces' })}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: size.touch, flexShrink: 1 }}
                    >
                      <Squircle icon={ws!.icon ?? 'house.fill'} tint={ws!.accent ?? 'blue'} side={28} circle={circle} />
                      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ fontSize: 23, fontWeight: '600', color: workspaceColor.text, flexShrink: 1 }}>
                        {ws!.name}
                      </Text>
                      <Icon name="chevron.down" size={16} tint={workspaceColor.dim} />
                    </Pressable>
                    <WorkspaceButton label={`Layout, sort and filter. ${LAYOUTS[layout]}`} icon="slider.horizontal.3" onPress={() => setPanel({ type: 'views' })} />
                    <Action title={selected ? 'Done' : 'Edit'} onPress={() => (selected ? select(undefined) : beginEditing())} />
                  </View>
                  {selected ? (
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Action title="Select all" onPress={() => select(shown.map((a) => a.id))} />
                      {selected.length ? <Action title={`Actions (${selected.length})`} onPress={() => setPanel({ type: 'batch' })} /> : null}
                    </View>
                  ) : null}
                  {filter !== 'all' ? <Action title={`${filter} ×`} onPress={() => setFilters({ ...filters, [section]: 'all' })} /> : null}
                  {tags.length ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <Chips options={Object.fromEntries([['', 'All'], ...tags.map((t) => [t, t])])} value={active} onPick={setGroup} />
                    </ScrollView>
                  ) : null}
                </View>
              ) : error ? (
                <State error={error} retry={refresh} />
              ) : undefined
            }
            ListEmptyComponent={
              error ? undefined : (
                <View>
                  <State
                    loading={!lib}
                    icon={lib ? (query ? 'magnifyingglass' : 'square.stack') : undefined}
                    message={lib ? (query || active || filter !== 'all' ? 'No matches' : `No ${section} here yet`) : undefined}
                  />
                  {lib && !query ? (
                    <Action
                      title={section === 'scripts' ? 'Add script' : 'Add app'}
                      onPress={() => {
                        select(undefined);
                        setPanel({ type: 'add' });
                      }}
                    />
                  ) : null}
                  {lib && !query && ws?.apps ? <Action title="Choose apps" onPress={() => router.push(`/workspace?id=${ws.id}&section=${section}`)} /> : null}
                </View>
              )
            }
            renderItem={({ item: { row, heading, last } }) => (
              <View>
                {selected ? (
                  <Row label={row[0]!.app!.name} selected={selectedIds.has(row[0]!.id)} onPress={() => select(toggle(selected, row[0]!.id))} />
                ) : !icons ? (
                  <View>
                    {heading ? (
                      <Text accessibilityRole="header" style={{ fontSize: 13, fontWeight: '600', color: workspaceColor.dim, paddingTop: 16, paddingBottom: 6, paddingHorizontal: 6 }}>
                        {heading}
                      </Text>
                    ) : null}
                    <View
                      style={{
                        paddingHorizontal: 8,
                        ...(layout === 'grouped' && {
                          backgroundColor: workspaceColor.fill,
                          borderTopLeftRadius: heading ? 12 : 0,
                          borderTopRightRadius: heading ? 12 : 0,
                          borderBottomLeftRadius: last ? 12 : 0,
                          borderBottomRightRadius: last ? 12 : 0,
                        }),
                      }}
                    >
                      {row[0]!.app ? (
                        <MenuList app={row[0]!.app} last={last} dense={layout === 'dense'} onPress={() => run(row[0]!.id)} onOptions={() => setPanel({ type: 'app', id: row[0]!.id })} />
                      ) : (
                        <MenuRow
                          label={row[0]!.folder!}
                          detail={String(row[0]!.apps.length)}
                          lead={<FolderIcon apps={row[0]!.apps} side={36} />}
                          onPress={() => setPanel({ type: 'folder', name: row[0]!.folder! })}
                          onLongPress={() => folderOptions(row[0]!.folder!)}
                        />
                      )}
                    </View>
                  </View>
                ) : (
                  <>
                    {heading ? (
                      <Text accessibilityRole="header" style={{ fontSize: 15, fontWeight: '600', color: workspaceColor.dim, padding: space.s }}>
                        {heading}
                      </Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', gap: space.s, alignItems: 'flex-start' }}>
                      {row.map((e) =>
                        e.app ? (
                          <AppTile
                            key={e.id}
                            app={e.app}
                            hideName={ws!.hideNames}
                            side={side}
                            circle={circle}
                            wide={wide.includes(e.id)}
                            classic={layout === 'classic'}
                            onPress={() => run(e.id)}
                            onOptions={() => setPanel({ type: 'app', id: e.id })}
                          />
                        ) : (
                          <Tile
                            key={e.id}
                            label={e.folder!}
                            hint="Opens the folder"
                            hideName={ws!.hideNames}
                            onPress={() => setPanel({ type: 'folder', name: e.folder! })}
                            onOptions={() => folderOptions(e.folder!)}
                          >
                            <FolderIcon apps={e.apps} side={side} />
                          </Tile>
                        ),
                      )}
                      {Array.from({ length: wide.includes(row[0]!.id) ? 0 : columns - row.length }, (_, i) => (
                        <View key={i} style={{ flex: 1 }} />
                      ))}
                    </View>
                  </>
                )}
              </View>
            )}
          />
        )}
      </Backdrop>
      <Sheet
        open={!!panel}
        at={panel?.type === 'spaces' ? 'top' : panel?.type === 'folder' ? 'center' : 'bottom'}
        title={
          panel?.type === 'views'
            ? SECTIONS[section]
            : panel?.type === 'batch'
              ? `${selected?.length} selected`
              : panel?.type === 'spaces'
                ? 'Workspaces'
                : panel?.type === 'folder'
                  ? panel.name
                  : panel?.type === 'add'
                    ? 'Add'
                    : panel?.type === 'templates'
                      ? 'Templates'
                      : panel?.type === 'move'
                        ? 'Move to folder'
                        : picked?.name
        }
        onClose={() => close()}
        onDismiss={flush}
      >
        {panel?.type === 'views' && ws && (
          <>
            <MenuRow icon="checkmark.circle" label="Select items" onPress={() => close(() => select([]))} />
            <Chips options={{ all: 'All', favorites: 'Favorites', recent: 'Recent', pinned: 'Pinned' }} value={filter} onPick={(k) => close(() => setFilters({ ...filters, [section]: k }))} />
            <Chips options={{ manual: 'Manual order', name: 'Name' }} value={ws.byName ? 'name' : 'manual'} onPick={(k) => close(() => viewChange(() => ({ byName: k === 'name' })))} />
            {Object.entries(LAYOUTS).map(([key, label]) => (
              <MenuRow key={key} label={label} checked={key === layout} onPress={() => close(() => viewChange(() => ({ layout: key as Workspace['layout'] })))} />
            ))}
            <MenuRow icon="paintbrush" label="Customize workspace" onPress={() => close(() => router.push(`/workspace?id=${ws.id}&section=${section}`))} />
          </>
        )}
        {panel?.type === 'batch' && selected && (
          <>
            <MenuRow
              label="Add to favorites"
              icon="star"
              onPress={() =>
                close(() => {
                  viewChange((v) => ({ favorites: [...new Set([...(v.favorites ?? []), ...selected])] }));
                  select(undefined);
                })
              }
            />
            <MenuRow label="Pin" icon="pin" onPress={() => close(() => batch({ pinned: true }))} />
            <MenuRow label="Unpin" icon="pin.slash" onPress={() => close(() => batch({ pinned: false }))} />
            <MenuRow
              label="New folder"
              icon="folder.badge.plus"
              onPress={() =>
                close(() =>
                  Alert.prompt('New folder', 'Applies across workspaces', (name) => {
                    if (name.trim()) batch({ folder: name.trim().slice(0, 30) });
                  }),
                )
              }
            />
            <MenuRow label="Remove from folder" onPress={() => close(() => batch({ folder: undefined }))} />
            {folders.map((folder) => (
              <MenuRow key={folder} icon="folder" label={`Move to ${folder}`} onPress={() => close(() => batch({ folder }))} />
            ))}
          </>
        )}
        {panel?.type === 'spaces' && lib && (
          <>
            {workspaces(lib).map((w) => (
              <MenuRow
                key={w.id}
                label={w.name}
                detail={String(members(lib.apps, w).length)}
                checked={w.id === ws!.id}
                lead={<Squircle icon={w.icon ?? 'house.fill'} tint={w.accent ?? 'blue'} side={32} />}
                onPress={() => {
                  open(w.id);
                  close();
                }}
              />
            ))}
            <MenuRow label="Workspace settings" icon="paintbrush" onPress={() => close(() => router.push(`/workspace?id=${ws!.id}&section=${section}`))} />
            <MenuRow label="New workspace" icon="plus" onPress={() => close(createWorkspace)} />
            <MenuRow
              label="Import workspace"
              icon="square.and.arrow.down"
              onPress={() =>
                close(() => {
                  importSpace().catch(importFailed);
                })
              }
            />
          </>
        )}
        {panel?.type === 'add' && (
          <>
            <MenuRow
              label="New mini-app"
              icon="square.grid.2x2"
              onPress={() =>
                close(() => {
                  add({ name: 'Untitled', code: "console.log('Hello');", devMode: true }).catch(fail);
                })
              }
            />
            <MenuRow
              label="New script"
              icon="curlybraces"
              onPress={() =>
                close(() => {
                  add({ name: 'Untitled', kind: 'script', code: "return 'Hello';", devMode: true }).catch(fail);
                })
              }
            />
            <MenuRow label="From template" icon="square.on.square" onPress={() => setPanel({ type: 'templates' })} />
            <MenuRow
              label="Import file"
              icon="square.and.arrow.down"
              onPress={() =>
                close(() => {
                  importFile().catch(importFailed);
                })
              }
            />
          </>
        )}
        {panel?.type === 'templates' &&
          (lib?.apps.some((a) => a.template) ? (
            lib.apps.filter((a) => a.template).map((a) => <MenuRow key={a.id} label={a.name} lead={<AppIcon app={a} side={32} />} onPress={() => close(() => fromOne(a.id))} />)
          ) : (
            <State message="Hold a mini-app and choose Use as template." />
          ))}
        {panel?.type === 'folder' && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {inFolder.map((a) => (
              <View key={a.id} style={{ width: '33.3%' }}>
                <AppTile app={a} hideName={ws!.hideNames} side={56} circle={circle} onPress={() => close(() => run(a.id))} onOptions={() => setPanel({ type: 'app', id: a.id })} />
              </View>
            ))}
          </View>
        )}
        {panel?.type === 'app' && picked && (
          <>
            <MenuRow
              label={ws?.favorites?.includes(picked.id) ? 'Remove from favorites' : 'Add to favorites'}
              icon="star"
              onPress={() => close(() => viewChange((v) => ({ favorites: toggle(v.favorites, picked.id) })))}
            />
            <MenuRow label="Icon and color" icon="paintpalette" onPress={() => setPanel({ type: 'icon', id: picked.id })} />
            <MenuRow label="Move to folder" icon="folder" onPress={() => setPanel({ type: 'move', id: picked.id })} />
            {actions(picked).map(([name, job]) => (
              <MenuRow key={name} label={name} icon={actionIcon(name)} danger={name === 'Uninstall'} onPress={() => close(job)} />
            ))}
          </>
        )}
        {panel?.type === 'icon' && picked && (
          <>
            <View style={{ alignItems: 'center' }}>
              <AppIcon app={picked} side={72} circle={circle} />
            </View>
            <IconPicker
              icon={picked.icon ?? 'curlybraces'}
              tint={appTint(picked)}
              onPick={(patch) => {
                replace(picked.id, (a) => ({ ...a, ...patch }));
              }}
              onPhoto={() =>
                close(() => {
                  pickImage(180, true).then((icon) => {
                    if (icon) replace(picked.id, (a) => ({ ...a, icon }));
                  }, fail);
                })
              }
            />
          </>
        )}
        {panel?.type === 'move' && picked && (
          <>
            <MenuRow label="No folder" checked={!picked.folder} onPress={() => moveTo(picked.id)} />
            {folders.map((f) => (
              <MenuRow key={f} label={f} icon="folder" checked={picked.folder === f} onPress={() => moveTo(picked.id, f)} />
            ))}
            <MenuRow label="New folder" icon="folder.badge.plus" onPress={() => close(() => newFolder(picked.id))} />
          </>
        )}
      </Sheet>
    </>
  );
}

const ACTION_ICONS: Record<string, IconName> = {
  Edit: 'pencil',
  Data: 'externaldrive',
  'Rearrange items': 'arrow.up.arrow.down',
  Duplicate: 'plus.square.on.square',
  'Share code': 'square.and.arrow.up',
  Pin: 'pin',
  Unpin: 'pin.slash',
  'Export .zip': 'archivebox',
  'Save to folder': 'folder.badge.plus',
  'Reload from folder': 'arrow.clockwise',
  'Wide tile': 'rectangle',
  'Small tile': 'square',
  'Remove from workspace': 'minus.circle',
  'Use as template': 'doc.badge.plus',
  'Remove from templates': 'doc',
  Deactivate: 'pause.circle',
  Activate: 'play.circle',
  Uninstall: 'trash',
};
const actionIcon = (name: string): IconName => ACTION_ICONS[name] ?? 'arrow.uturn.backward';

function AppTile({
  app,
  hideName,
  side,
  circle,
  wide,
  classic,
  onPress,
  onOptions,
}: {
  app: MiniApp;
  hideName?: boolean;
  side: number;
  circle?: boolean;
  wide?: boolean;
  classic?: boolean;
  onPress: () => void;
  onOptions: () => void;
}) {
  return (
    <Tile pinned={app.pinned} label={app.name} hint={app.kind === 'script' ? 'Runs the script' : 'Runs the app'} hideName={hideName} wide={wide} onPress={onPress} onOptions={onOptions}>
      <AppIcon app={app} side={classic ? Math.min(side, 48) : side} circle={circle} />
    </Tile>
  );
}

function WorkspaceButton({ label, icon, onPress, disabled }: { label: string; icon: IconName; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ minWidth: size.touch, minHeight: size.touch, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.25 : pressed ? 0.55 : 1 })}
    >
      <Icon name={icon} size={19} tint={workspaceColor.text} />
    </Pressable>
  );
}

function MenuList({ app, dense, last, onPress, onOptions }: { app: MiniApp; dense: boolean; last: boolean; onPress: () => void; onOptions: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: last ? 0 : 0.5, borderBottomColor: workspaceColor.line }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[app.name, app.kind === 'script' && 'script', app.pinned && 'pinned', app.disabled && 'deactivated'].filter(Boolean).join(', ')}
        onPress={onPress}
        onLongPress={onOptions}
        style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: dense ? 44 : 56, paddingVertical: 5, opacity: pressed ? 0.5 : 1 })}
      >
        <AppIcon app={app} side={dense ? 24 : 36} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={{ fontSize: dense ? 14 : 16, fontFamily: dense ? 'Menlo' : undefined, color: workspaceColor.text }}>{app.name}</Text>
          {dense && !app.disabled ? null : (
            <Text style={{ fontSize: 12, color: workspaceColor.dim }}>{app.disabled ? 'Deactivated' : `${app.kind === 'script' ? 'Script · ' : ''}${app.ts ? 'TypeScript' : 'JavaScript'}`}</Text>
          )}
        </View>
        {app.pinned ? <Icon name="pin.fill" size={13} tint={workspaceColor.dim} /> : null}
      </Pressable>
      <WorkspaceButton label={`Options for ${app.name}`} icon="ellipsis" onPress={onOptions} />
    </View>
  );
}
