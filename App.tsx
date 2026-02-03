
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { MoodLog, ExpressionType, Plan } from './types';
import { STORAGE_KEYS } from './constants';
import { getMoodColor, formatTime, getDailyAverages, getExpression, getAIRecommendations, getPlanSafety } from './utils/moodHelpers';
import Character from './components/Character';
import MoodSlider from './components/MoodSlider';
import TimelineGraph from './components/TimelineGraph';
import { GoogleGenAI } from "@google/genai";

const App: React.FC = () => {
  // 탭 순서: 하루 / 일정 / 월별 / 생각
  const [activeTab, setActiveTab] = useState<'daily' | 'plans' | 'monthly' | 'thoughts'>('daily');
  const [logs, setLogs] = useState<MoodLog[]>([]);
  const [plans, setLogsPlans] = useState<Plan[]>([]);
  const [currentScore, setCurrentScore] = useState<number>(5.5);
  const [memo, setMemo] = useState<string>('');
  const [eventTag, setEventTag] = useState<string>('');
  const [selectedPlanId, setSelectedPlanId] = useState<string | undefined>();
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isAddingPlan, setIsAddingPlan] = useState<boolean>(false);
  const [selectedLog, setSelectedLog] = useState<MoodLog | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  
  const [newPlanTitle, setNewPlanTitle] = useState('');
  const [newPlanStartTime, setNewPlanStartTime] = useState('12:00');
  const [newPlanEndTime, setNewPlanEndTime] = useState('13:00');
  const [newPlanRecurring, setNewPlanRecurring] = useState<number[]>([]);
  const [journalFilter, setJournalFilter] = useState<ExpressionType | 'all'>('all');

  const [aiReport, setAiReport] = useState<{ summary: string, prescription: string } | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const currentColor = useMemo(() => getMoodColor(currentScore), [currentScore]);
  const todayLogs = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return logs.filter(log => log.recordedAt.startsWith(today));
  }, [logs]);

  const dailyAverages = useMemo(() => getDailyAverages(logs), [logs]);
  const recommendations = useMemo(() => getAIRecommendations(logs), [logs]);

  useEffect(() => {
    const savedLogs = localStorage.getItem(STORAGE_KEYS.LOGS);
    if (savedLogs) {
      try { setLogs(JSON.parse(savedLogs)); } catch (e) { console.error(e); }
    }
    const savedPlans = localStorage.getItem('moodmood_plans');
    if (savedPlans) {
      try { setLogsPlans(JSON.parse(savedPlans)); } catch (e) { console.error(e); }
    }
    const savedDarkMode = localStorage.getItem('moodmood_darkmode');
    if (savedDarkMode === 'true') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    }
  }, []);

  useEffect(() => localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs)), [logs]);
  useEffect(() => localStorage.setItem('moodmood_plans', JSON.stringify(plans)), [plans]);

  const toggleDarkMode = () => {
    setIsDarkMode(prev => {
      const newVal = !prev;
      localStorage.setItem('moodmood_darkmode', String(newVal));
      if (newVal) {
        document.documentElement.classList.add('dark');
        document.body.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.remove('dark');
      }
      return newVal;
    });
  };

  const handleSaveMood = useCallback(() => {
    const newLog: MoodLog = {
      logId: Date.now().toString(),
      score: currentScore,
      colorHex: currentColor,
      memo: memo,
      recordedAt: new Date().toISOString(),
      eventTag: eventTag,
      planId: selectedPlanId
    };
    setLogs(prev => [newLog, ...prev]);
    setIsRecording(false);
    setMemo('');
    setEventTag('');
    setSelectedPlanId(undefined);
    setCurrentScore(5.5);
  }, [currentScore, currentColor, memo, eventTag, selectedPlanId]);

  const handleAddPlan = () => {
    if (!newPlanTitle) return;
    const newPlan: Plan = {
      planId: Date.now().toString(),
      title: newPlanTitle,
      startTime: newPlanStartTime,
      endTime: newPlanEndTime,
      isRecurring: newPlanRecurring.length > 0,
      recurringDays: newPlanRecurring.length > 0 ? newPlanRecurring : undefined,
      date: newPlanRecurring.length === 0 ? new Date().toISOString().split('T')[0] : undefined
    };
    setLogsPlans(prev => [...prev, newPlan]);
    setNewPlanTitle('');
    setIsAddingPlan(false);
    setNewPlanRecurring([]);
  };

  const generateAIReport = async () => {
    if (logs.length < 3) {
      alert("AI 분석을 위해 최소 3개 이상의 기록이 필요해요!");
      return;
    }
    setIsGeneratingReport(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const historySummary = logs.slice(0, 20).map(l => `[${l.recordedAt}] Score: ${l.score}, Tag: ${l.eventTag || 'N/A'}, Memo: ${l.memo}`).join('\n');
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `당신은 '무트무트'라는 감정 기록 앱의 AI 카운슬러입니다. 다음은 사용자의 최근 감정 기록입니다:\n${historySummary}\n\n이 데이터를 바탕으로 사용자의 감정 흐름에 대한 2문장 요약(summary)과, 사용자의 마음을 어루만져줄 1문장 '마음 처방전'(prescription)을 한국어로 작성해주세요. 친근하고 따뜻한 말투로 작성하세요. JSON 형식으로 응답하세요: { "summary": "...", "prescription": "..." }`,
        config: { responseMimeType: "application/json" }
      });

      const result = JSON.parse(response.text);
      setAiReport(result);
    } catch (error) {
      console.error("AI Report generation failed:", error);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const todayPlans = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const dayOfWeek = now.getDay();
    
    return plans.filter(p => {
      if (p.isRecurring && p.recurringDays) return p.recurringDays.includes(dayOfWeek);
      return p.date === todayStr;
    }).sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [plans]);

  const recentlyEndedPlan = useMemo(() => {
    const now = new Date();
    const currentTimeMinutes = now.getHours() * 60 + now.getMinutes();
    
    return todayPlans.find(p => {
      const [endH, endM] = p.endTime.split(':').map(Number);
      const endTimeMinutes = endH * 60 + endM;
      const diff = currentTimeMinutes - endTimeMinutes;
      return diff >= 0 && diff <= 30 && !logs.some(l => l.planId === p.planId && l.recordedAt.startsWith(now.toISOString().split('T')[0]));
    });
  }, [todayPlans, logs]);

  const renderMonthly = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    return (
      <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 font-neat px-1">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 highlighter-green">
            {year}년 {month + 1}월
          </h2>
          <button onClick={generateAIReport} disabled={isGeneratingReport} className="text-[10px] font-bold bg-[#DCFCE7] dark:bg-[#064e3b] text-[#557C55] dark:text-[#A7D397] px-3 py-1.5 rounded-full shadow-sm active:scale-95 transition-all">
            {isGeneratingReport ? "분석 중..." : "AI 월간 처방전 ✨"}
          </button>
        </div>

        {aiReport && (
          <div className="glass p-5 rounded-[28px] border-[#A7D397] bg-white/80 animate-in slide-in-from-top duration-500">
            <h4 className="text-[11px] font-black text-[#557C55] mb-2 uppercase tracking-widest">AI Monthly Prescription</h4>
            <p className="text-xs text-gray-700 dark:text-gray-300 mb-3 leading-relaxed">"{aiReport.summary}"</p>
            <div className="bg-[#FEF9C3] dark:bg-[#3f3f1e] p-3 rounded-xl">
              <p className="text-[11px] font-bold text-[#B8860B] dark:text-[#FEF9C3]">💊 {aiReport.prescription}</p>
            </div>
          </div>
        )}

        <div className="glass p-5 rounded-[28px] shadow-sm">
          <div className="grid grid-cols-7 gap-1 mb-5 text-center font-black text-gray-300 dark:text-gray-500 text-[9px] uppercase tracking-wider">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-y-4 gap-x-2">
            {days.map((day, idx) => {
              if (day === null) return <div key={`empty-${idx}`} />;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const avgScore = dailyAverages[dateStr];
              
              return (
                <div key={day} className="flex flex-col items-center justify-center gap-1">
                  <span className="text-[9px] font-bold text-gray-400 dark:text-gray-600">{day}</span>
                  <div className={`w-10 h-10 rounded-[14px] flex items-center justify-center transition-all ${avgScore ? 'bg-white/50 dark:bg-white/5 shadow-sm border border-white' : 'border border-dashed border-gray-200 dark:border-gray-800'}`}>
                    {avgScore ? (
                      <Character score={avgScore} size={30} color={getMoodColor(avgScore)} isStatic />
                    ) : (
                      <div className="w-1 h-1 rounded-full bg-gray-200 dark:bg-gray-800" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderPlans = () => {
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const today = new Date();
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      return d;
    });

    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-right duration-500 font-neat">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 highlighter-green">주간 일정</h2>
          <button onClick={() => setIsAddingPlan(true)} className="w-9 h-9 bg-gray-800 dark:bg-gray-100 text-white dark:text-gray-900 rounded-full flex items-center justify-center shadow-lg active:scale-90">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg>
          </button>
        </div>

        <div className="space-y-8 pb-20">
          {weekDays.map((date, idx) => {
            const dateStr = date.toISOString().split('T')[0];
            const dayIdx = date.getDay();
            const dayPlans = plans.filter(p => {
              if (p.isRecurring && p.recurringDays) return p.recurringDays.includes(dayIdx);
              return p.date === dateStr;
            }).sort((a, b) => a.startTime.localeCompare(b.startTime));

            return (
              <div key={idx} className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <span className={`text-[12px] font-black ${idx === 0 ? 'text-[#557C55] dark:text-[#A7D397]' : 'text-gray-400 dark:text-gray-600'}`}>
                    {days[dayIdx]}요일
                  </span>
                  <span className="text-[9px] font-bold text-gray-300 dark:text-gray-700">{date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}</span>
                </div>

                {dayPlans.length === 0 ? (
                  <div className="py-4 border border-dashed border-gray-100 dark:border-gray-800 rounded-[22px] text-center">
                    <p className="text-[10px] text-gray-300 dark:text-gray-700 font-medium">기록된 일정이 없어요.</p>
                  </div>
                ) : (
                  dayPlans.map(p => {
                    const safety = getPlanSafety(p, logs);
                    const safetyColor = safety === 'green' ? '#22C55E' : safety === 'yellow' ? '#EAB308' : '#EF4444';
                    return (
                      <div key={p.planId} className="glass p-4 rounded-[24px] flex justify-between items-center group relative overflow-hidden">
                         <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: safetyColor }} />
                         <div className="flex items-center gap-3">
                            <div className="w-2.5 h-2.5 rounded-full shadow-inner" style={{ backgroundColor: safetyColor }} />
                            <div>
                              <h4 className="text-sm font-bold text-gray-800 dark:text-gray-100">{p.title}</h4>
                              <p className="text-[10px] text-gray-400 font-medium">{p.startTime} - {p.endTime}</p>
                            </div>
                         </div>
                         <div className="text-right">
                           {safety === 'red' && <span className="text-[8px] font-black text-red-500 dark:text-red-600 uppercase tracking-tighter mr-2 animate-pulse">마음의 준비 필요!</span>}
                           {safety === 'yellow' && <span className="text-[8px] font-black text-amber-500 dark:text-amber-300 uppercase tracking-tighter mr-2">새로운 시도!</span>}
                           <button onClick={() => setLogsPlans(prev => prev.filter(x => x.planId !== p.planId))} className="text-[9px] text-red-300 hover:text-red-500 font-bold opacity-0 group-hover:opacity-100 transition-all">삭제</button>
                         </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderJournal = () => {
    const filteredLogs = logs.filter(l => l.memo && (journalFilter === 'all' || getExpression(l.score) === journalFilter));
    return (
      <div className="space-y-6 animate-in fade-in duration-500 pb-20 font-neat">
        <div className="sticky top-0 z-10 pt-2 pb-4 bg-bg-warm/95 dark:bg-bg-dark/95 backdrop-blur-sm -mx-5 px-5 transition-colors">
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 highlighter-green mb-5 ml-1">생각 모음</h2>
          <div className="flex justify-between gap-1 w-full bg-white/40 dark:bg-white/5 p-1.5 rounded-[24px] border border-white dark:border-white/10">
            <button 
              onClick={() => setJournalFilter('all')} 
              className={`flex-1 py-2.5 rounded-full font-bold text-[11px] transition-all flex items-center justify-center ${journalFilter === 'all' ? 'bg-white dark:bg-gray-800 text-[#557C55] dark:text-[#A7D397] shadow-sm' : 'text-gray-400 dark:text-gray-600'}`}
            >
              전체
            </button>
            {[ExpressionType.EXCITED, ExpressionType.JOYFUL, ExpressionType.CALM, ExpressionType.IRRITATED, ExpressionType.RESIGNED].map(type => {
              const scoreMap = { [ExpressionType.EXCITED]: 9.5, [ExpressionType.JOYFUL]: 7.5, [ExpressionType.CALM]: 5.5, [ExpressionType.IRRITATED]: 3.5, [ExpressionType.RESIGNED]: 1.5 };
              const score = scoreMap[type];
              return (
                <button 
                  key={type} 
                  onClick={() => setJournalFilter(type)} 
                  className={`flex-1 flex justify-center items-center py-1 rounded-full transition-all ${journalFilter === type ? 'bg-white dark:bg-gray-800 shadow-sm' : 'grayscale opacity-40 hover:opacity-100'}`}
                >
                  <Character score={score} size={28} color={getMoodColor(score)} isStatic />
                </button>
              );
            })}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="py-20 text-center glass rounded-[32px]">
            <p className="text-gray-400 dark:text-gray-600 text-[11px] font-medium italic">아직 기록된 이야기가 없어요.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 pb-10">
            {filteredLogs.map(log => (
              <div 
                key={log.logId} 
                onClick={() => setSelectedLog(log)} 
                className="glass p-4 rounded-[28px] flex items-center gap-4 hover:border-[#A7D397] transition-all cursor-pointer relative animate-in slide-in-from-bottom-2 group"
              >
                <div className="flex-shrink-0">
                  <Character score={log.score} size={48} color={log.colorHex} isStatic />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black text-gray-800 dark:text-gray-200">{new Date(log.recordedAt).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}</span>
                      <span className="text-[9px] font-bold text-gray-300 dark:text-gray-600 uppercase tracking-widest">{formatTime(log.recordedAt)}</span>
                    </div>
                    {log.eventTag && (
                      <span className="text-[8px] font-bold bg-white/60 dark:bg-white/5 text-[#557C55] dark:text-[#A7D397] px-2 py-0.5 rounded-full border border-white dark:border-white/10">#{log.eventTag}</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 font-medium leading-relaxed truncate">"{log.memo}"</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="relative w-full max-w-[480px] h-screen bg-bg-warm dark:bg-bg-dark flex flex-col overflow-hidden font-neat border-x border-gray-100 dark:border-gray-800 transition-colors shadow-2xl">
      
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(#000 0.5px, transparent 0.5px)', backgroundSize: '20px 20px' }} />

      <header className="pt-12 pb-4 px-6 flex justify-between items-center z-10">
        <div className="animate-subtle">
          <h1 className="text-3xl font-cute-bold text-gray-800 dark:text-gray-100 tracking-tight leading-none mb-1 flex items-center gap-2">
            무트무트 <span className="text-xl animate-pulse">✨</span>
          </h1>
          <p className="text-[#A7D397] text-[9px] font-black uppercase tracking-[0.2em] opacity-80">Daily Mood Garden</p>
        </div>
        <div className="flex gap-2">
            <button onClick={toggleDarkMode} className="w-10 h-10 glass rounded-full flex items-center justify-center hover:bg-white dark:hover:bg-gray-800 transition-all shadow-sm text-gray-600 dark:text-gray-400">
              {isDarkMode ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
              )}
            </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-6 pb-32 z-10 scrollbar-hide">
        {activeTab === 'daily' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {recentlyEndedPlan && (
              <div className="p-4 bg-[#FEF9C3] dark:bg-[#3f3f1e] rounded-[24px] border border-[#B8860B]/20 animate-bounce shadow-md">
                 <p className="text-[11px] font-bold text-[#B8860B] dark:text-[#FEF9C3] mb-1 flex items-center gap-2">
                   🔔 일정이 방금 끝났어요!
                 </p>
                 <p className="text-[10px] text-gray-700 dark:text-gray-300 font-medium mb-3 leading-snug">
                   '<b>{recentlyEndedPlan.title}</b>' 일정은 어떠셨나요? 잊기 전에 지금 기분을 남겨보세요.
                 </p>
                 <button 
                  onClick={() => { setSelectedPlanId(recentlyEndedPlan.planId); setEventTag(recentlyEndedPlan.title); setIsRecording(true); }}
                  className="w-full py-2 bg-[#B8860B] text-white text-[10px] font-black rounded-xl active:scale-95 transition-all uppercase tracking-widest"
                 >
                   기록하러 가기
                 </button>
              </div>
            )}

            <section className="glass rounded-[28px] p-5 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-md font-bold text-gray-700 dark:text-gray-200 highlighter-green">오늘의 약속</h2>
                <span className="text-[9px] font-bold bg-[#FEF9C3] dark:bg-[#3f3f1e] text-[#B8860B] dark:text-[#FEF9C3] px-2.5 py-0.5 rounded-full">{todayPlans.length} plans</span>
              </div>
              {todayPlans.length === 0 ? (
                <p className="text-gray-400 dark:text-gray-600 text-[11px] font-medium italic text-center py-2">오늘 예정된 일정이 없습니다.</p>
              ) : (
                <div className="space-y-2">
                  {todayPlans.map(p => (
                    <div key={p.planId} 
                      onClick={() => { setSelectedPlanId(p.planId); setEventTag(p.title); setIsRecording(true); }}
                      className="flex items-center justify-between p-3.5 rounded-[18px] bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10 hover:border-[#A7D397] hover:bg-white dark:hover:bg-gray-800 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#A7D397]" />
                        <span className="text-[13px] font-bold text-gray-700 dark:text-gray-200">{p.title}</span>
                      </div>
                      <span className="text-[9px] font-black text-gray-300 dark:text-gray-600 group-hover:text-[#557C55] dark:group-hover:text-[#A7D397]">{p.startTime}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="glass rounded-[28px] p-5">
               <h2 className="text-md font-bold text-gray-700 dark:text-gray-200 highlighter-green mb-4">오늘의 흐름</h2>
               <div className="h-56 -mx-2">
                 <TimelineGraph logs={todayLogs} />
               </div>
            </section>

            <section className="space-y-3 pb-5">
              <h3 className="font-black text-gray-300 dark:text-gray-700 text-[9px] uppercase tracking-widest px-1">기록들</h3>
              {logs.length === 0 ? (
                <div className="text-center py-16 glass rounded-[28px]">
                  <p className="text-gray-400 dark:text-gray-600 text-xs font-medium italic">감정을 기록해보세요.</p>
                </div>
              ) : (
                logs.slice(0, 5).map(log => (
                  <div key={log.logId} onClick={() => setSelectedLog(log)} className="glass p-4 rounded-[24px] flex items-center gap-4 hover:border-[#A7D397] transition-all cursor-pointer">
                    <Character score={log.score} size={42} color={log.colorHex} isStatic />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-0.5">
                        <p className="font-black text-gray-800 dark:text-gray-100 text-base tracking-tight">{log.score.toFixed(1)}</p>
                        <p className="text-[9px] text-gray-400 dark:text-gray-600 font-bold">{formatTime(log.recordedAt)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {log.eventTag && <span className="text-[7px] font-bold bg-[#DCFCE7] dark:bg-[#064e3b] text-[#557C55] dark:text-[#A7D397] px-1.5 py-0.5 rounded-sm flex-shrink-0">#{log.eventTag}</span>}
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium truncate">{log.memo || '기록만 남겼어요'}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        )}

        {activeTab === 'plans' && renderPlans()}
        {activeTab === 'monthly' && renderMonthly()}
        {activeTab === 'thoughts' && renderJournal()}
      </main>

      {!isRecording && !isAddingPlan && activeTab === 'daily' && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-30">
          <button onClick={() => setIsRecording(true)} className="w-16 h-16 bg-gray-800 dark:bg-gray-100 rounded-full flex items-center justify-center shadow-2xl transform transition-all hover:scale-105 active:scale-95 border-4 border-white dark:border-gray-900">
            <svg className="w-7 h-7 text-white dark:text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M12 4v16m8-8H4" /></svg>
          </button>
        </div>
      )}

      {!isRecording && !isAddingPlan && (
        <nav className="absolute bottom-6 left-6 right-6 h-18 glass rounded-[28px] flex items-center justify-around px-2 z-20 shadow-lg border-white/90 dark:border-white/5">
           {[
             { id: 'daily', label: '하루', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /> },
             { id: 'plans', label: '일정', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /> },
             { id: 'monthly', label: '월별', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /> },
             { id: 'thoughts', label: '생각', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10l5 5v11a2 2 0 01-2 2z" /> },
           ].map((nav) => (
               <button key={nav.id} onClick={() => setActiveTab(nav.id as any)} className={`flex flex-col items-center gap-0.5 transition-all ${activeTab === nav.id ? 'text-[#557C55] dark:text-[#A7D397] scale-110' : 'text-gray-400 dark:text-gray-600 opacity-60'}`}>
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">{nav.icon}</svg>
                 <span className="text-[9px] font-bold">{nav.label}</span>
               </button>
           ))}
        </nav>
      )}

      {/* Recording Overlay */}
      {isRecording && (
        <div className="absolute inset-0 z-50 bg-bg-warm dark:bg-bg-dark flex flex-col p-8 animate-in slide-in-from-bottom duration-400 overflow-y-auto font-neat transition-colors">
          <div className="flex-1 flex flex-col items-center justify-center space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-cute-bold text-gray-800 dark:text-gray-100 tracking-tight leading-none mb-1">무트무트 ✨</h2>
              <p className="text-[#A7D397] font-black text-[9px] uppercase tracking-[0.3em] opacity-80">Record Your Day</p>
            </div>

            <div className="relative flex items-center justify-center my-4">
               <div className="absolute w-56 h-56 rounded-full blur-[80px] opacity-20" style={{ backgroundColor: currentColor }} />
               <Character score={currentScore} size={180} color={currentColor} />
               <div className="absolute -bottom-6 glass px-5 py-1 rounded-full shadow-lg border-white/80 dark:border-white/5">
                 <span className="text-xl font-black" style={{ color: currentColor }}>{currentScore.toFixed(1)}</span>
               </div>
            </div>

            <div className="w-full">
              <MoodSlider value={currentScore} onChange={setCurrentScore} accentColor={currentColor} />
            </div>

            <div className="w-full max-w-xs space-y-5">
              <div className="flex flex-wrap gap-1.5 justify-center">
                {['공부', '운동', '독서', '산책', '업무', '힐링'].map(tag => (
                  <button key={tag} onClick={() => setEventTag(tag === eventTag ? '' : tag)} className={`text-[10px] font-bold px-3 py-1 rounded-full transition-all border-2 ${eventTag === tag ? 'bg-[#A7D397] text-white border-[#A7D397] shadow-md' : 'bg-white dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-gray-100 dark:border-gray-700'}`}>#{tag}</button>
                ))}
              </div>
              <textarea 
                value={memo} 
                onChange={(e) => setMemo(e.target.value)} 
                placeholder="어떤 생각이 드나요?" 
                className="w-full p-5 rounded-[20px] bg-white/70 dark:bg-white/5 dark:text-gray-100 border-none focus:ring-4 focus:ring-[#DCFCE7] dark:focus:ring-[#064e3b] transition-all text-sm font-medium text-gray-700 min-h-[120px] shadow-sm resize-none"
              />
            </div>
          </div>
          <div className="mt-8 flex gap-3 pb-8">
            <button onClick={() => {setIsRecording(false); setSelectedPlanId(undefined); setEventTag('');}} className="flex-1 py-4 rounded-[20px] font-bold text-gray-400 dark:text-gray-500 glass text-sm">닫기</button>
            <button onClick={handleSaveMood} className="flex-[2] py-4 rounded-[20px] font-bold text-white shadow-xl active:scale-95 text-sm" style={{ backgroundColor: currentColor }}>기록하기</button>
          </div>
        </div>
      )}

      {/* Add Plan Modal */}
      {isAddingPlan && (
        <div className="absolute inset-0 z-50 bg-bg-warm dark:bg-bg-dark flex flex-col p-8 animate-in slide-in-from-bottom duration-400 overflow-y-auto font-neat transition-colors">
          <h2 className="text-3xl font-cute-bold text-gray-800 dark:text-gray-100 tracking-tight mb-8">새로운 일정</h2>
          <div className="space-y-6 flex-1">
            <div className="space-y-2">
              <label className="text-[9px] font-black text-gray-300 dark:text-gray-700 uppercase tracking-[0.2em] block ml-1">무엇을 하나요?</label>
              <input type="text" value={newPlanTitle} onChange={(e) => setNewPlanTitle(e.target.value)} placeholder="일정 이름을 적어주세요" className="w-full p-5 rounded-[20px] bg-white dark:bg-white/5 dark:text-gray-100 border-none font-bold text-gray-700 shadow-sm focus:ring-4 focus:ring-[#DCFCE7] text-sm" />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-gray-300 dark:text-gray-700 uppercase tracking-[0.2em] block ml-1">시작</label>
                <input 
                  type="time" 
                  step="300" 
                  value={newPlanStartTime} 
                  onChange={(e) => setNewPlanStartTime(e.target.value)} 
                  className="w-full p-5 rounded-[20px] bg-white dark:bg-white/5 dark:text-gray-100 border-none font-bold text-gray-700 shadow-sm focus:ring-4 focus:ring-[#DCFCE7] text-sm" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-gray-300 dark:text-gray-700 uppercase tracking-[0.2em] block ml-1">종료</label>
                <input 
                  type="time" 
                  step="300" 
                  value={newPlanEndTime} 
                  onChange={(e) => setNewPlanEndTime(e.target.value)} 
                  className="w-full p-5 rounded-[20px] bg-white dark:bg-white/5 dark:text-gray-100 border-none font-bold text-gray-700 shadow-sm focus:ring-4 focus:ring-[#DCFCE7] text-sm" 
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-black text-gray-300 dark:text-gray-700 uppercase tracking-[0.2em] block ml-1">반복 일정</label>
              <div className="flex justify-between gap-1">
                {['일', '월', '화', '수', '목', '금', '토'].map((day, idx) => (
                  <button key={day} onClick={() => setNewPlanRecurring(prev => prev.includes(idx) ? prev.filter(d => d !== idx) : [...prev, idx])}
                    className={`w-9 h-9 rounded-full font-bold text-[10px] transition-all border-2 ${newPlanRecurring.includes(idx) ? 'bg-[#A7D397] text-white border-[#A7D397] shadow-md' : 'bg-white dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-gray-100 dark:border-gray-700'}`}
                  >{day}</button>
                ))}
              </div>
            </div>

            {recommendations && (
              <div className="p-4 bg-[#FEF9C3] dark:bg-[#3f3f1e] rounded-2xl border border-[#B8860B]/20">
                 <p className="text-[10px] font-bold text-[#B8860B] dark:text-[#FEF9C3] mb-2 flex items-center gap-1">
                   💡 AI 추천 시간: {['일', '월', '화', '수', '목', '금', '토'][recommendations.bestDays[0].day]}요일 {recommendations.bestHours[0].hour}시경
                 </p>
                 <p className="text-[9px] text-[#B8860B]/70 dark:text-[#FEF9C3]/70 font-medium">이 시간대에 가장 긍정적인 기록이 많았어요!</p>
              </div>
            )}
          </div>
          <div className="mt-8 flex gap-3 pb-8">
            <button onClick={() => setIsAddingPlan(false)} className="flex-1 py-4 rounded-[20px] font-bold text-gray-400 dark:text-gray-500 glass text-sm">취소</button>
            <button onClick={handleAddPlan} className="flex-[2] py-4 rounded-[20px] font-bold text-white bg-[#557C55] dark:bg-[#A7D397] dark:text-[#121212] shadow-xl text-sm">등록하기</button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedLog && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center p-6 bg-gray-900/10 backdrop-blur-md animate-in fade-in duration-300 font-neat">
           <div className="bg-white/95 dark:bg-gray-900/95 w-full max-w-[320px] rounded-[36px] p-6 shadow-2xl relative border border-white dark:border-white/5">
              <button onClick={() => setSelectedLog(null)} className="absolute top-5 right-5 w-8 h-8 glass rounded-full flex items-center justify-center text-gray-400">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
              <div className="flex flex-col items-center text-center">
                 <Character score={selectedLog.score} size={80} color={selectedLog.colorHex} isStatic />
                 <div className="mt-5 mb-3">
                   <p className="text-[8px] font-black text-gray-300 dark:text-gray-600 uppercase tracking-widest">{new Date(selectedLog.recordedAt).toLocaleDateString()}</p>
                   <h4 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mt-0.5">{selectedLog.score.toFixed(1)} <span className="text-[10px] font-medium text-gray-400 dark:text-gray-500">PTS</span></h4>
                 </div>
                 {selectedLog.eventTag && <span className="mb-5 px-3 py-1 bg-[#DCFCE7] dark:bg-[#064e3b] text-[#557C55] dark:text-[#A7D397] rounded-full text-[9px] font-bold">#{selectedLog.eventTag}</span>}
                 <div className="w-full bg-bg-warm/80 dark:bg-white/5 p-5 rounded-[20px] border border-dashed border-[#A7D397] dark:border-[#064e3b] min-h-[8rem] flex items-center justify-center">
                    <p className="text-gray-700 dark:text-gray-300 font-medium leading-relaxed italic text-xs">
                      {selectedLog.memo || "이때는 기분만 남겨두었네요."}
                    </p>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
