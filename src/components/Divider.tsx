import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../hooks/useAppTheme';
import { hairline } from '../theme/tokens';

interface DividerProps {
  verticalMargin?: number;
}

export const Divider: React.FC<DividerProps> = ({ verticalMargin = 0 }) => {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.line,
        {
          backgroundColor: colors.border,
          marginVertical: verticalMargin,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  line: {
    height: hairline,
    width: '100%',
  },
});
