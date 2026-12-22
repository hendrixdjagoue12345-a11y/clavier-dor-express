import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

type EcranDefilantProps = {
  children: ReactNode;
  // Active le « tirer pour actualiser » quand une fonction est fournie
  onActualiser?: () => void;
  actualisation?: boolean;
  // Marge basse pour ne pas passer sous la barre d'onglets
  avecOnglets?: boolean;
};

export function EcranDefilant({
  children,
  onActualiser,
  actualisation = false,
  avecOnglets = true,
}: EcranDefilantProps) {
  return (
    <ThemedView style={styles.ecran}>
      <SafeAreaView style={styles.zoneSure} edges={avecOnglets ? ['top'] : []}>
        <ScrollView
          // Sur iOS, décale le contenu sous l'en-tête de navigation
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[
            styles.contenu,
            { paddingBottom: (avecOnglets ? BottomTabInset : 0) + Spacing.four },
          ]}
          refreshControl={
            onActualiser ? (
              <RefreshControl refreshing={actualisation} onRefresh={onActualiser} />
            ) : undefined
          }>
          {children}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    alignItems: 'center',
  },
  zoneSure: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  contenu: {
    gap: Spacing.three,
    padding: Spacing.three,
  },
});
