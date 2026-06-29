import { SHIFT_TYPES } from "@/hooks/useDatabase";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Modal,
  Text,
  View,
} from "react-native";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { calendarStyles as styles } from "./calendarStyles";
import {
  CalendarGrid,
  CalendarHeader,
  EditConfirmModal,
  EditModeHeader,
  Legend,
  MonthPickerModal,
} from "./components";
import { formatDate, getYearDateRange } from "./dateUtils";
import {
  isDateActiveInEditMode,
  validateConsecutiveDates,
} from "./editModeUtils";

interface DayItem {
  date: string | null;
  day?: number;
  isCurrentMonth: boolean;
  shiftType?: string;
}

interface CalendarScreenProps {
  shiftData: any;
}

const WORK_COLOR = "#4ECDC4";
const REST_COLOR = "#F0F0F0";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function CalendarScreen({ shiftData }: CalendarScreenProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [previewMonth, setPreviewMonth] = useState(new Date());
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const previewDirection = useRef<"current" | "prev" | "next">("current");

  useEffect(() => {
    previewDirection.current = "current";
    setPreviewMonth(currentMonth);
  }, [currentMonth]);

  const screenWidth = Dimensions.get("window").width;
  const daySize = screenWidth / 7;
  const SWIPE_THRESHOLD = screenWidth * 0.2; // 20% of screen width
  const PREVIEW_THRESHOLD = screenWidth * 0.1; // 10% for preview month switching

  const dragX = useRef(new Animated.Value(0)).current;
  const baseTranslateX = useRef(new Animated.Value(-screenWidth)).current;
  const translateX = Animated.add(dragX, baseTranslateX);
  const gestureActiveRef = useRef(false);
  const pendingMonthRef = useRef<Date | null>(null);
  const isAnimatingRef = useRef(false);

  function handleGestureEvent(event: any) {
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

    if (direction === previewDirection.current) {
      return;
    }

    previewDirection.current = direction;

    if (direction === "next") {
      setPreviewMonth(
        new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
      );
    } else if (direction === "prev") {
      setPreviewMonth(
        new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
      );
    } else {
      setPreviewMonth(currentMonth);
    }
  }

  function handlePanStateChange(event: any) {
    const { state, translationX: activeX } = event.nativeEvent;
    const movePrev = activeX > SWIPE_THRESHOLD;
    const moveNext = activeX < -SWIPE_THRESHOLD;
    const hadActiveDrag = gestureActiveRef.current;
    const releaseDirection = movePrev ? "prev" : moveNext ? "next" : "current";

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
          previewDirection.current = "current";
          setPreviewMonth(currentMonth);
          dragX.setValue(0);
        });
        return;
      }

      const destinationMonth = movePrev
        ? new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
        : moveNext
          ? new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
          : currentMonth;

      pendingMonthRef.current = destinationMonth;
      setPreviewMonth(destinationMonth);
      if (releaseDirection !== "current") {
        previewDirection.current = releaseDirection;
      }
      isAnimatingRef.current = true;

      Animated.timing(dragX, {
        toValue: movePrev ? screenWidth : moveNext ? -screenWidth : 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (!finished) {
          pendingMonthRef.current = null;
          isAnimatingRef.current = false;
          previewDirection.current = "current";
          setPreviewMonth(currentMonth);
          dragX.setValue(0);
          return;
        }

        if (movePrev || moveNext) {
          const nextMonth = pendingMonthRef.current;
          if (nextMonth) {
            setCurrentMonth(nextMonth);
          }
        }

        Animated.timing(dragX, {
          toValue: 0,
          duration: 120,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }).start(() => {
          previewDirection.current = "current";
          pendingMonthRef.current = null;
          isAnimatingRef.current = false;
          dragX.setValue(0);
        });
      });
    }
  }

  function getCalendarDaysForMonth(date: Date): DayItem[] {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: DayItem[] = [];

    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push({ date: null, isCurrentMonth: false });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const dateString = formatDate(date);
      days.push({
        date: dateString,
        day: i,
        isCurrentMonth: true,
        shiftType: shiftData.getShiftType(dateString),
      });
    }

    return days;
  }

  const handleEditModeDayPress = useCallback(
    (date: string) => {
      setErrorMessage("");

      if (selectedDates.includes(date)) {
        setSelectedDates(selectedDates.filter((d) => d !== date));
        return;
      }

      if (selectedDates.length < 3) {
        if (selectedDates.length === 0) {
          setSelectedDates([date]);
        } else {
          if (validateConsecutiveDates(date, selectedDates)) {
            setSelectedDates([...selectedDates, date].sort());
          } else {
            setErrorMessage("Choose 3 dates in a row");
          }
        }
      }
    },
    [selectedDates],
  );

  const handleDayPress = useCallback(
    async (date: string | null, currentShiftType?: string) => {
      if (!date) return;

      if (editMode) {
        handleEditModeDayPress(date);
        return;
      }

      if (currentShiftType === SHIFT_TYPES.WORK) {
        await shiftData.markAsRest(date);
      } else {
        await shiftData.markAsWork(date);
      }
    },
    [editMode, handleEditModeDayPress, shiftData],
  );

  const enterEditMode = useCallback(async () => {
    setShowEditModal(false);
    setIsLoading(true);

    try {
      const year = currentMonth.getFullYear();
      const { start: yearStart, end: yearEnd } = getYearDateRange(year);

      const resetDates: string[] = [];
      let currentDate = new Date(yearStart);

      while (currentDate <= yearEnd) {
        resetDates.push(formatDate(currentDate));
        currentDate.setDate(currentDate.getDate() + 1);
      }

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

  function calculateDayIndexFromStart(
    startDate: Date,
    targetDate: Date,
  ): number {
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

  async function applyPattern() {
    if (selectedDates.length !== 3) {
      setErrorMessage("Choose 3 dates in a row");
      return;
    }

    setIsLoading(true);

    try {
      const startDate = new Date(selectedDates[0]);
      const startYear = startDate.getFullYear();

      // Generate updates for 5 years forward
      const updates: Array<{ date: string; shift_type: string }> = [];

      for (let yearOffset = 0; yearOffset < 5; yearOffset++) {
        const year = startYear + yearOffset;
        const { start: yearStart, end: yearEnd } = getYearDateRange(year);

        let currentDate =
          yearOffset === 0 ? new Date(startDate) : new Date(yearStart);
        let dayIndex =
          yearOffset === 0
            ? 0
            : calculateDayIndexFromStart(startDate, new Date(yearStart));

        while (currentDate <= yearEnd) {
          const dateString = formatDate(currentDate);

          updates.push({
            date: dateString,
            shift_type: dayIndex < 3 ? SHIFT_TYPES.WORK : SHIFT_TYPES.REST,
          });

          dayIndex = (dayIndex + 1) % 6;
          currentDate.setDate(currentDate.getDate() + 1);
        }
      }

      await shiftData.bulkUpdateShifts(updates);

      setEditMode(false);
      setSelectedDates([]);
      setErrorMessage("");
    } finally {
      setIsLoading(false);
    }
  }

  const getDayColor = useCallback((shiftType?: string): string => {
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
  const isPreviewMonthToday =
    previewMonth.getFullYear() === today.getFullYear() &&
    previewMonth.getMonth() === today.getMonth();

  const days = useMemo(
    () => getCalendarDaysForMonth(currentMonth),
    [currentMonth, shiftData],
  );
  const previousMonth = useMemo(
    () => new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
    [currentMonth],
  );
  const nextMonth = useMemo(
    () => new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
    [currentMonth],
  );
  const previousDays = useMemo(
    () => getCalendarDaysForMonth(previousMonth),
    [previousMonth, shiftData],
  );
  const nextDays = useMemo(
    () => getCalendarDaysForMonth(nextMonth),
    [nextMonth, shiftData],
  );
  const monthName = useMemo(
    () =>
      previewMonth.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
      }),
    [previewMonth],
  );

  const actualCurrentYear = new Date().getFullYear();
  const years = Array.from({ length: 20 }, (_, i) => actualCurrentYear - 2 + i);

  return (
    <SafeAreaView style={styles.container}>
      <CalendarHeader
        monthName={monthName}
        isCurrentMonth={isPreviewMonthToday}
        onPrevPress={() =>
          setCurrentMonth(
            new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1),
          )
        }
        onNextPress={() =>
          setCurrentMonth(
            new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1),
          )
        }
        onMonthPress={() => setShowMonthPicker(true)}
      />

      {editMode && (
        <EditModeHeader
          selectedCount={selectedDates.length}
          errorMessage={errorMessage}
          onCancel={() => {
            setEditMode(false);
            setSelectedDates([]);
            setErrorMessage("");
          }}
          onApply={applyPattern}
          canApply={selectedDates.length === 3}
        />
      )}

      <Legend
        editMode={editMode}
        onEditPress={() => setShowEditModal(true)}
        workColor={WORK_COLOR}
        restColor={REST_COLOR}
      />

      <PanGestureHandler
        onGestureEvent={handleGestureEvent}
        onHandlerStateChange={handlePanStateChange}
        activeOffsetX={[-30, 30]}
        failOffsetY={[-30, 30]}
        shouldCancelWhenOutside={false}
      >
        <View style={{ flex: 1, overflow: "hidden" }}>
          <Animated.View
            style={[
              { flexDirection: "row", width: screenWidth * 3, flex: 1 },
              { transform: [{ translateX }] },
            ]}
          >
            {[previousDays, days, nextDays].map((monthDays, index) => (
              <View key={index} style={{ width: screenWidth, flex: 1 }}>
                <View style={styles.weekdayRow}>
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                    (day) => (
                      <Text
                        key={`${index}-${day}`}
                        style={[styles.weekdayText, { width: daySize }]}
                      >
                        {day}
                      </Text>
                    ),
                  )}
                </View>

                <CalendarGrid
                  days={monthDays}
                  daySize={daySize}
                  selectedDates={selectedDates}
                  editMode={editMode}
                  onDayPress={handleDayPress}
                  isDateActive={isDateActiveInEditMode}
                  getDayColor={getDayColor}
                  getDayTextColor={getDayTextColor}
                  todayDate={todayString}
                />
              </View>
            ))}
          </Animated.View>
        </View>
      </PanGestureHandler>

      <EditConfirmModal
        visible={showEditModal}
        onCancel={() => setShowEditModal(false)}
        onConfirm={enterEditMode}
      />

      <MonthPickerModal
        visible={showMonthPicker}
        currentMonth={currentMonth}
        months={MONTHS}
        years={years}
        onMonthSelect={(index: number) => {
          setCurrentMonth(new Date(currentMonth.getFullYear(), index, 1));
        }}
        onYearSelect={(year: number) => {
          setCurrentMonth(new Date(year, currentMonth.getMonth(), 1));
        }}
        onClose={() => setShowMonthPicker(false)}
      />

      <Modal
        visible={isLoading}
        transparent
        animationType="fade"
        onRequestClose={() => {}}
      >
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4ECDC4" />
            <Text style={styles.loadingText}>Applying changes...</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
