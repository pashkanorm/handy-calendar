import React, { memo } from "react";
import {
  FlatList,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { calendarStyles as styles } from "./calendarStyles";

interface CalendarHeaderProps {
  monthName: string;
  isCurrentMonth?: boolean;
  onPrevPress: () => void;
  onNextPress: () => void;
  onMonthPress: () => void;
}

export function CalendarHeader({
  monthName,
  isCurrentMonth,
  onPrevPress,
  onNextPress,
  onMonthPress,
}: CalendarHeaderProps) {
  return (
    <View style={styles.monthNavigation}>
      <TouchableOpacity onPress={onPrevPress} style={styles.navButton}>
        <Text style={styles.navButtonText}>← Prev</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onMonthPress}>
        <Text
          style={[styles.monthText, isCurrentMonth && styles.monthTextActive]}
        >
          {monthName}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onNextPress} style={styles.navButton}>
        <Text style={styles.navButtonText}>Next →</Text>
      </TouchableOpacity>
    </View>
  );
}

interface EditModeHeaderProps {
  selectedCount: number;
  errorMessage: string;
  onCancel: () => void;
  onApply: () => void;
  canApply: boolean;
}

export function EditModeHeader({
  selectedCount,
  errorMessage,
  onCancel,
  onApply,
  canApply,
}: EditModeHeaderProps) {
  return (
    <View style={styles.editModeHeader}>
      <Text style={styles.editModeTitle}>
        {selectedCount > 0
          ? `Selected: ${selectedCount}/3 dates`
          : "Select 3 consecutive dates"}
      </Text>
      {errorMessage ? (
        <Text style={styles.errorMessage}>{errorMessage}</Text>
      ) : null}
      <View style={styles.editModeButtons}>
        <TouchableOpacity style={styles.editModeButton} onPress={onCancel}>
          <Text style={styles.editModeButtonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.editModeButton,
            canApply ? styles.applyButtonActive : styles.editModeButtonDisabled,
          ]}
          onPress={onApply}
          disabled={!canApply}
        >
          <Text
            style={[
              styles.editModeButtonText,
              canApply && styles.applyButtonTextActive,
            ]}
          >
            Apply
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

interface LegendProps {
  editMode: boolean;
  onEditPress: () => void;
  workColor: string;
  restColor: string;
}

export function Legend({
  editMode,
  onEditPress,
  workColor,
  restColor,
}: LegendProps) {
  return (
    <View style={styles.legend}>
      {!editMode && (
        <TouchableOpacity style={styles.editButton} onPress={onEditPress}>
          <Text style={styles.editButtonText}>Edit</Text>
        </TouchableOpacity>
      )}
      <View style={styles.legendItem}>
        <View style={[styles.legendColor, { backgroundColor: workColor }]} />
        <Text style={styles.legendText}>Work</Text>
      </View>
      <View style={styles.legendItem}>
        <View style={[styles.legendColor, { backgroundColor: restColor }]} />
        <Text style={styles.legendText}>Rest</Text>
      </View>
    </View>
  );
}

interface DayItem {
  date: string | null;
  day?: number;
  isCurrentMonth: boolean;
  shiftType?: string;
}

interface CalendarGridProps {
  days: DayItem[];
  daySize: number;
  selectedDates: string[];
  editMode: boolean;
  onDayPress: (date: string | null, shiftType?: string) => void;
  isDateActive: (date: string, selectedDates: string[]) => boolean;
  getDayColor: (shiftType?: string) => string;
  getDayTextColor: (shiftType?: string) => string;
  todayDate?: string;
}

export const CalendarGrid = memo(function CalendarGrid({
  days,
  daySize,
  selectedDates,
  editMode,
  onDayPress,
  isDateActive,
  getDayColor,
  getDayTextColor,
  todayDate,
}: CalendarGridProps) {
  return (
    <FlatList
      data={days}
      keyExtractor={(item, index) => item.date ?? `empty-${index}`}
      numColumns={7}
      scrollEnabled={false}
      renderItem={({ item }) => {
        const isSelected = selectedDates.includes(item.date || "");
        const isActive =
          !editMode || !item.isCurrentMonth
            ? true
            : isDateActive(item.date || "", selectedDates);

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
            onPress={() => onDayPress(item.date, item.shiftType)}
            disabled={!item.isCurrentMonth || (editMode && !isActive)}
          >
            <View
              style={[
                styles.dayContent,
                {
                  backgroundColor: isSelected
                    ? "#333"
                    : getDayColor(item.shiftType),
                  borderWidth:
                    item.isCurrentMonth && item.date === todayDate ? 2 : 0,
                  borderColor:
                    item.isCurrentMonth && item.date === todayDate
                      ? "#1d23d7"
                      : "transparent",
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
  );
});

interface EditConfirmModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function EditConfirmModal({
  visible,
  onCancel,
  onConfirm,
}: EditConfirmModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.confirmModalOverlay}>
        <View style={styles.confirmModalContent}>
          <Text style={styles.confirmModalTitle}>Edit Shift Pattern</Text>
          <Text style={styles.confirmModalText}>
            This will reset all dates and allow you to select 3 consecutive days
            to create your pattern.
          </Text>
          <View style={styles.confirmModalButtons}>
            <TouchableOpacity
              style={styles.confirmModalButton}
              onPress={onCancel}
            >
              <Text style={styles.confirmModalButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmModalButton, styles.confirmButtonPrimary]}
              onPress={onConfirm}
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
  );
}

interface MonthPickerModalProps {
  visible: boolean;
  currentMonth: Date;
  months: string[];
  years: number[];
  onMonthSelect: (index: number) => void;
  onYearSelect: (year: number) => void;
  onClose: () => void;
}

export function MonthPickerModal({
  visible,
  currentMonth,
  months,
  years,
  onMonthSelect,
  onYearSelect,
  onClose,
}: MonthPickerModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Month & Year</Text>
            <TouchableOpacity onPress={onClose}>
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
                  onPress={() => onMonthSelect(index)}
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
                  onPress={() => onYearSelect(year)}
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

          <TouchableOpacity style={styles.modalConfirmButton} onPress={onClose}>
            <Text style={styles.modalConfirmButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
