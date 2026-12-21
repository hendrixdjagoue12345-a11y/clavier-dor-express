import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type BoutonProps = {
  titre: string;
  onPress: () => void;
  variante?: 'principal' | 'secondaire';
  chargement?: boolean;
  desactive?: boolean;
};

export function Bouton({
  titre,
  onPress,
  variante = 'principal',
  chargement = false,
  desactive = false,
}: BoutonProps) {
  const theme = useTheme();
  const principal = variante === 'principal';
  const inactif = desactive || chargement;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactif, busy: chargement }}
      disabled={inactif}
      onPress={onPress}
      style={({ pressed }) => [
        styles.bouton,
        principal
          ? { backgroundColor: Accent.principal }
          : { backgroundColor: theme.backgroundElement },
        (pressed || inactif) && styles.attenue,
      ]}>
      {chargement ? (
        <ActivityIndicator color={principal ? '#ffffff' : theme.text} />
      ) : (
        <ThemedText
          type="smallBold"
          style={[styles.titre, principal && { color: '#ffffff' }]}>
          {titre}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bouton: {
    minHeight: 48,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attenue: {
    opacity: 0.6,
  },
  titre: {
    fontSize: 16,
  },
});
