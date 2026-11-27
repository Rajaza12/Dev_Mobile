import { Text, View, StyleSheet } from 'react-native';
import { useAppTheme } from '../../../styles/theme';

type AvatarProps = {
  name: string;
  accessibilityLabel?: string;
  size?: number;
};

export function Avatar({ name, accessibilityLabel, size = 44 }: AvatarProps) {
  const theme = useAppTheme();
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toLocaleUpperCase();

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? name}
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme.colors.softGreen,
        },
      ]}
    >
      <Text
        accessible={false}
        style={[styles.initials, { color: theme.colors.primary }]}
      >
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontSize: 15,
    fontWeight: '700',
  },
});
