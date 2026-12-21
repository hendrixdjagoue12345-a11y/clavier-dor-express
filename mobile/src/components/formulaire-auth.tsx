import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, MaxContentWidth, Spacing } from '@/constants/theme';

type FormulaireAuthProps = {
  titre: string;
  sousTitre: string;
  erreur: string | null;
  children: ReactNode;
};

// Mise en page commune aux écrans de connexion et d'inscription
export function FormulaireAuth({ titre, sousTitre, erreur, children }: FormulaireAuthProps) {
  return (
    <ThemedView style={styles.ecran}>
      <SafeAreaView style={styles.zoneSure}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.ecran}>
          <ScrollView
            contentContainerStyle={styles.contenu}
            keyboardShouldPersistTaps="handled">
            <ThemedText type="subtitle">{titre}</ThemedText>
            <ThemedText themeColor="textSecondary">{sousTitre}</ThemedText>

            {erreur ? (
              <ThemedText accessibilityRole="alert" style={{ color: Accent.erreur }}>
                {erreur}
              </ThemedText>
            ) : null}

            {children}
          </ScrollView>
        </KeyboardAvoidingView>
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
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
});
