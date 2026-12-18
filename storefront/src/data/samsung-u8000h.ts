export const samsungU8000h = 'a419c680-0c05-4612-a57b-6ee250e27e81';
export function samsungSize(label?: string) {
  const match = label?.match(/(?:^|\D)(50|55|65)\s*(?:["″”]|pulg|$)/i);
  return match ? Number(match[1]) as 50 | 55 | 65 : null;
}
// Samsung Colombia spec sheets, UN50/55/65U8000HKXZL. All values in mm.
// https://www.samsung.com/co/tvs/uhd-4k-tv/
export const samsungDimensions = {
  50: { width: 1110.8, height: 643.8, depth: 76.4, standHeight: 696, standDepth: 199, standWidth: 747 },
  55: { width: 1224.6, height: 707.8, depth: 76.6, standHeight: 760, standDepth: 199, standWidth: 812.6 },
  65: { width: 1444.1, height: 831.2, depth: 76.8, standHeight: 882.2, standDepth: 222, standWidth: 1004.6 },
} as const;
