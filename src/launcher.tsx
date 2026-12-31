import { memo, type ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Modal, PlatformColor, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MiniApp } from './core';
import { color, Field, font, Icon, size, space, type IconName } from './ui';
import { launcherMetrics } from './workspace-style';
import { ACCENTS, SYMBOLS, type Accent, type Workspace } from './workspaces';

export const workspaceColor = color;
export const ACCENT = Object.fromEntries(Object.keys(ACCENTS).map((k) => [k, PlatformColor(`system${k[0]!.toUpperCase()}${k.slice(1)}`)])) as Record<Accent, ReturnType<typeof PlatformColor>>;
const KEYS = Object.keys(ACCENTS) as Accent[];
/** Apps without a chosen color get a stable one from their id. */
export const appTint = (a: MiniApp) => a.tint ?? KEYS[[...a.id].reduce((n, c) => n + c.charCodeAt(0), 0) % (KEYS.length - 1)]!;

export const Squircle = memo(function Squircle({ icon, tint, side, circle, neutral }: { icon: string; tint: Accent; side: number; circle?: boolean; neutral?: boolean }) {
  return (
    <View
      style={{
        width: side,
        height: side,
        borderRadius: circle ? side / 2 : side * 0.23,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: neutral ? workspaceColor.elevated : ACCENT[tint],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon.startsWith('data:image/') ? (
        <Image source={{ uri: icon }} style={{ width: side, height: side, borderRadius: circle ? side / 2 : side * 0.23 }} />
      ) : /^[a-z0-9.]+$/.test(icon) ? (
        <Icon name={icon as IconName} size={side * 0.52} tint={neutral ? workspaceColor.text : 'white'} />
      ) : (
        <Text allowFontScaling={false} style={{ fontSize: side * 0.55 }}>
          {icon}
        </Text>
      )}
    </View>
  );
});

export const AppIcon = ({ app, side, circle }: { app: MiniApp; side: number; circle?: boolean }) => (
  <View style={{ opacity: app.disabled ? 0.4 : 1 }}>
    <Squircle
      icon={app.disabled ? 'pause.fill' : (app.icon ?? (app.kind === 'script' ? 'terminal.fill' : 'app.fill'))}
      tint={appTint(app)}
      side={side}
      circle={circle}
      neutral={!app.tint && !!app.icon}
    />
  </View>
);

export function FolderIcon({ apps, side }: { apps: MiniApp[]; side: number }) {
  return (
    <View
      style={{
        width: side,
        height: side,
        borderRadius: side * 0.23,
        borderCurve: 'continuous',
        backgroundColor: workspaceColor.fill,
        padding: side * 0.11,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignContent: 'flex-start',
        gap: side * 0.06,
      }}
    >
      {apps.slice(0, 9).map((a) => (
        <AppIcon key={a.id} app={a} side={side * 0.21} />
      ))}
    </View>
  );
}

export function Tile({
  pinned,
  label,
  hint,
  hideName,
  wide,
  onPress,
  onOptions,
  children,
}: {
  pinned?: boolean;
  label: string;
  hint?: string;
  hideName?: boolean;
  wide?: boolean;
  onPress: () => void;
  onOptions?: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pinned ? `${label}, pinned` : label}
      accessibilityHint={hint}
      accessibilityActions={onOptions ? [{ name: 'options', label: 'Options' }] : undefined}
      onAccessibilityAction={onOptions}
      onPress={onPress}
      onLongPress={onOptions}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: 'center',
        gap: space.xs,
        paddingVertical: space.s,
        opacity: pressed ? 0.6 : 1,

        ...(wide && { flexDirection: 'row', gap: space.m, padding: space.m, backgroundColor: workspaceColor.fill, borderRadius: 22, borderCurve: 'continuous' }),
      })}
    >
      <View>
        {children}
        {pinned ? (
          <View style={{ position: 'absolute', top: -4, right: -4, padding: 3, borderRadius: 10, backgroundColor: workspaceColor.elevated }}>
            <Icon name="pin.fill" size={10} tint={workspaceColor.dim} />
          </View>
        ) : null}
      </View>
      {hideName && !wide ? null : (
        <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[wide ? font.body : { fontSize: 12 }, { color: workspaceColor.text }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

/** The one popup used for the workspace dropdown, folders and menus. */
export function Sheet({
  open,
  at,
  title,
  onClose,
  onDismiss,
  children,
}: {
  open: boolean;
  at: 'top' | 'center' | 'bottom';
  title?: string;
  onClose: () => void;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const inset = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} onDismiss={onDismiss}>
      <KeyboardAvoidingView
        behavior="padding"
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        style={{
          flex: 1,
          justifyContent: at === 'top' ? 'flex-start' : at === 'center' ? 'center' : 'flex-end',
          paddingHorizontal: space.m,
          paddingTop: inset.top + (at === 'top' ? size.touch : space.m),
          paddingBottom: inset.bottom + space.s,
        }}
      >
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.4)' }} />
        <View style={{ maxHeight: '85%', backgroundColor: workspaceColor.fill, borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden' }}>
          <ScrollView keyboardDismissMode="interactive" bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.m, gap: space.xs }}>
            {title ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: size.touch, gap: space.s }}>
                <Text accessibilityRole="header" style={[font.body, { flex: 1, fontWeight: '600', color: workspaceColor.text }]}>
                  {title}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  onPress={onClose}
                  style={{ minWidth: size.touch, minHeight: size.touch, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Icon name="xmark" size={16} tint={workspaceColor.dim} />
                </Pressable>
              </View>
            ) : null}
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function MenuRow({
  label,
  detail,
  icon,
  lead,
  checked,
  danger,
  onPress,
  onLongPress,
}: {
  label: string;
  detail?: string;
  icon?: IconName;
  lead?: ReactNode;
  checked?: boolean;
  danger?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!checked }}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityActions={onLongPress ? [{ name: 'options', label: 'Options' }] : undefined}
      onAccessibilityAction={onLongPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.m,
        minHeight: size.row,
        paddingHorizontal: space.s,
        borderRadius: size.radius,
        backgroundColor: pressed || checked ? workspaceColor.elevated : undefined,
      })}
    >
      {lead ?? (icon ? <Icon name={icon} tint={danger ? workspaceColor.danger : workspaceColor.tint} /> : null)}
      <Text style={[font.body, { flex: 1, color: danger ? workspaceColor.danger : workspaceColor.text }]}>{label}</Text>
      {detail ? <Text style={[font.caption, { color: workspaceColor.dim }]}>{detail}</Text> : null}
      {checked ? <Icon name="checkmark" size={16} /> : null}
    </Pressable>
  );
}

export function Chips<K extends string>({ options, value, onPick }: { options: Record<K, string>; value: K; onPick: (k: K) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s, paddingVertical: space.s }}>
      {(Object.keys(options) as K[]).map((k) => (
        <Pressable
          key={k}
          accessibilityRole="button"
          accessibilityState={{ selected: k === value }}
          onPress={() => onPick(k)}
          style={{ minHeight: size.touch, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 9, backgroundColor: k === value ? workspaceColor.elevated : undefined }}
        >
          <Text maxFontSizeMultiplier={1.4} style={[{ fontSize: 15, fontWeight: k === value ? '600' : '400', color: k === value ? workspaceColor.text : workspaceColor.dim }]}>
            {options[k]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function IconPicker({ icon, tint, onPick, onPhoto }: { icon: string; tint: Accent; onPick: (patch: { icon?: string; tint?: Accent }) => void; onPhoto: () => void }) {
  const wrap = { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s, paddingVertical: space.s } as const;
  const cell = (on: boolean) =>
    ({
      width: size.touch,
      height: size.touch,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: size.radius,
      borderWidth: 2,
      borderColor: on ? workspaceColor.tint : 'transparent',
    }) as const;
  return (
    <>
      <Field
        accessibilityLabel="Emoji or SF Symbol name"
        placeholder="Type an emoji or SF Symbol name"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={(e) => {
          const next = e.nativeEvent.text.trim().slice(0, 40);
          if (next) onPick({ icon: next });
        }}
      />
      <MenuRow label="Choose photo" icon="photo" onPress={onPhoto} />
      <View style={wrap}>
        {KEYS.map((k) => (
          <Pressable key={k} accessibilityRole="button" accessibilityLabel={ACCENTS[k]} accessibilityState={{ selected: k === tint }} onPress={() => onPick({ tint: k })} style={cell(k === tint)}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: ACCENT[k] }} />
          </Pressable>
        ))}
      </View>
      <View style={wrap}>
        {SYMBOLS.map((s) => (
          <Pressable
            key={s}
            accessibilityRole="button"
            accessibilityLabel={s.replaceAll('.', ' ')}
            accessibilityState={{ selected: s === icon }}
            onPress={() => onPick({ icon: s })}
            style={cell(s === icon)}
          >
            <Icon name={s as IconName} tint={workspaceColor.text} />
          </Pressable>
        ))}
      </View>
    </>
  );
}

/** The workspace background: a color wash or a dimmed photo behind the launcher. */
export function Backdrop({ value, children }: { value?: string; children: ReactNode }) {
  const fill = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } as const;
  return (
    <View style={{ flex: 1, backgroundColor: workspaceColor.bg }}>
      {value?.startsWith('data:') ? (
        <>
          <Image source={{ uri: value }} style={[fill, { width: '100%', height: '100%' }]} />
          <View style={[fill, { backgroundColor: workspaceColor.bg, opacity: 0.35 }]} />
        </>
      ) : value && Object.hasOwn(ACCENT, value) ? (
        <View style={[fill, { backgroundColor: ACCENT[value as Accent], opacity: 0.22 }]} />
      ) : null}
      {children}
    </View>
  );
}

/** A small picture of the workspace as the launcher draws it: layout, icon size, shape, names, background. */
export function Preview({ workspace: w, apps, width, fontScale }: { workspace: Workspace & { density?: 'tight' | 'roomy' }; apps: MiniApp[]; width: number; fontScale: number }) {
  const { columns, side, grid } = launcherMetrics(width, w.layout === 'grouped' ? 'grid' : (w.layout ?? 'list'), fontScale, w.iconSize, w.density);
  const shown = apps.slice(0, grid ? columns * 2 : 3);
  return (
    <View accessible accessibilityLabel={`Preview of ${w.name}`} style={{ height: 190, borderRadius: size.radius, overflow: 'hidden' }}>
      <Backdrop value={w.background}>
        <View style={{ flexDirection: grid ? 'row' : 'column', flexWrap: grid ? 'wrap' : 'nowrap', padding: space.s }}>
          {shown.map((a) => (
            <View
              key={a.id}
              style={
                grid ? { width: `${100 / columns}%`, alignItems: 'center', paddingVertical: space.s, gap: space.xs } : { flexDirection: 'row', alignItems: 'center', gap: space.s, padding: space.xs }
              }
            >
              <AppIcon app={a} side={grid ? side : 34} circle={w.shape === 'circle'} />
              {w.hideNames && grid ? null : (
                <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontSize: 12, color: workspaceColor.text }}>
                  {a.name}
                </Text>
              )}
            </View>
          ))}
        </View>
        {shown.length ? null : <Text style={[font.caption, { color: workspaceColor.dim, textAlign: 'center' }]}>No apps in this workspace</Text>}
      </Backdrop>
    </View>
  );
}
