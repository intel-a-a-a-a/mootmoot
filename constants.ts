
export const MOOD_COLORS = [
  { score: 1.0, color: '#6A1B9A', label: '체념' },    // Deep Purple
  { score: 3.5, color: '#D32F2F', label: '예민' },    // Vivid Red
  { score: 5.5, color: '#81C784', label: '평온' },    // Soft Green
  { score: 7.5, color: '#4FC3F7', label: '즐거움' },  // Sky Blue
  { score: 10.0, color: '#D97706', label: '최고' }    // Warm Amber (Better contrast than bright yellow)
];

export const STORAGE_KEYS = {
  LOGS: 'moodmood_logs',
  SETTINGS: 'moodmood_settings'
};

export const MIN_SCORE = 1.0;
export const MAX_SCORE = 10.0;
