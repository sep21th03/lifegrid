import { UserProfile } from '../types/domain';

export const initialMockProfile: UserProfile = {
  id: 'user-local-01',
  displayName: '',
  birthDate: '1996-05-14',
  targetAgeYears: 90,
  onboardingCompleted: false,
  createdAt: new Date().toISOString(),
};
