import * as SQLite from "expo-sqlite";
import { useEffect, useState } from "react";

// Database constants
const DB_NAME = "shift_calendar.db";
const SHIFTS_TABLE = "shifts";

// Shift types
export const SHIFT_TYPES = {
  WORK: "work",
  REST: "rest",
};

interface ShiftRecord {
  date: string;
  shift_type: string;
}

interface ShiftMap {
  [date: string]: string;
}

// Initialize database
async function initializeDatabase(db: SQLite.SQLiteDatabase) {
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
    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Error initializing database:", error);
  }
}

// Custom hook for database operations
export function useDatabase() {
  const [db, setDb] = useState<SQLite.SQLiteDatabase | null>(null);
  const [shifts, setShifts] = useState<ShiftMap>({});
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
        console.error("Failed to setup database:", error);
        setLoading(false);
      }
    }

    setupDatabase();
  }, []);

  // Load all shifts from database
  async function loadAllShifts(database: SQLite.SQLiteDatabase) {
    try {
      const result = (await database.getAllAsync(
        `SELECT date, shift_type FROM ${SHIFTS_TABLE} ORDER BY date DESC`,
      )) as ShiftRecord[];

      const shiftsMap: ShiftMap = {};
      result.forEach((row) => {
        shiftsMap[row.date] = row.shift_type;
      });

      setShifts(shiftsMap);
    } catch (error) {
      console.error("Error loading shifts:", error);
    }
  }

  function updateShiftState(date: string, shiftType: string) {
    setShifts((prev) => ({ ...prev, [date]: shiftType }));
  }

  async function bulkUpdateShifts(
    updates: Array<{ date: string; shift_type: string }>,
  ) {
    if (!db || updates.length === 0) return;

    const updatesByDate = updates.reduce<Record<string, string>>(
      (acc, update) => {
        acc[update.date] = update.shift_type;
        return acc;
      },
      {},
    );

    setShifts((prev) => ({ ...prev, ...updatesByDate }));

    const chunkSize = 100;
    for (let i = 0; i < updates.length; i += chunkSize) {
      const chunk = updates.slice(i, i + chunkSize);
      const statements = chunk
        .map(
          (update) =>
            `INSERT OR REPLACE INTO ${SHIFTS_TABLE} (date, shift_type) VALUES ('${update.date}', '${update.shift_type}')`,
        )
        .join(";\n");

      try {
        await db.execAsync(`BEGIN TRANSACTION;\n${statements};\nCOMMIT;`);
      } catch (error) {
        console.error("Error bulk updating shifts:", error);
      }
    }
  }

  // Mark a day as work
  async function markAsWork(date: string) {
    updateShiftState(date, SHIFT_TYPES.WORK);
    if (!db) return;
    try {
      await db.runAsync(
        `INSERT OR REPLACE INTO ${SHIFTS_TABLE} (date, shift_type) VALUES (?, ?)`,
        [date, SHIFT_TYPES.WORK],
      );
    } catch (error) {
      console.error("Error marking as work:", error);
    }
  }

  // Mark a day as rest
  async function markAsRest(date: string) {
    updateShiftState(date, SHIFT_TYPES.REST);
    if (!db) return;
    try {
      await db.runAsync(
        `INSERT OR REPLACE INTO ${SHIFTS_TABLE} (date, shift_type) VALUES (?, ?)`,
        [date, SHIFT_TYPES.REST],
      );
    } catch (error) {
      console.error("Error marking as rest:", error);
    }
  }

  // Unmark a day (remove marking)
  async function unmarkDay(date: string) {
    if (!db) return;
    try {
      await db.runAsync(`DELETE FROM ${SHIFTS_TABLE} WHERE date = ?`, [date]);
      setShifts((prev) => {
        const newShifts = { ...prev };
        delete newShifts[date];
        return newShifts;
      });
    } catch (error) {
      console.error("Error unmarking day:", error);
    }
  }

  // Get shift type for a specific date
  function getShiftType(date: string): string {
    return shifts[date] || SHIFT_TYPES.REST;
  }

  // Get all shifts
  function getAllShifts(): ShiftMap {
    return shifts;
  }

  return {
    db,
    loading,
    shifts,
    markAsWork,
    markAsRest,
    bulkUpdateShifts,
    unmarkDay,
    getShiftType,
    getAllShifts,
  };
}
