import React from 'react';
import { AnimatedProgress } from './v2/AnimatedProgress';

interface ProgressBarProps {
  ratio: number; // 0..1
  color?: string;
  height?: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  ratio,
  color,
  height = 8,
}) => <AnimatedProgress ratio={ratio} color={color} height={height} />;
