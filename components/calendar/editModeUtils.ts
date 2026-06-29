import { getAdjacentDates, getDayDifference } from "./dateUtils";

export const isDateActiveInEditMode = (
  date: string,
  selectedDates: string[],
): boolean => {
  if (selectedDates.length === 0) return true;

  // Check if date is already selected
  if (selectedDates.includes(date)) return true;

  // Get the range of selected dates (min and max)
  const dates = selectedDates.map((d) => new Date(d));
  const minDate = new Date(Math.min(...dates.map((d) => d.getTime())));
  const maxDate = new Date(Math.max(...dates.map((d) => d.getTime())));

  // Check if adjacent to any selected date
  for (const selectedDate of selectedDates) {
    const dayDiff = getDayDifference(date, selectedDate);
    if (dayDiff === 1) return true;
  }

  return false;
};

export const validateConsecutiveDates = (
  newDate: string,
  selectedDates: string[],
): boolean => {
  if (selectedDates.length === 0) return true;

  // Get the sorted selected dates
  const sorted = [...selectedDates, newDate].sort();

  // Check if all dates are consecutive
  for (let i = 0; i < sorted.length - 1; i++) {
    const diff = getDayDifference(sorted[i], sorted[i + 1]);
    if (diff !== 1) return false;
  }

  return true;
};

export const getSelectableDates = (selectedDates: string[]): Set<string> => {
  const selectable = new Set<string>();

  if (selectedDates.length === 0) {
    return selectable;
  }

  // Add all selected dates
  selectedDates.forEach((d) => selectable.add(d));

  // Add adjacent dates to each selected date
  selectedDates.forEach((date) => {
    const adjacent = getAdjacentDates(date);
    selectable.add(adjacent.prev);
    selectable.add(adjacent.next);
  });

  return selectable;
};
