import { useMemo } from 'react';
import { LifeProgressSummary } from '../types/domain';
import { useUIStore } from '../services/uiStore';
import { computeLifeSummary } from '../utils/dateUtils';

export function useLifeSummary(): LifeProgressSummary {
  const birthDate = useUIStore(state => state.profile.birthDate);
  const targetAgeYears = useUIStore(state => state.profile.targetAgeYears);

  return useMemo(
    () => computeLifeSummary(birthDate, targetAgeYears),
    [birthDate, targetAgeYears],
  );
}
