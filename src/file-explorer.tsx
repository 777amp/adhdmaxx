import { useState } from 'react';
import { ActionSheetIOS, Alert, Pressable, View } from 'react-native';
import { ENTRY, isBinary } from './pack';
import { fileTree } from './pack';
import { Action, Icon, Row, Section, space } from './ui';

type Props = {
  paths: string[]; current: string; entryName: string;
  onOpen: (path: string) => void; onAdd: () => void;
  onRename: (from: string, to: string) => void; onCopy: (path: string) => void; onCopyFolder: (folder: string) => void; onDelete: (path: string) => void;
};

/** Collapsed to the open file; expands to a folder tree. Hold a file for its options. */
export function FileExplorer({ paths, current, entryName, onOpen, onAdd, onRename, onCopy, onCopyFolder, onDelete }: Props) {
  const [expanded, setExpanded] = useState(false);
  const options = (path: string) =>
    ActionSheetIOS.showActionSheetWithOptions({ title: path, options: ['Cancel', 'Rename or move', 'Duplicate', 'Delete'], cancelButtonIndex: 0, destructiveButtonIndex: 3 }, (i) => {
      if (i === 1) Alert.prompt('Rename or move', 'Use folder/name.js to put it in a folder. require() paths are not updated.', (to) => onRename(path, to.trim()), 'plain-text', path);
      if (i === 2) onCopy(path);
      if (i === 3) onDelete(path);
    });
  const folderOptions = (folder: string) =>
    ActionSheetIOS.showActionSheetWithOptions({ title: folder, options: ['Cancel', 'Duplicate folder'], cancelButtonIndex: 0 }, (i) => { if (i) onCopyFolder(folder); });
  const file = (path: string, name: string, depth: number) => (
    <Pressable key={path} accessibilityRole="button" accessibilityState={{ selected: path === current }}
      accessibilityActions={path === ENTRY ? undefined : [{ name: 'options', label: 'Options' }]} onAccessibilityAction={() => options(path)}
      onPress={() => { onOpen(path); if (!isBinary(path)) setExpanded(false); }} onLongPress={path === ENTRY ? undefined : () => options(path)}>
      <View style={{ paddingLeft: depth * space.m }}>
        <Row label={name}>{path === current ? <Icon name="checkmark" size={16} /> : null}</Row>
      </View>
    </Pressable>
  );
  return (
    <Section title="Files">
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded((v) => !v)}>
        <Row label={current === ENTRY ? entryName : current}><Icon name={expanded ? 'chevron.up' : 'chevron.down'} size={14} /></Row>
      </Pressable>
      {expanded && <>
        {file(ENTRY, entryName, 0)}
        {fileTree(paths).map((e) => e.folder
          ? <Pressable key={e.path} accessibilityRole="button" accessibilityHint="Hold to duplicate" onLongPress={() => folderOptions(e.path)}
              accessibilityActions={[{ name: 'options', label: 'Options' }]} onAccessibilityAction={() => folderOptions(e.path)}>
              <View style={{ paddingLeft: e.depth * space.m }}><Row label={`${e.name}/`}><Icon name="folder" size={16} /></Row></View>
            </Pressable>
          : file(e.path, e.name, e.depth))}
        <Action title="Add file" onPress={onAdd} />
      </>}
    </Section>
  );
}
