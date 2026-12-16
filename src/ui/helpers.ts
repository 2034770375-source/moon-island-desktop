export const moonPhases = [
  { name: '新月', note: '什么都没有，也挺好' },
  { name: '蛾眉月', note: '只亮了一点点' },
  { name: '上弦月', note: '有点亮，也有点没准备好' },
  { name: '盈凸月', note: '快要满了，还想再撑一下' },
  { name: '满月', note: '今天是亮的' },
  { name: '亏凸月', note: '还亮着，但开始松下来了' },
  { name: '下弦月', note: '只剩一半力气' },
  { name: '残月', note: '快要用完了，先休息' },
] as const;

const LIT = '#f5c451';
const DARK = '#161428';

export function phaseSvg(index: number, size = 28): string {
  const lit = `<circle cx="12" cy="12" r="8" fill="${LIT}"/>`;
  const cut = (cx: number, r: number) => `<circle cx="${cx}" cy="12" r="${r}" fill="${DARK}"/>`;
  let inner = '';
  if (index === 1) inner = lit + cut(9.4, 7.6);
  else if (index === 2) inner = `<path d="M12,4 A8,8 0 0,1 12,20 Z" fill="${LIT}"/>`;
  else if (index === 3) inner = lit + cut(0.8, 7.2);
  else if (index === 4) inner = lit;
  else if (index === 5) inner = lit + cut(23.2, 7.2);
  else if (index === 6) inner = `<path d="M12,4 A8,8 0 0,0 12,20 Z" fill="${LIT}"/>`;
  else if (index === 7) inner = lit + cut(14.6, 7.6);
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="12" cy="12" r="10.6" fill="${DARK}"/>
    <circle cx="12" cy="12" r="10.6" fill="none" stroke="rgba(233,238,247,.22)"/>
    ${inner}
  </svg>`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function formatDate(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function phasePathClass(index: number): string {
  return `phase-${index}`;
}

