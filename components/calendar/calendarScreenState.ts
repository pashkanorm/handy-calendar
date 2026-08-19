import { SHIFT_TYPES } from "@/hooks/useDatabase";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Dimensions, Easing } from "react-native";
import { State } from "react-native-gesture-handler";
import { formatDate, getYearDateRange } from "./dateUtils";
import { validateConsecutiveDates } from "./editModeUtils";

export type SpecialEffectType = "star" | "heartTrailing";
export interface SpecialEffectConfig {
  name: string;
  type: SpecialEffectType;
  delay: number;
}

export interface CalendarEffectProps extends SpecialEffectConfig {
  animatedValue: Animated.Value;
}

export const WORK_COLOR = "#4ECDC4";
export const REST_COLOR = "#F0F0F0";
const SPECIAL_DATE_MONTH = 8;
const SPECIAL_DATE_DAY = 8;

const SPECIAL_EFFECTS: SpecialEffectConfig[] = [
  { name: "star1", type: "star", delay: 200 },
  { name: "heart1", type: "heartTrailing", delay: 400 },
  { name: "star2", type: "star", delay: 600 },
  { name: "heart2", type: "heartTrailing", delay: 800 },
  { name: "star3", type: "star", delay: 1000 },
  { name: "heart3", type: "heartTrailing", delay: 1200 },
  { name: "star4", type: "star", delay: 1400 },
  { name: "heart4", type: "heartTrailing", delay: 1600 },
  { name: "star5", type: "star", delay: 1800 },
  { name: "heart5", type: "heartTrailing", delay: 2000 },
  { name: "star6", type: "star", delay: 2200 },
  { name: "heart6", type: "heartTrailing", delay: 2400 },
  { name: "star7", type: "star", delay: 2600 },
  { name: "heart7", type: "heartTrailing", delay: 2800 },
  { name: "star8", type: "star", delay: 3000 },
  { name: "heart8", type: "heartTrailing", delay: 3200 },
];

const WINDOW_WIDTH = Dimensions.get("window").width;

function createAnimatedValueArray(count: number) {
  return Array.from({ length: count }, () => new Animated.Value(0));
}

function addMonths(date: Date, offset: number) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}

function isSpecialDateString(dateString: string | null) {
  if (!dateString) {
    return false;
  }

  const parts = dateString.split("-");
  if (parts.length !== 3) {
    return false;
  }

  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return month === SPECIAL_DATE_MONTH && day === SPECIAL_DATE_DAY;
}

function getCalendarDaysForMonth(date: Date, shiftData: any) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  const days: Array<{
    date: string | null;
    day?: number;
    isCurrentMonth: boolean;
    shiftType?: string;
    isSpecial?: boolean;
  }> = [];

  for (let i = 0; i < startingDayOfWeek; i += 1) {
    days.push({ date: null, isCurrentMonth: false });
  }

  for (let i = 1; i <= daysInMonth; i += 1) {
    const date = new Date(year, month, i);
    const dateString = formatDate(date);

    days.push({
      date: dateString,
      day: i,
      isCurrentMonth: true,
      shiftType: shiftData.getShiftType(dateString),
      isSpecial: isSpecialDateString(dateString),
    });
  }

  return days;
}

function createDateArray(startDate: Date, endDate: Date) {
  const dates: string[] = [];
  const currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    dates.push(formatDate(currentDate));
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return dates;
}

function calculateDayIndexFromStart(startDate: Date, targetDate: Date) {
  const startUtc = Date.UTC(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate(),
  );
  const targetUtc = Date.UTC(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate(),
  );
  const diffDays = Math.round((targetUtc - startUtc) / (1000 * 60 * 60 * 24));
  return ((diffDays % 6) + 6) % 6;
}

function createLoopAnimation(
  value: Animated.Value,
  duration = 2400,
  useNativeDriver = true,
) {
  return Animated.loop(
    Animated.timing(value, {
      toValue: 1,
      duration,
      easing: Easing.linear,
      useNativeDriver,
    }),
    { resetBeforeIteration: true },
  );
}

export function createYearList(currentYear: number) {
  return Array.from({ length: 20 }, (_, i) => currentYear - 2 + i);
}

export function formatMonthLabel(date: Date) {
  return date.toLocaleString("en-US", { month: "long", year: "numeric" });
}

export function useCalendarScreenState(shiftData: any) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSpecialModal, setShowSpecialModal] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [previewDirection, setPreviewDirection] = useState<
    "current" | "prev" | "next"
  >("current");
  const specialGlow = useRef(new Animated.Value(0)).current;
  const specialSquareColor = useRef(new Animated.Value(0)).current;
  const dragX = useRef(new Animated.Value(0)).current;
  const baseTranslateX = useRef(new Animated.Value(-WINDOW_WIDTH)).current;
  const gestureActiveRef = useRef(false);
  const pendingMonthRef = useRef<Date | null>(null);
  const isAnimatingRef = useRef(false);

  const specialEffectPhase = useRef(new Animated.Value(0)).current;
  const specialEffects = useMemo(() => SPECIAL_EFFECTS, []);

  const screenWidth = WINDOW_WIDTH;
  const daySize = screenWidth / 7;
  const SWIPE_THRESHOLD = screenWidth * 0.13;
  const PREVIEW_THRESHOLD = screenWidth * 0.06;
  const translateX = Animated.add(dragX, baseTranslateX);

  const previewMonth = useMemo(() => {
    if (previewDirection === "next") {
      return addMonths(currentMonth, 1);
    }

    if (previewDirection === "prev") {
      return addMonths(currentMonth, -1);
    }

    return currentMonth;
  }, [currentMonth, previewDirection]);

  useEffect(() => {
    const loopAnimations: Animated.CompositeAnimation[] = [];

    specialGlow.setValue(0);
    specialSquareColor.setValue(0);
    specialEffectPhase.setValue(0);

    loopAnimations.push(createLoopAnimation(specialGlow, 2400, false));
    loopAnimations.push(createLoopAnimation(specialSquareColor, 2400, false));
    loopAnimations.push(createLoopAnimation(specialEffectPhase, 3200, false));

    loopAnimations.forEach((animation) => animation.start());

    return () => {
      loopAnimations.forEach((animation) => animation.stop());
    };
  }, [specialEffectPhase, specialEffects, specialGlow, specialSquareColor]);

  const moveCurrentMonth = useCallback(
    (delta: number) => {
      setCurrentMonth((previousMonth) => addMonths(previousMonth, delta));
    },
    [setCurrentMonth],
  );

  const setMonthIndex = useCallback(
    (monthIndex: number) => {
      setCurrentMonth(
        (previousMonth) => new Date(previousMonth.getFullYear(), monthIndex, 1),
      );
    },
    [setCurrentMonth],
  );

  const setYear = useCallback(
    (year: number) => {
      setCurrentMonth(
        (previousMonth) => new Date(year, previousMonth.getMonth(), 1),
      );
    },
    [setCurrentMonth],
  );

  const cancelEditMode = useCallback(() => {
    setEditMode(false);
    setSelectedDates([]);
    setErrorMessage("");
  }, []);

  const openEditModal = useCallback(() => setShowEditModal(true), []);
  const openMonthPicker = useCallback(() => setShowMonthPicker(true), []);
  const closeEditModal = useCallback(() => setShowEditModal(false), []);
  const closeMonthPicker = useCallback(() => setShowMonthPicker(false), []);
  const closeSpecialModal = useCallback(() => setShowSpecialModal(false), []);

  const handleGestureEvent = useCallback(
    (event: any) => {
      if (isAnimatingRef.current) {
        return;
      }

      const activeX = event.nativeEvent.translationX;
      const isDragging = Math.abs(activeX) > 5;
      gestureActiveRef.current = isDragging;
      dragX.setValue(activeX);

      const direction =
        activeX < -PREVIEW_THRESHOLD
          ? "next"
          : activeX > PREVIEW_THRESHOLD
            ? "prev"
            : "current";

      if (direction === previewDirection) {
        return;
      }

      setPreviewDirection(direction);
    },
    [currentMonth, dragX],
  );

  const handlePanStateChange = useCallback(
    (event: any) => {
      const { state, translationX: activeX } = event.nativeEvent;
      const movePrev = activeX > SWIPE_THRESHOLD;
      const moveNext = activeX < -SWIPE_THRESHOLD;
      const hadActiveDrag = gestureActiveRef.current;
      const releaseDirection = movePrev
        ? "prev"
        : moveNext
          ? "next"
          : "current";

      if (
        state === State.END ||
        state === State.CANCELLED ||
        state === State.FAILED
      ) {
        if (isAnimatingRef.current) {
          return;
        }

        gestureActiveRef.current = false;

        if (!hadActiveDrag && Math.abs(activeX) <= 5) {
          Animated.timing(dragX, {
            toValue: 0,
            duration: 120,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }).start(() => {
            setPreviewDirection("current");
            dragX.setValue(0);
          });
          return;
        }

        const destinationMonth = movePrev
          ? addMonths(currentMonth, -1)
          : moveNext
            ? addMonths(currentMonth, 1)
            : currentMonth;

        pendingMonthRef.current = destinationMonth;
        if (releaseDirection !== "current") {
          setPreviewDirection(releaseDirection);
        }
        isAnimatingRef.current = true;

        Animated.timing(dragX, {
          toValue: movePrev ? screenWidth : moveNext ? -screenWidth : 0,
          duration: 120,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }).start(({ finished }) => {
          if (!finished) {
            pendingMonthRef.current = null;
            isAnimatingRef.current = false;
            setPreviewDirection("current");
            dragX.setValue(0);
            return;
          }

          const nextMonth =
            movePrev || moveNext ? pendingMonthRef.current : null;

          if (nextMonth) {
            setCurrentMonth(nextMonth);
            requestAnimationFrame(() => {
              dragX.setValue(0);
            });
          }

          setPreviewDirection("current");
          pendingMonthRef.current = null;
          isAnimatingRef.current = false;

          if (!movePrev && !moveNext) {
            dragX.setValue(0);
          }
        });
      }
    },
    [currentMonth, dragX, screenWidth],
  );

  const updateSelectedDates = useCallback((date: string) => {
    setErrorMessage("");
    setSelectedDates((previousDates) => {
      if (previousDates.includes(date)) {
        return previousDates.filter((d) => d !== date);
      }

      if (previousDates.length === 0) {
        return [date];
      }

      if (
        previousDates.length < 3 &&
        validateConsecutiveDates(date, previousDates)
      ) {
        return [...previousDates, date].sort();
      }

      setErrorMessage("Choose 3 dates in a row");
      return previousDates;
    });
  }, []);

  const handleDayPress = useCallback(
    async (date: string | null, currentShiftType?: string) => {
      if (!date) {
        return;
      }

      if (isSpecialDateString(date)) {
        setShowSpecialModal(true);
        return;
      }

      if (editMode) {
        updateSelectedDates(date);
        return;
      }

      if (currentShiftType === SHIFT_TYPES.WORK) {
        await shiftData.markAsRest(date);
      } else {
        await shiftData.markAsWork(date);
      }
    },
    [editMode, shiftData, updateSelectedDates],
  );

  const enterEditMode = useCallback(async () => {
    setShowEditModal(false);
    setIsLoading(true);

    try {
      const year = currentMonth.getFullYear();
      const { start: yearStart, end: yearEnd } = getYearDateRange(year);
      const resetDates = createDateArray(yearStart, yearEnd);

      await shiftData.bulkUpdateShifts(
        resetDates.map((date) => ({ date, shift_type: SHIFT_TYPES.REST })),
      );

      setEditMode(true);
      setSelectedDates([]);
      setErrorMessage("");
    } finally {
      setIsLoading(false);
    }
  }, [currentMonth, shiftData]);

  const applyPattern = useCallback(async () => {
    if (selectedDates.length !== 3) {
      setErrorMessage("Choose 3 dates in a row");
      return;
    }

    setIsLoading(true);

    try {
      const sortedDates = [...selectedDates].sort();
      const startDate = new Date(sortedDates[0]);
      const endYear = startDate.getFullYear() + 4;
      const endDate = new Date(endYear, 11, 31);
      const updates: Array<{ date: string; shift_type: string }> = [];

      let currentDate = new Date(startDate);
      let dayIndex = 0;

      while (currentDate <= endDate) {
        updates.push({
          date: formatDate(currentDate),
          shift_type: dayIndex < 3 ? SHIFT_TYPES.WORK : SHIFT_TYPES.REST,
        });
        dayIndex = (dayIndex + 1) % 6;
        currentDate.setDate(currentDate.getDate() + 1);
      }

      await shiftData.bulkUpdateShifts(updates);
      setEditMode(false);
      setSelectedDates([]);
      setErrorMessage("");
    } finally {
      setIsLoading(false);
    }
  }, [selectedDates, shiftData]);

  const getDayColor = useCallback((shiftType?: string) => {
    switch (shiftType) {
      case SHIFT_TYPES.WORK:
        return WORK_COLOR;
      case SHIFT_TYPES.REST:
        return REST_COLOR;
      default:
        return REST_COLOR;
    }
  }, []);

  const getDayTextColor = useCallback(
    (shiftType?: string) => (shiftType === SHIFT_TYPES.WORK ? "#fff" : "#333"),
    [],
  );

  const today = useMemo(() => new Date(), []);
  const todayString = useMemo(() => formatDate(today), [today]);

  const isPreviewMonthToday = useMemo(
    () =>
      previewMonth.getFullYear() === today.getFullYear() &&
      previewMonth.getMonth() === today.getMonth(),
    [previewMonth, today],
  );

  const days = useMemo(
    () => getCalendarDaysForMonth(currentMonth, shiftData),
    [currentMonth, shiftData],
  );
  const previousMonth = useMemo(
    () => addMonths(currentMonth, -1),
    [currentMonth],
  );
  const nextMonth = useMemo(() => addMonths(currentMonth, 1), [currentMonth]);
  const previousDays = useMemo(
    () => getCalendarDaysForMonth(previousMonth, shiftData),
    [previousMonth, shiftData],
  );
  const nextDays = useMemo(
    () => getCalendarDaysForMonth(nextMonth, shiftData),
    [nextMonth, shiftData],
  );

  return {
    currentMonth,
    previewMonth,
    showMonthPicker,
    editMode,
    showEditModal,
    showSpecialModal,
    selectedDates,
    errorMessage,
    isLoading,
    screenWidth,
    daySize,
    translateX,
    specialGlow,
    specialSquareColor,
    specialEffects,
    specialEffectPhase,
    days,
    previousDays,
    nextDays,
    todayString,
    isPreviewMonthToday,
    monthName: formatMonthLabel(previewMonth),
    years: createYearList(new Date().getFullYear()),
    handleGestureEvent,
    handlePanStateChange,
    handleDayPress,
    enterEditMode,
    applyPattern,
    getDayColor,
    getDayTextColor,
    moveCurrentMonth,
    setMonthIndex,
    setYear,
    cancelEditMode,
    openEditModal,
    closeEditModal,
    openMonthPicker,
    closeMonthPicker,
    closeSpecialModal,
  };
}
