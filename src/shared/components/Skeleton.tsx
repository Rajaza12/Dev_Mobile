import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useAppTheme } from '../../../styles/theme';

type SkeletonProps = {
  style?: ViewStyle;
};

export function Skeleton({ style }: SkeletonProps) {
  const theme = useAppTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.skeleton,
        { backgroundColor: theme.colors.border },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  skeleton: {
    minHeight: 16,
    borderRadius: 8,
  },
});
