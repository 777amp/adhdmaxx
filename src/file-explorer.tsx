import { useState, useMemo } from 'react';
import { ActionSheetIOS, Alert, Pressable, View } from 'react-native';
import { ENTRY, fileTree } from './pack';
import { Action, Field, Icon, Row, Section, space } from './ui';

type Props = {
  paths: string[];
  current: string;
  entryName: string;
  onOpen: (path: string) => void;
  onAdd: () => void;
  onRename: (from: string, to: string) => void;
  onCopy: (path: string) => void;
  onCopyFolder: (folder: string) => void;
  onDelete: (path: string) => void;
};

/** The app's folder tree. Hold a file for its options. */
export function FileExplorer({ paths, current, entryName, onOpen, onAdd, onRename, onCopy, onCopyFolder, onDelete }: Props) {
  const [query, search] = useState('');
  const [collapsed, fold] = useState<string[]>([]);
  const tree = useMemo(() => fileTree(paths.filter((path) => path.toLowerCase().includes(query.trim().toLowerCase()))), [paths, query]);
  const options = (path: string) =>
    ActionSheetIOS.showActionSheetWithOptions({ title: path, options: ['Cancel', 'Rename or move', 'Duplicate', 'Delete'], cancelButtonIndex: 0, destructiveButtonIndex: 3 }, (i) => {
      if (i === 1) Alert.prompt('Rename or move', 'Use folder/name.js to put it in a folder. require() paths are not updated.', (to) => onRename(path, to.trim()), 'plain-text', path);
      if (i === 2) onCopy(path);
      if (i === 3) onDelete(path);
    });
  const folderOptions = (folder: string) =>
    ActionSheetIOS.showActionSheetWithOptions({ title: folder, options: ['Cancel', 'Duplicate folder'], cancelButtonIndex: 0 }, (i) => {
      if (i) onCopyFolder(folder);
    });
  const file = (path: string, name: string, depth: number) => (
    <Pressable
      key={path}
      accessibilityRole="button"
      accessibilityState={{ selected: path === current }}
      accessibilityActions={path === ENTRY ? undefined : [{ name: 'options', label: 'Options' }]}
      onAccessibilityAction={() => options(path)}
      onPress={() => onOpen(path)}
      onLongPress={path === ENTRY ? undefined : () => options(path)}
    >
      <View style={{ paddingLeft: Math.min(depth, 5) * space.m }}>
        <Row label={name}>{path === current ? <Icon name="checkmark" size={16} /> : null}</Row>
      </View>
    </Pressable>
  );
  return (
    <Section title="Project files" footer="Hold a file or folder for more actions.">
      {paths.length >= 8 || query ? <Field accessibilityLabel="Find project files" placeholder="Find by path" autoCapitalize="none" autoCorrect={false} value={query} onChangeText={search} /> : null}
      {file(ENTRY, entryName, 0)}
      {tree
        .filter((e) => query || !collapsed.some((prefix) => prefix !== e.path && e.path.startsWith(prefix)))
        .map((e) =>
          e.folder ? (
            <Pressable
              key={e.path}
              accessibilityRole="button"
              accessibilityHint="Tap to expand or collapse. Hold to duplicate."
              accessibilityState={{ expanded: !!query || !collapsed.includes(e.path) }}
              onPress={() => {
                search('');
                fold((old) => (old.includes(e.path) ? old.filter((x) => x !== e.path) : [...old, e.path]));
              }}
              onLongPress={() => folderOptions(e.path)}
              accessibilityActions={[{ name: 'options', label: 'Options' }]}
              onAccessibilityAction={() => folderOptions(e.path)}
            >
              <View style={{ paddingLeft: Math.min(e.depth, 5) * space.m }}>
                <Row label={`${e.name}/`}>
                  <Icon name={!query && collapsed.includes(e.path) ? 'chevron.right' : 'chevron.down'} size={16} />
                </Row>
              </View>
            </Pressable>
          ) : (
            file(e.path, e.name, e.depth)
          ),
        )}
      <Action title="Add file" onPress={onAdd} />
    </Section>
  );
}
