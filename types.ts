
export interface MoodLog {
  logId: string;
  score: number; // 1.0 - 10.0
  colorHex: string;
  memo: string;
  recordedAt: string; // ISO string
  eventTag?: string; // e.g., "Work", "Exercise", "Meal"
  planId?: string; // Link to a specific plan
}

export interface Plan {
  planId: string;
  title: string;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  date?: string; // "YYYY-MM-DD" for one-time
  isRecurring: boolean;
  recurringDays?: number[]; // [0, 6] for Sun, Sat
}

export interface DailySummary {
  summaryId: string;
  targetDate: string; // YYYY-MM-DD
  averageScore: number;
  dominantColor: string;
}

export enum ExpressionType {
  RESIGNED = 'resigned',
  IRRITATED = 'irritated',
  CALM = 'calm',
  JOYFUL = 'joyful',
  EXCITED = 'excited'
}

export interface UserSettings {
  nickname: string;
  isNotificationEnabled: boolean;
  theme: 'light' | 'dark';
}
