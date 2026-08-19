import React from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { PanGestureHandler } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  REST_COLOR,
  useCalendarScreenState,
  WORK_COLOR,
} from "./calendarScreenState";
import { calendarStyles as styles } from "./calendarStyles";
import {
  CalendarGrid,
  CalendarHeader,
  EditConfirmModal,
  EditModeHeader,
  Legend,
  MonthPickerModal,
} from "./components";
import { isDateActiveInEditMode } from "./editModeUtils";

interface CalendarScreenProps {
  shiftData: any;
}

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

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarScreen({ shiftData }: CalendarScreenProps) {
  const {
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
    monthName,
    years,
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
  } = useCalendarScreenState(shiftData);

  return (
    <SafeAreaView style={styles.container}>
      <CalendarHeader
        monthName={monthName}
        isCurrentMonth={isPreviewMonthToday}
        onPrevPress={() => moveCurrentMonth(-1)}
        onNextPress={() => moveCurrentMonth(1)}
        onMonthPress={openMonthPicker}
      />

      {editMode && (
        <EditModeHeader
          selectedCount={selectedDates.length}
          errorMessage={errorMessage}
          onCancel={cancelEditMode}
          onApply={applyPattern}
          canApply={selectedDates.length === 3}
        />
      )}

      <Legend
        editMode={editMode}
        onEditPress={openEditModal}
        workColor={WORK_COLOR}
        restColor={REST_COLOR}
      />

      <PanGestureHandler
        onGestureEvent={handleGestureEvent}
        onHandlerStateChange={handlePanStateChange}
        activeOffsetX={[-10, 10]}
        failOffsetY={[-20, 20]}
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
                  {WEEKDAYS.map((day) => (
                    <Text
                      key={`${index}-${day}`}
                      style={[styles.weekdayText, { width: daySize }]}
                    >
                      {day}
                    </Text>
                  ))}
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
                  specialEffects={specialEffects}
                />
              </View>
            ))}
          </Animated.View>
        </View>
      </PanGestureHandler>

      <EditConfirmModal
        visible={showEditModal}
        onCancel={closeEditModal}
        onConfirm={enterEditMode}
      />

      <MonthPickerModal
        visible={showMonthPicker}
        currentMonth={currentMonth}
        months={MONTHS}
        years={years}
        onMonthSelect={setMonthIndex}
        onYearSelect={setYear}
        onClose={closeMonthPicker}
      />

      <Modal
        visible={showSpecialModal}
        transparent
        animationType="fade"
        onRequestClose={closeSpecialModal}
      >
        <View style={styles.confirmModalOverlay}>
          <View
            style={[styles.confirmModalContent, styles.specialModalContent]}
          >
            <Text style={styles.specialModalTitle}>
              SPECIAL DATE CUZ OF VERY SPECIAL GUHRL :3
            </Text>
            <TouchableOpacity
              style={styles.specialButton}
              onPress={closeSpecialModal}
            >
              <Text style={styles.specialButtonText}>
                OOOOOKAY, bruh, WE GET IT!!! She is truly a special one.
                Now...LET ME OUT! How do I CLOSE this SHIT?!
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
