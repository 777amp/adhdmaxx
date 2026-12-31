/** Native notifications, location and event sources. */
import { HostError } from './errors.ts';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Appearance, AppState } from 'react-native';
import type { Sources } from './events';
import type { Notifier } from './notify';

// Without a handler iOS shows nothing while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export const notifier: Notifier = {
  permit: async () => (await Notifications.requestPermissionsAsync()).granted,
  schedule: (identifier, { title, body, seconds }) =>
    Notifications.scheduleNotificationAsync({
      identifier,
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds },
    }),
  cancel: (id) => Notifications.cancelScheduledNotificationAsync(id),
  pending: async () => (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier),
};

const permitLocation = async () => {
  if (!(await Location.requestForegroundPermissionsAsync()).granted) {
    throw new HostError('permission', 'Location access is off. Allow it in iOS Settings (for ADHDMaxx, or for Expo Go).');
  }
};
const point = ({ coords }: Location.LocationObject) => ({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy ?? null });

export const currentLocation = async () => {
  await permitLocation();
  return point(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
};

export const sources = (app: string): Sources => ({
  appstate: (emit) => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'background') emit(state);
    });
    return () => sub.remove();
  },
  theme: (emit) => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => emit(colorScheme === 'dark' ? 'dark' : 'light'));
    return () => sub.remove();
  },
  location: async (emit) => {
    await permitLocation();
    const sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 10 }, (p) => emit(point(p)));
    return () => sub.remove();
  },
  notification: (emit) => {
    const sub = Notifications.addNotificationReceivedListener(({ request }) => {
      if (!request.identifier.startsWith(`${app}:`)) return;
      emit({ name: request.identifier.slice(app.length + 1), title: request.content.title, body: request.content.body });
    });
    return () => sub.remove();
  },
});
