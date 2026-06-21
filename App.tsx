import { View, Platform, StatusBar, StyleSheet } from 'react-native';
import { MixerProvider } from '../components/mixer/MixerContext';
import { MixerUI } from '../components/mixer/MixerUI';

export default function Index() {
  return (
    <View style={styles.container}>
      {Platform.OS !== 'web' && <StatusBar barStyle="light-content" />}
      <MixerProvider>
        <MixerUI />
      </MixerProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08080F',
  },
});
