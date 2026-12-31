import { requireNativeView } from 'expo';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import { newId, setInteractionUI, type MiniApp } from './core';
import { folderBridge } from './folders-native';
import { folderGrants } from './store';
import { documentResolver } from './paper';
import { transferOrder } from './reorder';
import type { UiNode } from './ui-schema';
import type { DragEvent } from '../sdk/host.d.ts';

type NativeProps = { config: string; style: ViewStyle; onInteraction: (event: { nativeEvent: { json: string } }) => void };
const module = folderBridge as unknown as { interactionVersion?: () => number } | null;
export const interactionAvailable = module?.interactionVersion?.() === 1;
setInteractionUI(interactionAvailable);
const Native = interactionAvailable ? requireNativeView<NativeProps>('AdhdFolders') : null;
const Session = createContext<{ scope: string; app: MiniApp; epoch: number } | null>(null);
export function InteractionSession({ app, children, epoch }: { app?: MiniApp | null; children: ReactNode; epoch: number }) {
  const [scope] = useState(newId);
  return <Session.Provider value={app ? { app, scope, epoch } : null}>{children}</Session.Provider>;
}
type Props<T> = { node: T; press: (id: string, value?: unknown) => void };
type Editor = Extract<UiNode, { type: 'richText' }>;
type Board = Extract<UiNode, { type: 'transfer' }>;
export function RichControl({ node, press }: Props<Editor>) {
  const session = useContext(Session);
  if (!Native || !session) return <Text>Rich text requires the 0.83 IPA.</Text>;
  const { runs, revision, command, label } = node;
  return (
    <Native
      style={{ height: node.height ?? 240, alignSelf: 'stretch', minWidth: 140 }}
      config={JSON.stringify({ mode: 'rich', runs, revision, command, label, clipboard: !!session.app.clipboard, scope: session.scope })}
      onInteraction={(e) => press(node.onEvent, JSON.parse(e.nativeEvent.json))}
    />
  );
}
export function TransferControl({ node, press }: Props<Board>) {
  const session = useContext(Session);
  const [board] = useState(newId);
  const [resolved, setResolved] = useState<{ key: string; refs: unknown[]; error?: string }>();
  const { items, columns = 1 } = node;
  const app = session?.app;
  const key = JSON.stringify([session?.scope, session?.epoch, app?.id, app?.storage, app?.folders, items]);
  const needsFiles = items.some((i) => 'file' in i.payload);
  useEffect(() => {
    if (!app || !needsFiles) return;
    let active = true;
    void (async () => {
      const grants = app.folders ? await folderGrants.load(app.id) : [];
      const resolve = documentResolver(app, grants);
      const refs = items.map(({ payload }) => {
        if (!('file' in payload)) return null;
        const file = payload.file;
        const resolved = resolve(file);
        const displayName = typeof file === 'object' && 'id' in file ? grants.find((g) => g.id === file.id)?.name : undefined;
        return { ...resolved, displayName };
      });
      if (active) setResolved({ key, refs });
    })().catch((e) => {
      if (active) setResolved({ key, refs: [], error: String(e) });
    });
    return () => {
      active = false;
    };
  }, [key, needsFiles, app, items]);
  if (!Native || !session || !app) return <Text>Drag and drop requires the 0.83 IPA.</Text>;
  if (needsFiles && resolved?.key !== key) return <Text>Checking file permissions…</Text>;
  if (needsFiles && resolved?.error) return <Text>{resolved.error}</Text>;
  const ids = items.map((i) => i.id);
  const external = node.external;
  const event = (e: DragEvent & { board?: string; offset?: number }, index: number) => {
    const { board: origin, offset, ...value } = e;
    const order = transferOrder(ids, board, index, { ...value, board: origin, offset });
    if (node.onChange && order) press(node.onChange, order);
    press(node.onEvent, value);
  };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'stretch' }}>
      {(items.length ? items : [null]).map((item, index) => {
        const config = {
          mode: 'tile',
          scope: session.scope,
          board,
          item,
          label: item?.label ?? node.label ?? 'Drop here',
          accept: node.accept ?? [],
          reorder: !!node.onChange,
          source: needsFiles ? resolved?.refs[index] : undefined,
          owner: app.storage ? app.id : undefined,
          allowImport: external === 'import' || external === 'both',
          allowExport: external === 'export' || external === 'both',
        };
        return (
          <Native
            key={item?.id ?? 'empty'}
            config={JSON.stringify(config)}
            style={{ height: 60, width: `${100 / (items.length ? columns : 1)}%` }}
            onInteraction={(e) => event(JSON.parse(e.nativeEvent.json), index)}
          />
        );
      })}
    </View>
  );
}
