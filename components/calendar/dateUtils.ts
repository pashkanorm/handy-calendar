export const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getYearDateRange = (year: number) => {
  return {
    start: new Date(year, 0, 1),
    end: new Date(year, 11, 31),
  };
};

export const getDayDifference = (date1: string, date2: string): number => {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  const utc1 = Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate());
  const utc2 = Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate());
  return Math.abs(Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24)));
};

export const getAdjacentDates = (
  date: string,
): { prev: string; next: string } => {
  const d = new Date(date);
  const prev = new Date(d);
  prev.setDate(prev.getDate() - 1);

  const next = new Date(d);
  next.setDate(next.getDate() + 1);

  return {
    prev: formatDate(prev),
    next: formatDate(next),
  };
};
