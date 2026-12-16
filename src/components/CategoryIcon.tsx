import React from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Compass,
  Flag,
  GraduationCap,
  Heart,
  Home,
  Mountain,
  Sparkles,
  Sun,
} from 'lucide-react-native';
import { LifeCategoryId, MilestoneIconName } from '../types/domain';

interface MilestoneIconProps {
  name: MilestoneIconName;
  size?: number;
  color: string;
}

export const MilestoneIcon: React.FC<MilestoneIconProps> = ({
  name,
  size = 18,
  color,
}) => {
  const strokeWidth = 1.75;
  switch (name) {
    case 'award':
      return <Award size={size} color={color} strokeWidth={strokeWidth} />;
    case 'briefcase':
      return <Briefcase size={size} color={color} strokeWidth={strokeWidth} />;
    case 'graduation-cap':
      return (
        <GraduationCap size={size} color={color} strokeWidth={strokeWidth} />
      );
    case 'heart':
      return <Heart size={size} color={color} strokeWidth={strokeWidth} />;
    case 'compass':
      return <Compass size={size} color={color} strokeWidth={strokeWidth} />;
    case 'home':
      return <Home size={size} color={color} strokeWidth={strokeWidth} />;
    case 'sparkles':
      return <Sparkles size={size} color={color} strokeWidth={strokeWidth} />;
    case 'book-open':
      return <BookOpen size={size} color={color} strokeWidth={strokeWidth} />;
    case 'mountain':
      return <Mountain size={size} color={color} strokeWidth={strokeWidth} />;
    case 'flag':
    default:
      return <Flag size={size} color={color} strokeWidth={strokeWidth} />;
  }
};

interface CategoryIconProps {
  category: LifeCategoryId;
  size?: number;
  color: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category,
  size = 16,
  color,
}) => {
  const strokeWidth = 1.75;
  switch (category) {
    case 'childhood':
      return <Sun size={size} color={color} strokeWidth={strokeWidth} />;
    case 'school':
      return <BookOpen size={size} color={color} strokeWidth={strokeWidth} />;
    case 'university':
      return (
        <GraduationCap size={size} color={color} strokeWidth={strokeWidth} />
      );
    case 'career':
      return <Briefcase size={size} color={color} strokeWidth={strokeWidth} />;
    case 'family':
      return <Heart size={size} color={color} strokeWidth={strokeWidth} />;
    case 'travel':
      return <Compass size={size} color={color} strokeWidth={strokeWidth} />;
    case 'achievement':
      return <Award size={size} color={color} strokeWidth={strokeWidth} />;
    case 'custom':
    default:
      return <Sparkles size={size} color={color} strokeWidth={strokeWidth} />;
  }
};
