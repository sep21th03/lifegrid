import { diffDays, parseISODate, toISODate } from './dateUtils';

export interface UpcomingHoliday {
  id: 'solar-new-year' | 'lunar-new-year';
  dateISO: string;
  daysRemaining: number;
  year: number;
  zodiacVi?: string;
  zodiacEn?: string;
}

// Exact Lunar New Year (Tet Nguyen Dan) 1st day dates (2025 - 2036)
const LUNAR_NEW_YEAR_DATES: Array<{
  year: number;
  dateISO: string;
  zodiacVi: string;
  zodiacEn: string;
}> = [
  { year: 2025, dateISO: '2025-01-29', zodiacVi: 'Ất Tỵ', zodiacEn: 'Year of the Snake' },
  { year: 2026, dateISO: '2026-02-17', zodiacVi: 'Bính Ngọ', zodiacEn: 'Year of the Horse' },
  { year: 2027, dateISO: '2027-02-06', zodiacVi: 'Đinh Mùi', zodiacEn: 'Year of the Goat' },
  { year: 2028, dateISO: '2028-01-26', zodiacVi: 'Mậu Thân', zodiacEn: 'Year of the Monkey' },
  { year: 2029, dateISO: '2029-02-13', zodiacVi: 'Kỷ Dậu', zodiacEn: 'Year of the Rooster' },
  { year: 2030, dateISO: '2030-02-03', zodiacVi: 'Canh Tuất', zodiacEn: 'Year of the Dog' },
  { year: 2031, dateISO: '2031-01-23', zodiacVi: 'Tân Hợi', zodiacEn: 'Year of the Pig' },
  { year: 2032, dateISO: '2032-02-11', zodiacVi: 'Nhâm Tý', zodiacEn: 'Year of the Rat' },
  { year: 2033, dateISO: '2033-01-31', zodiacVi: 'Quý Sửu', zodiacEn: 'Year of the Ox' },
  { year: 2034, dateISO: '2034-02-19', zodiacVi: 'Giáp Dần', zodiacEn: 'Year of the Tiger' },
  { year: 2035, dateISO: '2035-02-08', zodiacVi: 'Ất Mão', zodiacEn: 'Year of the Cat' },
  { year: 2036, dateISO: '2036-01-28', zodiacVi: 'Bính Thìn', zodiacEn: 'Year of the Dragon' },
];

export function getUpcomingHolidays(now: Date = new Date()): {
  solarNewYear: UpcomingHoliday;
  lunarNewYear: UpcomingHoliday;
} {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayISO = toISODate(today);

  // Next Solar New Year (Jan 1)
  const nextSolarYear =
    today.getMonth() === 0 && today.getDate() === 1
      ? today.getFullYear()
      : today.getFullYear() + 1;
  const solarDate = new Date(nextSolarYear, 0, 1);
  const solarNewYear: UpcomingHoliday = {
    id: 'solar-new-year',
    dateISO: toISODate(solarDate),
    daysRemaining: Math.max(0, diffDays(today, solarDate)),
    year: nextSolarYear,
  };

  // Next Lunar New Year (Tet)
  const nextLunar =
    LUNAR_NEW_YEAR_DATES.find(item => item.dateISO >= todayISO) ??
    LUNAR_NEW_YEAR_DATES[LUNAR_NEW_YEAR_DATES.length - 1]!;
  const lunarDate = parseISODate(nextLunar.dateISO);
  const lunarNewYear: UpcomingHoliday = {
    id: 'lunar-new-year',
    dateISO: nextLunar.dateISO,
    daysRemaining: Math.max(0, diffDays(today, lunarDate)),
    year: nextLunar.year,
    zodiacVi: nextLunar.zodiacVi,
    zodiacEn: nextLunar.zodiacEn,
  };

  return { solarNewYear, lunarNewYear };
}
