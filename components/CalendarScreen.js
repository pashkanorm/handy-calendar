import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { SHIFT_TYPES } from '../hooks/useDatabase';

export function CalendarScreen({ shiftData }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Get calendar days for current month
  function getCalendarDays() {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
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

  function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function goToPreviousMonth() {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  }

  function goToNextMonth() {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  }

  function handleDayPress(date, currentShiftType) {
    if (!date) return;

    if (currentShiftType === SHIFT_TYPES.UNMARKED) {
      // Show options to mark work or rest
      Alert.alert('Mark Day', 'Select shift type:', [
        {
          text: 'Work',
          onPress: () => shiftData.markAsWork(date),
        },
        {
          text: 'Rest',
          onPress: () => shiftData.markAsRest(date),
        },
        {
          text: 'Cancel',
          onPress: () => {},
        },
      ]);
    } else {
      // Toggle between work and rest, or unmark
      Alert.alert('Change Shift', 'Select action:', [
        {
          text: 'Work',
          onPress: () => shiftData.markAsWork(date),
        },
        {
          text: 'Rest',
          onPress: () => shiftData.markAsRest(date),
        },
        {
          text: 'Unmark',
          onPress: () => shiftData.unmarkDay(date),
        },
        {
          text: 'Cancel',
          onPress: () => {},
        },
      ]);
    }
  }

  function getDayColor(shiftType) {
    switch (shiftType) {
      case SHIFT_TYPES.WORK:
        return '#FF6B6B'; // Red for work
      case SHIFT_TYPES.REST:
        return '#4ECDC4'; // Teal for rest
      default:
        return '#F0F0F0'; // Light gray for unmarked
    }
  }

  function getDayTextColor(shiftType) {
    return shiftType === SHIFT_TYPES.UNMARKED ? '#333' : '#fff';
  }

  const days = getCalendarDays();
  const monthName = currentMonth.toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Shift Calendar</Text>
      </View>

      <View style={styles.monthNavigation}>
        <TouchableOpacity onPress={goToPreviousMonth} style={styles.navButton}>
          <Text style={styles.navButtonText}>← Prev</Text>
        </TouchableOpacity>
        <Text style={styles.monthText}>{monthName}</Text>
        <TouchableOpacity onPress={goToNextMonth} style={styles.navButton}>
          <Text style={styles.navButtonText}>Next →</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#FF6B6B' }]} />
          <Text style={styles.legendText}>Work</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#4ECDC4' }]} />
          <Text style={styles.legendText}>Rest</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#F0F0F0' }]} />
          <Text style={styles.legendText}>Unmarked</Text>
        </View>
      </View>

      <View style={styles.weekdayRow}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <Text key={day} style={styles.weekdayText}>
            {day}
          </Text>
        ))}
      </View>

      <FlatList
        data={days}
        keyExtractor={(item, index) => index.toString()}
        numColumns={7}
        scrollEnabled={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.dayCell,
              item.isCurrentMonth && styles.currentMonthCell,
            ]}
            onPress={() =>
              handleDayPress(item.date, item.shiftType)
            }
            disabled={!item.isCurrentMonth}
          >
            <View
              style={[
                styles.dayContent,
                {
                  backgroundColor: getDayColor(item.shiftType),
                },
              ]}
            >
              {item.isCurrentMonth && (
                <Text
                  style={[
                    styles.dayText,
                    { color: getDayTextColor(item.shiftType) },
                  ]}
                >
                  {item.day}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 20,
    backgroundColor: '#333',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  monthNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  navButton: {
    backgroundColor: '#333',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 4,
  },
  navButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  monthText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#f9f9f9',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
  weekdayRow: {
    flexDirection: 'row',
    backgroundColor: '#fafafa',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: 'bold',
    color: '#666',
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    padding: 4,
  },
  currentMonthCell: {
    backgroundColor: '#fff',
  },
  dayContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
    margin: 2,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
