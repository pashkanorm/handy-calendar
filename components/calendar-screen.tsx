import { SHIFT_TYPES } from "@/hooks/useDatabase";
import React, { useState } from "react";
import {
  Dimensions,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface DayItem {
  date: string | null;
  day?: number;
  isCurrentMonth: boolean;
  shiftType?: string;
}

interface CalendarScreenProps {
  shiftData: any;
}

const WORK_COLOR = "#4ECDC4"; // Teal for work
const REST_COLOR = "#F0F0F0"; // Light gray for rest

export function CalendarScreen({ shiftData }: CalendarScreenProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");

  // Get calendar days for current month
  function getCalendarDays(): DayItem[] {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: DayItem[] = [];

    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push({ date: null, isCurrentMonth: false });
    }

    // Add all days of the month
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

  function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function goToPreviousMonth() {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1),
    );
  }

  function goToNextMonth() {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1),
    );
  }

  function handleDayPress(date: string | null, currentShiftType?: string) {
    if (!date) return;

    if (editMode) {
      handleEditModeDayPress(date);
    } else {
      // Toggle between work and rest in normal mode
      if (currentShiftType === SHIFT_TYPES.WORK) {
        shiftData.markAsRest(date);
      } else {
        shiftData.markAsWork(date);
      }
    }
  }

  function handleEditModeDayPress(date: string) {
    setErrorMessage("");

    // Check if date is already selected
    if (selectedDates.includes(date)) {
      setSelectedDates(selectedDates.filter((d) => d !== date));
      return;
    }

    // If we have fewer than 3 dates selected
    if (selectedDates.length < 3) {
      // Check if new date is consecutive to the last selected date
      if (selectedDates.length === 0) {
        setSelectedDates([date]);
      } else {
        const lastDate = new Date(selectedDates[selectedDates.length - 1]);
        const newDate = new Date(date);
        const dayDiff = Math.abs(
          (newDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24),
        );

        if (dayDiff === 1) {
          setSelectedDates([...selectedDates, date]);
        } else {
          setErrorMessage("Choose 3 dates in a row");
        }
      }
    }
  }

  function enterEditMode() {
    // Reset all dates to REST before entering edit mode
    const year = currentMonth.getFullYear();
    const yearStart = new Date(year, 0, 1);
    const yearEnd = new Date(year, 11, 31);

    let currentDate = new Date(yearStart);
    while (currentDate <= yearEnd) {
      const dateString = formatDate(currentDate);
      shiftData.markAsRest(dateString);
      currentDate.setDate(currentDate.getDate() + 1);
    }

    setShowEditModal(false);
    setEditMode(true);
    setSelectedDates([]);
    setErrorMessage("");
  }

  function applyPattern() {
    if (selectedDates.length !== 3) {
      setErrorMessage("Choose 3 dates in a row");
      return;
    }

    // Get the start date
    const startDate = new Date(selectedDates[0]);

    // Fill entire year with pattern: starting from selectedDates[0], mark 3 work, 3 rest, repeat
    const year = startDate.getFullYear();
    const yearStart = new Date(year, 0, 1);
    const yearEnd = new Date(year, 11, 31);

    let currentDate = new Date(startDate);
    let dayIndex = 0; // 0-2: work, 3-5: rest

    while (currentDate <= yearEnd) {
      const dateString = formatDate(currentDate);

      if (dayIndex < 3) {
        shiftData.markAsWork(dateString);
      } else {
        shiftData.markAsRest(dateString);
      }

      dayIndex = (dayIndex + 1) % 6;
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Reset edit mode
    setEditMode(false);
    setSelectedDates([]);
    setErrorMessage("");
  }

  function isDateActiveInEditMode(date: string): boolean {
    if (selectedDates.length === 0) return true;

    const checkDate = new Date(date);
    const lastSelected = new Date(selectedDates[selectedDates.length - 1]);
    const dayDiff = Math.abs(
      (checkDate.getTime() - lastSelected.getTime()) / (1000 * 60 * 60 * 24),
    );

    return dayDiff <= 1;
  }

  function getDayColor(shiftType?: string): string {
    switch (shiftType) {
      case SHIFT_TYPES.WORK:
        return WORK_COLOR;
      case SHIFT_TYPES.REST:
        return REST_COLOR;
      default:
        return REST_COLOR; // Default to rest color
    }
  }

  function getDayTextColor(shiftType?: string): string {
    return shiftType === SHIFT_TYPES.WORK ? "#fff" : "#333";
  }

  const days = getCalendarDays();
  const monthName = currentMonth.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const months = [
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

  const currentYear = currentMonth.getFullYear();
  const years = Array.from({ length: 20 }, (_, i) => currentYear - 10 + i);

  const screenWidth = Dimensions.get("window").width;
  const daySize = screenWidth / 7;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.monthNavigation}>
        <TouchableOpacity onPress={goToPreviousMonth} style={styles.navButton}>
          <Text style={styles.navButtonText}>← Prev</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setShowMonthPicker(true)}>
          <Text style={styles.monthText}>{monthName}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={goToNextMonth} style={styles.navButton}>
          <Text style={styles.navButtonText}>Next →</Text>
        </TouchableOpacity>
      </View>

      {editMode && (
        <View style={styles.editModeHeader}>
          <Text style={styles.editModeTitle}>
            {selectedDates.length > 0
              ? `Selected: ${selectedDates.length}/3 dates`
              : "Select 3 consecutive dates"}
          </Text>
          {errorMessage ? (
            <Text style={styles.errorMessage}>{errorMessage}</Text>
          ) : null}
          <View style={styles.editModeButtons}>
            <TouchableOpacity
              style={styles.editModeButton}
              onPress={() => {
                setEditMode(false);
                setSelectedDates([]);
                setErrorMessage("");
              }}
            >
              <Text style={styles.editModeButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.editModeButton,
                selectedDates.length === 3 && styles.applyButtonActive,
              ]}
              onPress={applyPattern}
              disabled={selectedDates.length !== 3}
            >
              <Text
                style={[
                  styles.editModeButtonText,
                  selectedDates.length === 3 && styles.applyButtonTextActive,
                ]}
              >
                Apply
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.legend}>
        {!editMode && (
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setShowEditModal(true)}
          >
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>
        )}
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: WORK_COLOR }]} />
          <Text style={styles.legendText}>Work</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: REST_COLOR }]} />
          <Text style={styles.legendText}>Rest</Text>
        </View>
      </View>

      <Modal
        visible={showEditModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalContent}>
            <Text style={styles.confirmModalTitle}>Edit Shift Pattern</Text>
            <Text style={styles.confirmModalText}>
              This will reset all dates and allow you to select 3 consecutive
              days to create your pattern.
            </Text>
            <View style={styles.confirmModalButtons}>
              <TouchableOpacity
                style={styles.confirmModalButton}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.confirmModalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmModalButton, styles.confirmButtonPrimary]}
                onPress={enterEditMode}
              >
                <Text
                  style={[
                    styles.confirmModalButtonText,
                    styles.confirmButtonPrimaryText,
                  ]}
                >
                  Choose 3 days shift
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.weekdayRow}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <Text key={day} style={[styles.weekdayText, { width: daySize }]}>
            {day}
          </Text>
        ))}
      </View>

      <FlatList
        data={days}
        keyExtractor={(item, index) => index.toString()}
        numColumns={7}
        scrollEnabled={false}
        renderItem={({ item }) => {
          const isSelected = selectedDates.includes(item.date || "");
          const isActive =
            !editMode || !item.isCurrentMonth
              ? true
              : isDateActiveInEditMode(item.date || "");
          return (
            <TouchableOpacity
              style={[
                styles.dayCell,
                { width: daySize, height: daySize },
                item.isCurrentMonth && styles.currentMonthCell,
                editMode &&
                  item.isCurrentMonth &&
                  !isActive &&
                  styles.inactiveDayCell,
              ]}
              onPress={() => handleDayPress(item.date, item.shiftType)}
              disabled={!item.isCurrentMonth || (editMode && !isActive)}
            >
              <View
                style={[
                  styles.dayContent,
                  {
                    backgroundColor: isSelected
                      ? "#333"
                      : getDayColor(item.shiftType),
                  },
                ]}
              >
                {item.isCurrentMonth && (
                  <Text
                    style={[
                      styles.dayText,
                      {
                        color: isSelected
                          ? "#fff"
                          : getDayTextColor(item.shiftType),
                      },
                    ]}
                  >
                    {item.day}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <Modal
        visible={showMonthPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMonthPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Month & Year</Text>
              <TouchableOpacity onPress={() => setShowMonthPicker(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.pickerContainer}>
              <ScrollView style={styles.monthScroll} scrollEventThrottle={16}>
                {months.map((month, index) => (
                  <TouchableOpacity
                    key={month}
                    style={[
                      styles.pickerItem,
                      currentMonth.getMonth() === index &&
                        styles.selectedPickerItem,
                    ]}
                    onPress={() => {
                      setCurrentMonth(
                        new Date(currentMonth.getFullYear(), index, 1),
                      );
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        currentMonth.getMonth() === index &&
                          styles.selectedPickerItemText,
                      ]}
                    >
                      {month}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <ScrollView style={styles.yearScroll} scrollEventThrottle={16}>
                {years.map((year) => (
                  <TouchableOpacity
                    key={year}
                    style={[
                      styles.pickerItem,
                      currentMonth.getFullYear() === year &&
                        styles.selectedPickerItem,
                    ]}
                    onPress={() => {
                      setCurrentMonth(
                        new Date(year, currentMonth.getMonth(), 1),
                      );
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        currentMonth.getFullYear() === year &&
                          styles.selectedPickerItemText,
                      ]}
                    >
                      {year}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <TouchableOpacity
              style={styles.modalConfirmButton}
              onPress={() => setShowMonthPicker(false)}
            >
              <Text style={styles.modalConfirmButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  monthNavigation: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  navButton: {
    backgroundColor: "#333",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 4,
  },
  navButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  monthText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  editModeHeader: {
    backgroundColor: "#fff3cd",
    padding: 12,
    borderBottomWidth: 2,
    borderBottomColor: "#ffc107",
  },
  editModeTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  errorMessage: {
    fontSize: 12,
    color: "#d32f2f",
    marginBottom: 8,
    fontWeight: "500",
  },
  editModeButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  editModeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#ccc",
    borderRadius: 4,
  },
  editModeButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#333",
  },
  applyButtonActive: {
    backgroundColor: "#4ECDC4",
  },
  applyButtonTextActive: {
    color: "#fff",
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    backgroundColor: "#f9f9f9",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    gap: 16,
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#333",
    borderRadius: 4,
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 8,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: "#666",
  },
  weekdayRow: {
    flexDirection: "row",
    backgroundColor: "#fafafa",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  weekdayText: {
    textAlign: "center",
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: "bold",
    color: "#666",
  },
  dayCell: {
    justifyContent: "center",
    alignItems: "center",
  },
  currentMonthCell: {
    backgroundColor: "#fff",
  },
  inactiveDayCell: {
    opacity: 0.5,
  },
  dayContent: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 4,
    margin: 2,
  },
  dayText: {
    fontSize: 14,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  closeButton: {
    fontSize: 24,
    color: "#666",
    fontWeight: "bold",
  },
  pickerContainer: {
    flexDirection: "row",
    height: 250,
  },
  monthScroll: {
    flex: 1,
    borderRightWidth: 1,
    borderRightColor: "#eee",
  },
  yearScroll: {
    flex: 1,
  },
  pickerItem: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    justifyContent: "center",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  selectedPickerItem: {
    backgroundColor: "#f0f8ff",
  },
  pickerItemText: {
    fontSize: 16,
    color: "#666",
  },
  selectedPickerItemText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  modalConfirmButton: {
    backgroundColor: "#333",
    marginHorizontal: 20,
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  modalConfirmButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  confirmModalContent: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 20,
    alignItems: "center",
  },
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  confirmModalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  confirmModalText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 20,
  },
  confirmModalButtons: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  confirmModalButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 6,
    backgroundColor: "#ddd",
    alignItems: "center",
  },
  confirmModalButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  confirmButtonPrimary: {
    backgroundColor: "#4ECDC4",
  },
  confirmButtonPrimaryText: {
    color: "#fff",
  },
});
