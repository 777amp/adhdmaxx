import { SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <View style={styles.content}>
        <Text style={styles.title}>ADHDMaxx</Text>
        <Text style={styles.subtitle}>Expo starter ready.</Text>
        <Text style={styles.detail}>
          Mini-app launcher and sandboxed runtime are upcoming milestones.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#101114' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  title: { color: '#fff', fontSize: 30, fontWeight: '700' },
  subtitle: { color: '#dedfe4', fontSize: 17, marginTop: 10 },
  detail: { color: '#9ca3af', fontSize: 14, lineHeight: 21, marginTop: 12 },
});
