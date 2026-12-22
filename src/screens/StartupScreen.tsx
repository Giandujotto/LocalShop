import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button, Empty } from '../ui/components';
import { COLORS } from '../ui/theme';

type Props = { status: 'loading' | 'error'; onRetry?: () => void };

export default function StartupScreen({ status, onRetry }: Props) {
  return (
    <View style={styles.container}>
      {status === 'loading' ? (
        <ActivityIndicator size="large" color={COLORS.accent} />
      ) : (
        <Empty
          icon="alert-circle-outline"
          title="Non riesco a leggere i dati"
          text="Non è stato cancellato nulla. Riprova; se continua, non disinstallare l’app: perderesti i dati salvati."
        >
          {onRetry && <Button label="Riprova" icon="refresh" onPress={onRetry} />}
        </Empty>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', backgroundColor: COLORS.bg },
});
