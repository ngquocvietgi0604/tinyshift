import type { ThemeKey } from './types';

export type Palette = {
  key: ThemeKey;
  label: string;
  bg: string;
  surface: string;
  surfaceSoft: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  primary: string;
  primarySoft: string;
  primaryStrong: string;
  onPrimary: string;
  accent: string;
  accentSoft: string;
  /** Borrowed by user (-) */
  borrow: string;
  borrowSoft: string;
  /** Lent to manager (+) */
  lend: string;
  lendSoft: string;
  /** Calendar worked-hours heat tints */
  calLight: string;
  calMedium: string;
  calHigh: string;
  coin: string;
  coinSoft: string;
  danger: string;
  dangerSoft: string;
  scrim: string;
  mascotFur: string;
  mascotEar: string;
  mascotCheek: string;
  mascotBadge: string;
};

const baseShared = {
  surface: '#FFFFFF',
  text: '#2D262B',
  textMuted: '#786D75',
  borrow: '#D85A6A',
  borrowSoft: '#FDECEF',
  lend: '#2E966C',
  lendSoft: '#E7F7F0',
  coin: '#D9931E',
  coinSoft: '#FFF5DB',
  danger: '#D64550',
  dangerSoft: '#FDEBED',
  scrim: 'rgba(45, 38, 43, 0.42)',
};

export const THEMES: Record<ThemeKey, Palette> = {
  peach: {
    ...baseShared,
    key: 'peach',
    label: 'Hồng Đào',
    bg: '#FFF8F3',
    surfaceSoft: '#FFF2E8',
    surfaceAlt: '#F8ECE3',
    border: '#F2E2D6',
    borderStrong: '#E7CFC0',
    primary: '#E97768',
    primarySoft: '#FFE8E2',
    primaryStrong: '#C85547',
    onPrimary: '#FFFFFF',
    accent: '#F5B841',
    accentSoft: '#FFF4D6',
    calLight: '#FFF0E6',
    calMedium: '#FFD9C8',
    calHigh: '#FFC1AE',
    mascotFur: '#F5C49B',
    mascotEar: '#F29EA6',
    mascotCheek: '#FF8D94',
    mascotBadge: '#E97768',
  },
  mint: {
    ...baseShared,
    key: 'mint',
    label: 'Xanh Mint',
    bg: '#F4FBF8',
    surfaceSoft: '#E8F7F0',
    surfaceAlt: '#E2F1EA',
    border: '#D5EAE0',
    borderStrong: '#BBDCCB',
    primary: '#3FA482',
    primarySoft: '#DFF5EC',
    primaryStrong: '#2C8265',
    onPrimary: '#FFFFFF',
    accent: '#F2B84B',
    accentSoft: '#FFF5D9',
    calLight: '#E8F8F1',
    calMedium: '#C8EEDD',
    calHigh: '#A2DFC4',
    mascotFur: '#F6E6D8',
    mascotEar: '#9EDAC1',
    mascotCheek: '#FFA6B0',
    mascotBadge: '#3FA482',
  },
  lavender: {
    ...baseShared,
    key: 'lavender',
    label: 'Tím Mochi',
    bg: '#FAF7FF',
    surfaceSoft: '#F2ECFD',
    surfaceAlt: '#EAE2FA',
    border: '#E4DAFA',
    borderStrong: '#D2C2F4',
    primary: '#8A6FD1',
    primarySoft: '#ECE5FC',
    primaryStrong: '#6D50B8',
    onPrimary: '#FFFFFF',
    accent: '#F29EB8',
    accentSoft: '#FDEAF1',
    calLight: '#F3EEFD',
    calMedium: '#E2D6FA',
    calHigh: '#CEBBF7',
    mascotFur: '#EFE6FA',
    mascotEar: '#F4A9C2',
    mascotCheek: '#FF9EB7',
    mascotBadge: '#8A6FD1',
  },
  butter: {
    ...baseShared,
    key: 'butter',
    label: 'Vàng Bơ',
    bg: '#FFFCF2',
    surfaceSoft: '#FFF6DC',
    surfaceAlt: '#F8EED0',
    border: '#F3E4B8',
    borderStrong: '#E7D193',
    primary: '#E5A124',
    primarySoft: '#FFF1C7',
    primaryStrong: '#B97A0C',
    onPrimary: '#FFFFFF',
    accent: '#F08A7C',
    accentSoft: '#FFE8E4',
    calLight: '#FFF8E3',
    calMedium: '#FFEBB3',
    calHigh: '#FFDC80',
    mascotFur: '#F7D7A8',
    mascotEar: '#F4A69E',
    mascotCheek: '#FF9A9A',
    mascotBadge: '#E5A124',
  },
  sky: {
    ...baseShared,
    key: 'sky',
    label: 'Xanh Trời',
    bg: '#F4F9FF',
    surfaceSoft: '#E8F3FF',
    surfaceAlt: '#DFECFA',
    border: '#D4E6FA',
    borderStrong: '#B6D4F4',
    primary: '#5694E3',
    primarySoft: '#E0EEFF',
    primaryStrong: '#3470BE',
    onPrimary: '#FFFFFF',
    accent: '#F5B841',
    accentSoft: '#FFF4D6',
    calLight: '#EBF4FF',
    calMedium: '#CDE3FE',
    calHigh: '#A9CEFC',
    mascotFur: '#F5E7DA',
    mascotEar: '#A9CEFC',
    mascotCheek: '#FFA3B0',
    mascotBadge: '#5694E3',
  },
};

export const FONT = {
  regular: 'BeVietnamPro-Regular',
  medium: 'BeVietnamPro-Medium',
  semibold: 'BeVietnamPro-SemiBold',
  bold: 'BeVietnamPro-Bold',
  extrabold: 'BeVietnamPro-ExtraBold',
} as const;

export const TYPE = {
  hero: { fontFamily: FONT.extrabold, fontSize: 28, lineHeight: 34 },
  title: { fontFamily: FONT.bold, fontSize: 20, lineHeight: 28 },
  heading: { fontFamily: FONT.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 20 },
  bodyStrong: { fontFamily: FONT.semibold, fontSize: 14, lineHeight: 20 },
  button: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: FONT.regular, fontSize: 12, lineHeight: 16 },
  captionStrong: { fontFamily: FONT.semibold, fontSize: 12, lineHeight: 16 },
  tiny: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 13 },
} as const;

export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 22 } as const;
export const RADIUS = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;
