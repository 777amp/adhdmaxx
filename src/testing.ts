/** Device checks for this patch, shown in Settings > Testing. Replace the list in every patch. */
type Grant = { secrets?: boolean; hosts?: string[] };
const app = (id: string, name: string, code: string, grant: Grant = {}) => ({ id: `test-${id}`, name, code, storage: false, ...grant });

export type Check = { title: string; steps: string[]; open: 'run' | 'edit'; app: ReturnType<typeof app>; expect: string };

export const CHECKS: Check[] = [
  {
    title: '1. Hosts label',
    steps: ['Tap Open editor, then the gear.', 'Pass: "Allowed hosts" is written above the box containing example.com.'],
    open: 'edit',
    expect: 'ok',
    app: app('hosts', 'Test 0.19.1 hosts', "return 'ok';", { hosts: ['example.com'] }),
  },
];
