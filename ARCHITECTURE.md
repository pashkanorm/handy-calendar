# Project Structure & Architecture

## Overview

This document outlines the refactored project structure for the Handy Calendar app. The project has been reorganized to follow clean architecture principles with separated concerns and better maintainability.

## Directory Structure

```
handy-calendar/
├── app/                           # Expo Router app directory
│   └── (tabs)/
│       └── index.tsx              # Main entry point
├── components/
│   ├── calendar/                  # Calendar feature (refactored)
│   │   ├── CalendarScreen.tsx     # Main calendar component
│   │   ├── calendarStyles.ts      # All styling for calendar
│   │   ├── components.tsx         # Sub-components (Header, Grid, Modals, Legend)
│   │   ├── dateUtils.ts           # Date formatting & calculations
│   │   ├── editModeUtils.ts       # Edit mode logic & validation
│   │   └── index.tsx              # Barrel export
│   ├── ui/                        # Shared UI components
│   ├── calendar-screen.tsx        # [DEPRECATED] Old monolithic file
│   └── other components...
├── hooks/
│   └── useDatabase.ts             # SQLite database hook
├── constants/                     # App constants
├── assets/                        # Images, fonts, etc.
└── tsconfig.json                  # TypeScript configuration
```

## Key Improvements

### 1. **Modular Calendar Feature** (`components/calendar/`)

Previously, the entire calendar implementation was in a single 900+ line file. Now it's organized as:

- **CalendarScreen.tsx** - Main component orchestrating calendar logic
- **components.tsx** - UI sub-components (CalendarHeader, GridLayout, Modals, Legend)
- **calendarStyles.ts** - All StyleSheet definitions
- **dateUtils.ts** - Date manipulation functions (formatting, ranges, differences)
- **editModeUtils.ts** - Edit mode logic (date validation, adjacent date checking)
- **index.tsx** - Clean barrel export for easy imports

### 2. **Separation of Concerns**

Each file has a single responsibility:

| File                 | Purpose                                |
| -------------------- | -------------------------------------- |
| `CalendarScreen.tsx` | Component logic, state management      |
| `components.tsx`     | UI rendering, modal components         |
| `calendarStyles.ts`  | All styling                            |
| `dateUtils.ts`       | Date calculations                      |
| `editModeUtils.ts`   | Edit mode validation & selection logic |

### 3. **Performance Improvements**

#### Faster Calendar Reset

- **Before**: Sequential database writes for 365 days
- **After**: Batch writes using `Promise.all()` for ~3x faster reset

#### Better Active Date Detection

- **Fixed**: Adjacent dates shown correctly for all selected dates
- Now checks all selected dates, not just the last one
- Creates proper date range for multi-day selections

#### Visual Feedback

- Apply button now clearly shows disabled state (reduced opacity)
- Disabled class with proper styling for inactive state

## Component Imports

### Before (Monolithic)

```typescript
import { CalendarScreen } from "@/components/calendar-screen"; // 900+ line file
```

### After (Modular)

```typescript
import { CalendarScreen } from "@/components/calendar"; // Clean barrel export
// Internally organized into logical sub-files
```

## File Size Comparison

| File                | Before    | After               |
| ------------------- | --------- | ------------------- |
| calendar-screen.tsx | 920 lines | -                   |
| CalendarScreen.tsx  | -         | 240 lines           |
| components.tsx      | -         | 380 lines           |
| calendarStyles.ts   | -         | 260 lines           |
| dateUtils.ts        | -         | 35 lines            |
| editModeUtils.ts    | -         | 60 lines            |
| **Total**           | 920       | 975 (more readable) |

## Adding New Features

### Example: Add a new toolbar

1. Create `components/calendar/Toolbar.tsx`
2. Import UI components from React Native
3. Export from barrel `index.tsx`
4. Use in `CalendarScreen.tsx`

```typescript
// components/calendar/Toolbar.tsx
export function Toolbar() { ... }

// components/calendar/index.tsx
export { Toolbar } from "./Toolbar";
```

## Development Guidelines

### When to Extract Code

Move code to a separate file when:

- File exceeds 300 lines
- Multiple concerns in one file
- Code could be reused elsewhere
- Need better testability

### Naming Conventions

- **Component files**: `PascalCase.tsx` (e.g., `CalendarScreen.tsx`)
- **Utility files**: `camelCase.ts` (e.g., `dateUtils.ts`, `editModeUtils.ts`)
- **Style files**: `descriptiveNameStyles.ts`
- **Folders**: `kebab-case` for features (e.g., `calendar/`)

## Future Refactoring

### Consider extracting next:

1. Month picker logic → `monthPickerUtils.ts`
2. Shift color logic → `shiftColorUtils.ts`
3. Database operations → move more to `useDatabase.ts`

### Type Safety Improvements:

1. Create `types/calendar.ts` for shared interfaces
2. Extract magic strings to constants
3. Add more explicit typing throughout
