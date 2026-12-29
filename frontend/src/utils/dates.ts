const pad = (n: number) => String(n).padStart(2, '0');

// Local calendar date as YYYY-MM-DD. (toISOString() would use UTC and can show yesterday.)
export const toDateString = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayString = () => toDateString(new Date());

export const monthStartString = () => {
  const d = new Date();
  return toDateString(new Date(d.getFullYear(), d.getMonth(), 1));
};