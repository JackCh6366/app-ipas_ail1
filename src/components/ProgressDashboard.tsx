import React from "react";
import { Question, AnswerHistory } from "../types";
import { BookOpen, CheckCircle, AlertTriangle, TrendingUp, Trophy, ArrowRight } from "lucide-react";

interface ProgressDashboardProps {
  questions: Question[];
  history: AnswerHistory[];
  onSelectCategory: (category: string) => void;
  onNavigateToQuestion: (questionId: string) => void;
}

export default function ProgressDashboard({
  questions,
  history,
  onSelectCategory,
  onNavigateToQuestion,
}: ProgressDashboardProps) {
  // 計算總進度
  const totalQuestions = questions.length;
  const answeredUniqueIds = Array.from(new Set(history.map((h) => h.questionId)));
  const completedCount = answeredUniqueIds.length;
  const progressRatio = totalQuestions > 0 ? (completedCount / totalQuestions) * 100 : 0;

  // 計算正確率
  const totalAttempts = history.length;
  const correctAttempts = history.filter((h) => h.isCorrect).length;
  const averageAccuracy = totalAttempts > 0 ? (correctAttempts / totalAttempts) * 100 : 0;

  // 按分類統計
  const categories = Array.from(new Set(questions.map((q) => q.category)));
  const categoryStats = categories.map((cat) => {
    const catQuestions = questions.filter((q) => q.category === cat);
    const catQuestionIds = catQuestions.map((q) => q.id);
    
    // 找出該科目下有做過的最後一筆作答
    const attemptedInCat = history.filter((h) => catQuestionIds.includes(h.questionId));
    
    // 計算該科目不重複做過的題目數
    const completedInCat = Array.from(new Set(attemptedInCat.map((h) => h.questionId))).length;
    
    // 計算該科目答對率 (以最後一次作答為準比較公平，或者歷次)
    // 這裡我們統計累計答對率
    const catCorrect = attemptedInCat.filter((h) => h.isCorrect).length;
    const catTotal = attemptedInCat.length;
    const accuracy = catTotal > 0 ? (catCorrect / catTotal) * 100 : 0;

    let status = "尚未開始";
    let statusColor = "text-gray-400 bg-gray-100 dark:bg-zinc-800";
    if (catTotal > 0) {
      if (accuracy >= 80) {
        status = "精通掌握";
        statusColor = "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/45";
      } else if (accuracy >= 50) {
        status = "穩步前進";
        statusColor = "text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200/45";
      } else {
        status = "急需加強";
        statusColor = "text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-400 border border-red-200/45";
      }
    }

    return {
      name: cat,
      total: catQuestions.length,
      completed: completedInCat,
      attempts: catTotal,
      accuracy,
      status,
      statusColor,
    };
  });

  // 分析考生的致命弱點 (答對率最低且有做過的科目)
  const attemptedStats = categoryStats.filter((c) => c.attempts > 0);
  const weakestCategory = attemptedStats.length > 0 
    ? [...attemptedStats].sort((a, b) => a.accuracy - b.accuracy)[0]
    : null;

  // 錯題收集 (最近作答為錯的題目)
  // 為每道題找出最新一次的作答紀錄
  const latestHistories: { [key: string]: AnswerHistory } = {};
  history.forEach((h) => {
    const existing = latestHistories[h.questionId];
    if (!existing || new Date(h.timestamp) > new Date(existing.timestamp)) {
      latestHistories[h.questionId] = h;
    }
  });

  const wrongQuestionIds = Object.keys(latestHistories).filter(
    (qid) => !latestHistories[qid].isCorrect
  );
  
  const wrongQuestions = questions.filter((q) => wrongQuestionIds.includes(q.id));

  return (
    <div className="space-y-8">
      {/* 頂部整合看板：大進度弧與統計 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左側：總作答進度圈 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 shadow-xs border border-zinc-100 dark:border-zinc-800 flex flex-col items-center justify-center text-center">
          <h3 className="text-zinc-500 dark:text-zinc-400 font-medium text-sm mb-4">整體備考進度</h3>
          <div className="relative w-36 h-36 flex items-center justify-center">
            {/* SVG 圓環 */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                className="stroke-zinc-100 dark:stroke-zinc-800 fill-none"
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                className="stroke-cyan-500 fill-none transition-all duration-1000 ease-out"
                strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - progressRatio / 100)}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-3xl font-bold text-zinc-800 dark:text-zinc-100">
                {Math.round(progressRatio)}%
              </span>
              <span className="text-[11px] text-zinc-400 mt-0.5">
                已答 {completedCount} / {totalQuestions} 題
              </span>
            </div>
          </div>
          <div className="mt-4 text-xs text-zinc-400">
            {progressRatio === 100 
              ? "恭喜您！已刷完全部題庫，建議針對錯題進行智慧複習！" 
              : "持續刷題，當覆蓋率超過 80% 時備考效果最優。"}
          </div>
        </div>

        {/* 中間：精確度統計 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 shadow-xs border border-zinc-100 dark:border-zinc-800 flex flex-col justify-between">
          <div>
            <h3 className="text-zinc-500 dark:text-zinc-400 font-medium text-sm mb-1">累計答題正確率</h3>
            <p className="text-xs text-zinc-400">系統依據您歷次提交的答案加權計算</p>
          </div>

          <div className="my-4">
            <div className="flex items-baseline gap-2">
              <span className={`text-4xl font-extrabold tracking-tight ${
                averageAccuracy >= 80 ? 'text-emerald-500' : averageAccuracy >= 50 ? 'text-amber-500' : 'text-rose-500'
              }`}>
                {totalAttempts > 0 ? `${averageAccuracy.toFixed(1)}%` : "0%"}
              </span>
              <span className="text-xs text-zinc-400">精準度指標</span>
            </div>
            
            {/* 簡易進度條 */}
            <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full mt-3 overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 ${
                  averageAccuracy >= 80 ? 'bg-emerald-500' : averageAccuracy >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                }`}
                style={{ width: `${averageAccuracy}%` }}
              />
            </div>
          </div>

          <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 border-t border-zinc-100 dark:border-zinc-800 pt-3">
            <span className="flex items-center gap-1">
              <CheckCircle size={14} className="text-emerald-500" />
              答對 {correctAttempts} 次
            </span>
            <span className="flex items-center gap-1">
              <AlertTriangle size={14} className="text-rose-500" />
              答錯 {totalAttempts - correctAttempts} 次
            </span>
            <span>總作答 {totalAttempts} 次</span>
          </div>
        </div>

        {/* 右側：智慧備考診斷 */}
        <div className="bg-zinc-900 text-zinc-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Trophy size={18} className="text-amber-400 animate-pulse" />
              <h3 className="text-zinc-300 font-medium text-sm">備考 AI 診斷書</h3>
            </div>
            
            {totalAttempts === 0 ? (
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                目前尚無足夠的作答數據。請先開始答題，AI 診斷系統將會剖析您的盲點並提供針對性提分建議。
              </p>
            ) : (
              <div className="space-y-3 mt-2">
                {weakestCategory && weakestCategory.accuracy < 70 ? (
                  <div>
                    <span className="text-[10px] uppercase bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-md font-mono border border-rose-500/30">
                      致命弱點學科
                    </span>
                    <h4 className="font-semibold text-zinc-100 text-sm mt-1">{weakestCategory.name}</h4>
                    <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                      該科正確率僅有 <span className="text-rose-400 font-bold">{weakestCategory.accuracy.toFixed(0)}%</span>，大幅低於通過安全門檻(70%)。建議將此科目考題再練習一次，並調用 LLM 智慧分析掌握核心。
                    </p>
                  </div>
                ) : (
                  <div>
                    <span className="text-[10px] uppercase bg-emerald-500/25 text-emerald-300 px-2 py-0.5 rounded-md font-mono border border-emerald-500/30">
                      備考狀況極佳
                    </span>
                    <h4 className="font-semibold text-zinc-100 text-sm mt-1">均衡發展中</h4>
                    <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                      您的所有已答科目正確率皆維持在 70% 的高水準線上！請繼續維持，並對生疏概念進行重點標記。
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-zinc-800 pt-3 mt-4 flex items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-1">
              <TrendingUp size={14} className="text-cyan-400" />
              目標過關：70 分
            </span>
            <span>加油！備考時間正在倒數</span>
          </div>
        </div>
      </div>

      {/* 各考科詳細掌握度分析 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 shadow-xs border border-zinc-100 dark:border-zinc-800">
        <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-100 mb-6 flex items-center gap-2">
          <BookOpen className="text-cyan-500" size={20} />
          考科向度掌握度分析
        </h3>
        
        <div className="space-y-6">
          {categoryStats.map((cat, idx) => (
            <div key={idx} className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors">
              <div className="space-y-1 sm:w-1/3">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200 text-sm group-hover:text-cyan-600 transition-colors">
                    {cat.name}
                  </span>
                </div>
                <div className="text-xs text-zinc-400 flex items-center gap-2">
                  <span>進度: {cat.completed} / {cat.total} 題</span>
                  <span>•</span>
                  <span>累計作答 {cat.attempts} 次</span>
                </div>
              </div>

              {/* 長度條 */}
              <div className="flex-1 max-w-md">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-zinc-500 dark:text-zinc-400">正確率: {cat.attempts > 0 ? `${cat.accuracy.toFixed(0)}%` : "無數據"}</span>
                </div>
                <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2.5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-700 ${
                      cat.attempts === 0 
                        ? 'bg-zinc-200' 
                        : cat.accuracy >= 80 
                          ? 'bg-emerald-500' 
                          : cat.accuracy >= 50 
                            ? 'bg-blue-500' 
                            : 'bg-rose-500'
                    }`}
                    style={{ width: cat.attempts > 0 ? `${cat.accuracy}%` : '0%' }}
                  />
                </div>
              </div>

              {/* 狀態標籤與捷徑 */}
              <div className="flex items-center gap-3">
                <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${cat.statusColor}`}>
                  {cat.status}
                </span>
                
                <button
                  onClick={() => onSelectCategory(cat.name)}
                  className="flex items-center justify-center p-1.5 rounded-lg text-zinc-400 hover:text-cyan-500 hover:bg-cyan-50 dark:hover:bg-zinc-800/80 transition-all"
                  title="立即練習此考科"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 錯題本與重點複習區 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 shadow-xs border border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-100 flex items-center gap-2">
            <AlertTriangle className="text-rose-500" size={20} />
            錯題分析與精準加強本
          </h3>
          <span className="text-xs bg-rose-50 text-rose-500 dark:bg-rose-950/30 dark:text-rose-400 px-2.5 py-1 rounded-md border border-rose-100 dark:border-rose-900/40">
            {wrongQuestions.length} 道錯題需要被征服
          </span>
        </div>

        {wrongQuestions.length === 0 ? (
          <div className="text-center py-8 text-zinc-400 text-sm">
            🎉 太棒了！您目前沒有任何錯題。所有的答題都是滿分，請繼續保持！
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {wrongQuestions.map((q) => (
              <div 
                key={q.id}
                className="p-4 rounded-xl border border-rose-100 dark:border-zinc-800 hover:border-rose-300 dark:hover:border-rose-500/30 bg-rose-50/10 dark:bg-zinc-800/20 hover:bg-rose-50/20 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-500 px-2 py-0.5 rounded">
                      {q.category}
                    </span>
                    <span className="text-[10px] bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 px-1.5 py-0.5 rounded font-mono">
                      正確答案: {q.correctAnswer}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 line-clamp-2 leading-relaxed mb-3 font-medium">
                    {q.question}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-rose-100/30 dark:border-zinc-800/40 pt-2 text-xs">
                  <span className="text-zinc-400 text-[10px]">{q.source}</span>
                  <button
                    onClick={() => onNavigateToQuestion(q.id)}
                    className="text-rose-600 dark:text-rose-400 hover:text-rose-700 font-semibold flex items-center gap-0.5 hover:underline"
                  >
                    立即重做，挑戰詳解
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
