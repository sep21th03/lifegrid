import React, { useEffect, useRef, useState } from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  formatter?: (val: number) => string;
  style?: StyleProp<TextStyle>;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  duration = 560,
  formatter = v => Math.round(v).toLocaleString(),
  style,
}) => {
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState<number>(value);
  const prevValueRef = useRef<number>(value);

  useEffect(() => {
    if (reducedMotion || prevValueRef.current === value) {
      setDisplay(value);
      prevValueRef.current = value;
      return;
    }

    const from = prevValueRef.current;
    const to = value;
    prevValueRef.current = value;
    const startTime = Date.now();
    let rafId = 0;

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [duration, reducedMotion, value]);

  return <Text style={style}>{formatter(display)}</Text>;
};
