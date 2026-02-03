
import { MOOD_COLORS } from '../constants';
import { ExpressionType, MoodLog, Plan } from '../types';

export const interpolateColor = (color1: string, color2: string, factor: number): string => {
  const r1 = parseInt(color1.substring(1, 3), 16);
  const g1 = parseInt(color1.substring(3, 5), 16);
  const b1 = parseInt(color1.substring(5, 7), 16);

  const r2 = parseInt(color2.substring(1, 3), 16);
  const g2 = parseInt(color2.substring(3, 5), 16);
  const b2 = parseInt(color2.substring(5, 7), 16);

  const r = Math.round(r1 + factor * (r2 - r1));
  const g = Math.round(g1 + factor * (g2 - g1));
  const b = Math.round(b1 + factor * (b2 - b1));

  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

export const getMoodColor = (score: number): string => {
  if (score <= MOOD_COLORS[0].score) return MOOD_COLORS[0].color;
  if (score >= MOOD_COLORS[MOOD_COLORS.length - 1].score) return MOOD_COLORS[MOOD_COLORS.length - 1].color;

  for (let i = 0; i < MOOD_COLORS.length - 1; i++) {
    const start = MOOD_COLORS[i];
    const end = MOOD_COLORS[i + 1];

    if (score >= start.score && score <= end.score) {
      const range = end.score - start.score;
      const factor = (score - start.score) / range;
      return interpolateColor(start.color, end.color, factor);
    }
  }

  return MOOD_COLORS[2].color;
};

export const getExpression = (score: number): ExpressionType => {
  if (score < 2.5) return ExpressionType.RESIGNED;
  if (score < 4.5) return ExpressionType.IRRITATED;
  if (score < 6.5) return ExpressionType.CALM;
  if (score < 8.5) return ExpressionType.JOYFUL;
  return ExpressionType.EXCITED;
};

export const formatTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
};

export const getDailyAverages = (logs: MoodLog[]) => {
  const groups: Record<string, number[]> = {};
  logs.forEach(log => {
    const date = log.recordedAt.split('T')[0];
    if (!groups[date]) groups[date] = [];
    groups[date].push(log.score);
  });

  const averages: Record<string, number> = {};
  Object.keys(groups).forEach(date => {
    const scores = groups[date];
    averages[date] = scores.reduce((a, b) => a + b, 0) / scores.length;
  });

  return averages;
};

export const getAIRecommendations = (logs: MoodLog[]) => {
  if (logs.length < 3) return null;

  const dayStats: Record<number, { sum: number, count: number }> = {};
  const hourStats: Record<number, { sum: number, count: number }> = {};

  logs.forEach(log => {
    const date = new Date(log.recordedAt);
    const day = date.getDay();
    const hour = date.getHours();

    if (!dayStats[day]) dayStats[day] = { sum: 0, count: 0 };
    dayStats[day].sum += log.score;
    dayStats[day].count += 1;

    if (!hourStats[hour]) hourStats[hour] = { sum: 0, count: 0 };
    hourStats[hour].sum += log.score;
    hourStats[hour].count += 1;
  });

  const bestDays = Object.entries(dayStats)
    .map(([day, stat]) => ({ day: parseInt(day), avg: stat.sum / stat.count }))
    .sort((a, b) => b.avg - a.avg);

  const bestHours = Object.entries(hourStats)
    .map(([hour, stat]) => ({ hour: parseInt(hour), avg: stat.sum / stat.count }))
    .sort((a, b) => b.avg - a.avg);

  return { bestDays, bestHours };
};

export const getPlanSafety = (plan: Plan, logs: MoodLog[]): 'green' | 'yellow' | 'red' => {
  if (logs.length < 3) return 'green'; // 초기엔 무조건 초록

  const startHour = parseInt(plan.startTime.split(':')[0]);
  
  // 해당 시간대 기록 필터링
  const relevantLogs = logs.filter(log => {
    const logHour = new Date(log.recordedAt).getHours();
    return logHour === startHour || logHour === startHour - 1 || logHour === startHour + 1;
  });

  if (relevantLogs.length === 0) return 'yellow'; // 데이터가 없는 시간대면 노랑 (주의)

  const avgScore = relevantLogs.reduce((acc, l) => acc + l.score, 0) / relevantLogs.length;

  if (avgScore < 4.5) return 'red'; // 힘들어하던 시간대면 빨강
  return 'green'; // 평소 즐거워하던 시간대면 초록
};
