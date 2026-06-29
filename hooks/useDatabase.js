import { useEffect, useState } from 'react';
import * as SQLite from 'expo-sqlite';

// Database constants
const DB_NAME = 'shift_calendar.db';
const SHIFTS_TABLE = 'shifts';

// Shift types
export const SHIFT_TYPES = {
  WORK: 'work',
  REST: 'rest',
  UNMARKED: 'unmarked',
};

// Initialize database
async function initializeDatabase(db) {
  try {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS ${SHIFTS_TABLE} (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT UNIQUE NOT NULL,
        shift_type TEXT NOT NULL,
        note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
}

// Custom hook for database operations
export function useDatabase() {
  const [db, setDb] = useState(null);
  const [shifts, setShifts] = useState({});
  const [loading, setLoading] = useState(true);

  // Initialize database on app start
  useEffect(() => {
    async function setupDatabase() {
      try {
        const database = await SQLite.openDatabaseAsync(DB_NAME);
        await initializeDatabase(database);
        setDb(database);
        await loadAllShifts(database);
        setLoading(false);
      } catch (error) {
        console.error('Failed to setup database:', error);
        setLoading(false);
      }
    }

    setupDatabase();
  }, []);

  // Load all shifts from database
  async function loadAllShifts(database) {
    try {
      const result = await database.getAllAsync(
        `SELECT date, shift_type FROM ${SHIFTS_TABLE} ORDER BY date DESC`
      );
      
      const shiftsMap = {};
      result.forEach((row) => {
        shiftsMap[row.date] = row.shift_type;
      });
      
      setShifts(shiftsMap);
    } catch (error) {
      console.error('Error loading shifts:', error);
    }
  }

  // Mark a day as work
  async function markAsWork(date) {
    if (!db) return;
    try {
      await db.runAsync(
        `INSERT OR REPLACE INTO ${SHIFTS_TABLE} (date, shift_type) VALUES (?, ?)`,
        [date, SHIFT_TYPES.WORK]
      );
      setShifts((prev) => ({ ...prev, [date]: SHIFT_TYPES.WORK }));
    } catch (error) {
      console.error('Error marking as work:', error);
    }
  }

  // Mark a day as rest
  async function markAsRest(date) {
    if (!db) return;
    try {
      await db.runAsync(
        `INSERT OR REPLACE INTO ${SHIFTS_TABLE} (date, shift_type) VALUES (?, ?)`,
        [date, SHIFT_TYPES.REST]
      );
      setShifts((prev) => ({ ...prev, [date]: SHIFT_TYPES.REST }));
    } catch (error) {
      console.error('Error marking as rest:', error);
    }
  }

  // Unmark a day (remove marking)
  async function unmarkDay(date) {
    if (!db) return;
    try {
      await db.runAsync(
        `DELETE FROM ${SHIFTS_TABLE} WHERE date = ?`,
        [date]
      );
      setShifts((prev) => {
        const newShifts = { ...prev };
        delete newShifts[date];
        return newShifts;
      });
    } catch (error) {
      console.error('Error unmarking day:', error);
    }
  }

  // Get shift type for a specific date
  function getShiftType(date) {
    return shifts[date] || SHIFT_TYPES.UNMARKED;
  }

  // Get all shifts
  function getAllShifts() {
    return shifts;
  }

  return {
    db,
    loading,
    shifts,
    markAsWork,
    markAsRest,
    unmarkDay,
    getShiftType,
    getAllShifts,
  };
}
