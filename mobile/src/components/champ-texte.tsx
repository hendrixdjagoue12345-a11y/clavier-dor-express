import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ChampTexteProps = TextInputProps & {
  libelle: string;
};

export function ChampTexte({ libelle, style, ...props }: ChampTexteProps) {
  const theme = useTheme();

  return (
    <View style={styles.conteneur}>
      <ThemedText type="smallBold">{libelle}</ThemedText>
      <TextInput
        accessibilityLabel={libelle}
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.champ,
          { backgroundColor: theme.backgroundElement, color: theme.text },
          style,
        ]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    gap: Spacing.one,
  },
  champ: {
    minHeight: 48,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
});
