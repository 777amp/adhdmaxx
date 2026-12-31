/** Types for the built-in modules: require('sdk/…'). */
declare module 'sdk/store' {
  export function value<T>(key: string, initial: T): { get(): Promise<T>; set(next: T): Promise<T> };
  export function collection<T extends object>(
    key: string,
  ): {
    all(): Promise<(T & { id: number })[]>;
    add(item: T): Promise<(T & { id: number })[]>;
    update(id: number, patch: Partial<T>): Promise<(T & { id: number })[]>;
    remove(id: number): Promise<(T & { id: number })[]>;
  };
}
declare module 'sdk/format' {
  export function plural(n: number, word: string, many?: string): string;
  export function bytes(n: number): string;
  export function ago(time: number, now?: number): string;
}
declare module 'sdk/ui' {
  type Node = import('./host').UiNode;
  type Children = (Node | Node[] | false | null | undefined)[];
  export function text(value: unknown, props?: object): Node;
  export function title(value: unknown): Node;
  export function caption(value: unknown): Node;
  export function column(...children: Children): Node;
  export function row(...children: Children): Node;
  export function section(title: string | undefined, ...children: Children): Node;
  export function button(title: string, onPress: () => unknown, props?: object): Node;
  export function field(label: string, value: unknown, onChange: (text: string) => unknown, props?: object): Node;
  export function stat(label: string, value: unknown): Node;
  export function list<T>(items: T[], render: (item: T) => Node, empty?: string): Node;
  export function confirm(title: string, action: string, onPress: () => unknown): Node;
}
