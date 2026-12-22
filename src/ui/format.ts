const MONTHS = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
];
const DAYS = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];

const pad = (n: number) => String(n).padStart(2, '0');

export const monthName = (date: Date) => MONTHS[date.getMonth()] ?? '';
export const dayName = (date: Date) => `${DAYS[date.getDay()]} ${date.getDate()}`;
export const shortDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${monthName(d).toLowerCase()} ${d.getFullYear()}`;
};
export const time = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
