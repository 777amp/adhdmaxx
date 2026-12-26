import type { UiNode } from './ui-schema';

function walk(node: UiNode, visit: (node: UiNode, path: string, depth: number) => void, path = 'root', depth = 1) {
  visit(node, path, depth);
  if ('children' in node)
    node.children?.forEach((child, i) => {
      walk(child, visit, `${path}.children[${i}]`, depth + 1);
    });
}

/** Trees that are valid but will not behave as written. */
export function warnings(root: UiNode): string[] {
  const out: string[] = [];
  walk(root, (n, path) => {
    const warn = (why: string) => out.push(`${why} at ${path}`);
    if (n.type === 'input' && n.value !== undefined && !n.onChange) warn('input has a value but no onChange, so a redraw can discard typing');
    if (n.type === 'picker' && n.value && !n.options.includes(n.value)) warn('picker value is not one of its options');
    if (n.type === 'stepper' && (n.value < (n.min ?? -Infinity) || n.value > (n.max ?? Infinity))) warn('stepper value is outside min and max');
    if (n.type === 'screen' && !n.title) warn('screen has no title');
  });
  return out.slice(0, 10);
}

/** The drawn tree as indented text. */
export function outline(root: UiNode): string {
  const lines: string[] = [];
  let count = 0,
    deepest = 0;
  walk(root, (n, _, depth) => {
    count++;
    deepest = Math.max(deepest, depth);
    const label = 'title' in n ? n.title : 'label' in n ? n.label : n.type === 'text' ? n.value : 'name' in n ? n.name : undefined;
    if (lines.length < 60) lines.push(`${'  '.repeat(depth - 1)}${n.type}${label ? ` "${label.slice(0, 30)}"` : ''}`);
  });
  if (count > lines.length) lines.push(`… ${count - lines.length} more`);
  return [`UI: ${count}/500 components, depth ${deepest}/10`, ...lines].join('\n');
}
