/** S63: a deferrable iOS background task, and a log that shows when it really ran. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { AppState } from 'react-native';

const TASK = 'adhdmaxx-background';
const KEY = 'background-runs';
type Entry = { at: number; state: string };

// Absent in IPAs older than 0.66.0, where importing the packages would throw.
const present = !!requireOptionalNativeModule('ExpoBackgroundTask') && !!requireOptionalNativeModule('ExpoTaskManager');
const libs = present
  ? {
      task: require('expo-background-task') as typeof import('expo-background-task'),
      manager: require('expo-task-manager') as typeof import('expo-task-manager'),
    }
  : null;

const read = async (): Promise<Entry[]> => JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');

// Must be defined at load, so a background launch finds it.
libs?.manager.defineTask(TASK, async () => {
  await AsyncStorage.setItem(KEY, JSON.stringify([...(await read()), { at: Date.now(), state: AppState.currentState }].slice(-20)));
  return libs.task.BackgroundTaskResult.Success;
});

export async function startBackground() {
  if (!libs || !(await libs.manager.isAvailableAsync())) return;
  await libs.task.registerTaskAsync(TASK, { minimumInterval: 15 });
}

/** Asks iOS to run the task now (debug builds only). Returns when it was asked. */
export async function probeBackground() {
  const asked = Date.now();
  if (libs) {
    await startBackground();
    await libs.task.triggerTaskWorkerForTestingAsync();
  }
  return asked;
}

/** Lines for the test report. `asked` is from probeBackground(). */
export async function backgroundReport(asked: number | null): Promise<string> {
  if (!libs) return 'Background: not in this build (needs the 0.66.0 IPA)';
  const runs = await read();
  const registered = await libs.manager.isTaskRegisteredAsync(TASK);
  const status = (await libs.task.getStatusAsync()) === libs.task.BackgroundTaskStatus.Available ? 'available' : 'restricted';
  const forced = asked === null ? 'not run' : runs.some((r) => r.at >= asked) ? 'PASS' : 'FAIL';
  return [`Background: ${status}, registered ${registered ? 'yes' : 'no'}, forced run ${forced}`, ...runs.map((r) => `   ran ${new Date(r.at).toISOString()} (${r.state})`)].join('\n');
}
