import React, { useState, useEffect, useMemo } from "react";
import { 
  BookOpen, 
  Heart, 
  Sparkles, 
  Check, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  RotateCcw, 
  HelpCircle, 
  Award, 
  AlertCircle, 
  Calendar, 
  ExternalLink,
  MessageSquare,
  Bookmark,
  BookmarkCheck,
  TrendingUp,
  Brain,
  History,
  Info
} from "lucide-react";
import { IPAS_QUESTIONS, CATEGORIES } from "./questions";
import { Question, AnswerHistory, LLMExplanation } from "./types";
import ProgressDashboard from "./components/ProgressDashboard";

export default function App() {
  // --- 狀態宣告 ---
  const [currentCategory, setCurrentCategory] = useState<string>("全部領域");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("全部難度");
  const [onlyBookmarks, setOnlyBookmarks] = useState<boolean>(false);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  
  // 已提交本題答案
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  
  // 答題紀錄與收藏 (儲存至 localStorage)
  const [history, setHistory] = useState<AnswerHistory[]>(() => {
    const saved = localStorage.getItem("ipas_practice_history");
    return saved ? JSON.parse(saved) : [];
  });
  
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    const saved = localStorage.getItem("ipas_practice_bookmarks");
    return saved ? JSON.parse(saved) : [];
  });

  // AI 解析快取 (依 questionId 存儲)
  const [aiExplanations, setAiExplanations] = useState<{ [key: string]: LLMExplanation }>({});
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // 當前分頁頁籤："practice" (題庫練習), "dashboard" (數據與分析)
  const [activeTab, setActiveTab] = useState<"practice" | "dashboard">("practice");

  // 常規使用者資訊或考期倒數
  const targetExamDate = "2026-11-14"; // 假設的 IPAS 下次考試日期
  const daysLeft = useMemo(() => {
    const target = new Date(targetExamDate).getTime();
    const now = new Date().getTime();
    const diff = target - now;
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, []);

  // --- 快取與資料同步 ---
  useEffect(() => {
    localStorage.setItem("ipas_practice_history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem("ipas_practice_bookmarks", JSON.stringify(bookmarks));
  }, [bookmarks]);

  // --- 進階篩選題目 ---
  const filteredQuestions = useMemo(() => {
    return IPAS_QUESTIONS.filter((q) => {
      const matchCategory = currentCategory === "全部領域" || q.category === currentCategory;
      const matchDifficulty = selectedDifficulty === "全部難度" || q.difficulty === selectedDifficulty;
      const matchBookmark = !onlyBookmarks || bookmarks.includes(q.id);
      return matchCategory && matchDifficulty && matchBookmark;
    });
  }, [currentCategory, selectedDifficulty, onlyBookmarks, bookmarks]);

  // 安全取得當前題目
  const currentQuestion: Question | undefined = filteredQuestions[currentIndex];

  // 更換篩選時，重設 index 與作答狀態
  useEffect(() => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsSubmitted(false);
  }, [currentCategory, selectedDifficulty, onlyBookmarks]);

  // 當前題目變更時，重設單題作答狀態
  useEffect(() => {
    if (currentQuestion) {
      // 檢查是否曾經回答過這題 (找出最新一筆)
      const pastAnswers = history.filter((h) => h.questionId === currentQuestion.id);
      if (pastAnswers.length > 0) {
        const queryLatest = pastAnswers[pastAnswers.length - 1];
        setSelectedOption(queryLatest.userAnswer);
        setIsSubmitted(true);
      } else {
        setSelectedOption(null);
        setIsSubmitted(false);
      }
    }
  }, [currentQuestion, history]);

  // --- 單題收藏控制 ---
  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => 
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // --- 作答提交機制 ---
  const handleOptionSelect = (option: 'A' | 'B' | 'C' | 'D') => {
    if (isSubmitted) return; // 提交後不能再次點選
    setSelectedOption(option);
  };

  const handleVerifyAnswer = () => {
    if (!currentQuestion || !selectedOption || isSubmitted) return;

    const isCorrect = selectedOption === currentQuestion.correctAnswer;
    const newAnswer: AnswerHistory = {
      questionId: currentQuestion.id,
      userAnswer: selectedOption,
      isCorrect,
      timestamp: new Date().toISOString()
    };

    setHistory((prev) => [...prev, newAnswer]);
    setIsSubmitted(true);

    // 答題完成自動觸發智慧解析 (若尚未獲取過，流暢提升使用者體驗)
    if (!aiExplanations[currentQuestion.id]) {
      fetchAIExplanation(currentQuestion, selectedOption);
    }
  };

  // --- 請求 AI 智慧解析 ---
  const fetchAIExplanation = async (question: Question, uAnswer: 'A' | 'B' | 'C' | 'D' | null) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category: question.category,
          question: question.question,
          options: question.options,
          correctAnswer: question.correctAnswer,
          userAnswer: uAnswer,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.details || "呼叫後端 AI 模組時發生錯誤。");
      }

      const data: LLMExplanation = await response.json();
      setAiExplanations((prev) => ({
        ...prev,
        [question.id]: data,
      }));
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "解題伺服器回應異常，請確保您已新增 GEMINI_API_KEY。");
    } finally {
      setAiLoading(false);
    }
  };

  // --- 重設作答紀錄 ---
  const handleResetProgress = () => {
    if (window.confirm("確定要重置您的所有作答進度嗎？此操作無法還原。")) {
      setHistory([]);
      setAiExplanations({});
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsSubmitted(false);
    }
  };

  // 取得最新一筆作答摘要
  const lastAttempt = useMemo(() => {
    if (history.length === 0) return null;
    return history[history.length - 1];
  }, [history]);

  // 進度百分比計算
  const progressPercent = useMemo(() => {
    const answeredCount = new Set(history.map(item => item.questionId)).size;
    return Math.round((answeredCount / IPAS_QUESTIONS.length) * 100);
  }, [history]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col selection:bg-indigo-100 selection:text-indigo-900 transition-colors duration-200">
      
      {/* 頂部導航列 16/16 - 符合 Bento Grid 設計風格的高雅網格 Header */}
      <header className="h-16 flex items-center justify-between px-4 sm:px-8 bg-white border-b border-slate-200 shrink-0 sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-extrabold shadow-sm shadow-indigo-200 animate-pulse">
            AI
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-800">
              IPAS AI <span className="text-indigo-600">應用規劃師智慧備考系統</span>
            </h1>
            <p className="hidden xs:block text-[10px] text-slate-400 font-medium">Bento Grid 智匯解題工作坊</p>
          </div>
        </div>

        {/* 控制選項與頁籤 */}
        <div className="flex items-center gap-2 sm:gap-6">
          <nav className="flex gap-1 text-sm bg-slate-100 p-1 rounded-xl">
            <button
              id="tab-practice"
              onClick={() => setActiveTab("practice")}
              className={`px-3.5 py-1.5 rounded-lg font-medium transition-all duration-150 flex items-center gap-1.5 text-xs sm:text-sm ${
                activeTab === "practice"
                  ? "bg-white text-indigo-700 shadow-xs font-bold"
                  : "text-slate-600 hover:text-indigo-600 hover:bg-white/50"
              }`}
            >
              <BookOpen size={15} />
              題庫核心
            </button>
            <button
              id="tab-dashboard"
              onClick={() => setActiveTab("dashboard")}
              className={`px-3.5 py-1.5 rounded-lg font-medium transition-all duration-150 flex items-center gap-1.5 text-xs sm:text-sm ${
                activeTab === "dashboard"
                  ? "bg-white text-indigo-700 shadow-xs font-bold"
                  : "text-slate-600 hover:text-indigo-600 hover:bg-white/50"
              }`}
            >
              <TrendingUp size={15} />
              數據指標 / 錯題分析
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-2 text-slate-600 text-xs border-l border-slate-200 pl-4">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
            <span className="font-mono text-slate-500">2026 考季專屬</span>
          </div>
        </div>
      </header>

      {/* 主工作區 (Bento Grid 結構) */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* 歡迎小看板 & 全局設定 - RWD 平滑自適應元件 */}
        <div id="welcome-bar" className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-slate-900 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="relative z-10 space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold backdrop-blur-md text-cyan-300">
              <Sparkles size={12} />
              <span>LLM 驅動 智慧模擬檢定</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">「IPAS AI應用規劃師」多維題庫輔導</h2>
            <p className="text-indigo-200 text-xs sm:text-sm max-w-2xl leading-relaxed">
              整合資策會、各大專院校與台灣歷屆實體鑑定試題。點選任何試題可直接作答，
              並利用預載或雲端 Gemini 模型一鍵生成解題公式、關鍵考點和高分速記口訣。
            </p>
          </div>

          <div className="relative z-10 flex shrink-0 items-center justify-between gap-4 bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/15">
            <div className="text-right">
              <p className="text-[10px] text-indigo-300 uppercase font-mono tracking-wider">下次能力鑑定</p>
              <p className="text-lg font-black text-white">倒數 <span className="text-cyan-400">{daysLeft}</span> 天</p>
              <p className="text-[10px] text-indigo-200">2026/11/14 考期</p>
            </div>
            <div className="h-10 w-[1px] bg-white/20"></div>
            <div>
              <button 
                id="btn-reset-all"
                onClick={handleResetProgress}
                className="px-3.5 py-2 hover:bg-red-500 hover:text-white bg-slate-950/40 text-rose-300 font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-all border border-rose-500/20 active:scale-95"
                title="清除瀏覽器中的作答及收藏紀錄"
              >
                <RotateCcw size={13} />
                重設歷史進度
              </button>
            </div>
          </div>

          {/* 抽象裝飾背景 */}
          <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl ..."></div>
        </div>

        {/* 依分頁渲染對應的 Bento 佈局 */}
        {activeTab === "dashboard" ? (
          /* ==================== 進度指標分頁 ==================== */
          <ProgressDashboard 
            questions={IPAS_QUESTIONS}
            history={history}
            onSelectCategory={(cat) => {
              setCurrentCategory(cat);
              setActiveTab("practice");
            }}
            onNavigateToQuestion={(qid) => {
              const matchedIndex = filteredQuestions.findIndex((q) => q.id === qid);
              if (matchedIndex !== -1) {
                setCurrentIndex(matchedIndex);
              } else {
                // 如果在目前的篩選條件下找不到，重設篩選條件
                setCurrentCategory("全部領域");
                setOnlyBookmarks(false);
                setSelectedDifficulty("全部難度");
                // 異步找到在未篩選陣列中的 index
                setTimeout(() => {
                  const idxInAll = IPAS_QUESTIONS.findIndex((q) => q.id === qid);
                  if (idxInAll !== -1) {
                    setCurrentIndex(idxInAll);
                  }
                }, 50);
              }
              setActiveTab("practice");
            }}
          />
        ) : (
          /* ==================== 題庫練習 Bento 主網格 ==================== */
          <div className="grid grid-cols-12 gap-6 items-start">
            
            {/* 1. Bento 欄：左側篩選與快速跳轉 (3/12) */}
            <div className="col-span-12 lg:col-span-3 space-y-6">
              
              {/* 卡片：進度統計 Bento */}
              <div id="bento-quick-progress" className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between transition-all duration-200 hover:shadow-md">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">當前覆蓋進度</h3>
                    <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">加強中</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span id="progress-percent" className="text-4xl font-black text-indigo-600">{progressPercent}%</span>
                    <span className="text-xs text-slate-400">/ 已練習</span>
                  </div>
                  
                  {/* 進度條 */}
                  <div className="w-full bg-slate-100 h-2.5 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full transition-all duration-500 rounded-full" 
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
                
                <p className="text-[11px] text-slate-400 mt-4 leading-relaxed">
                  本系統包含 {IPAS_QUESTIONS.length} 道高頻經典題，您已挑戰了不重複的 {new Set(history.map(item => item.questionId)).size} 道題目。
                </p>
              </div>

              {/* 卡片：條件篩選器 Bento */}
              <div id="bento-filters" className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 hover:shadow-md transition-shadow">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
                  <span>高頻題庫篩選</span>
                  <BookOpen size={13} className="text-indigo-500" />
                </h3>

                {/* 科目領域下拉 */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">學科向度</label>
                  <select
                    id="select-category"
                    value={currentCategory}
                    onChange={(e) => {
                      setCurrentCategory(e.target.value);
                      setCurrentIndex(0);
                    }}
                    className="w-full p-2 text-xs font-medium rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 focus:border-indigo-500 focus:outline-none transition-colors"
                  >
                    {CATEGORIES.map((cat, i) => (
                      <option key={i} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* 難度篩選 */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">難度等級</label>
                  <div className="grid grid-cols-4 gap-1">
                    {["全部難度", "易", "中", "難"].map((diff, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedDifficulty(diff)}
                        className={`py-1 text-[11px] rounded-lg font-medium transition-all ${
                          selectedDifficulty === diff
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "bg-slate-50 border border-slate-100 hover:bg-slate-150 text-slate-600"
                        }`}
                      >
                        {diff === "全部難度" ? "全部" : diff}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 僅看收藏 */}
                <button
                  id="btn-toggle-bookmark-only"
                  onClick={() => setOnlyBookmarks(!onlyBookmarks)}
                  className={`w-full py-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    onlyBookmarks
                      ? "bg-amber-500 text-white border-amber-600 shadow-xs"
                      : "bg-amber-50/40 text-amber-600 border-amber-200/60 hover:bg-amber-50"
                  }`}
                >
                  <Heart size={14} fill={onlyBookmarks ? "white" : "none"} />
                  {onlyBookmarks ? "篩選中：僅限我的收藏" : "只看已收藏題目"}
                </button>
              </div>

              {/* 卡片：快速切換與題號清單 Bento */}
              <div id="bento-navigation-tree" className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-400 tracking-widest uppercase">題目跳轉</h3>
                  <span className="text-[10px] text-slate-400">共 {filteredQuestions.length} 題</span>
                </div>

                {filteredQuestions.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">無符合該條件的試題</p>
                ) : (
                  <div className="grid grid-cols-5 gap-1.5 max-h-40 overflow-y-auto pr-1">
                    {filteredQuestions.map((q, idx) => {
                      // 檢查本題作答歷史
                      const correctHistory = history.filter((h) => h.questionId === q.id);
                      let btnBg = "bg-slate-50 border border-slate-200 text-slate-500 hover:bg-slate-100";
                      
                      if (correctHistory.length > 0) {
                        const isLastCorrect = correctHistory[correctHistory.length - 1].isCorrect;
                        btnBg = isLastCorrect 
                          ? "bg-emerald-500 text-white shadow-xs border border-emerald-600"
                          : "bg-rose-500 text-white shadow-xs border border-rose-600";
                      }

                      // 加重當前題目
                      if (idx === currentIndex) {
                        btnBg = "ring-3 ring-indigo-500 ring-offset-2 " + (correctHistory.length > 0 ? btnBg : "bg-indigo-600 text-white font-bold border-indigo-700 shadow-md");
                      }

                      return (
                        <button
                          key={q.id}
                          onClick={() => {
                            setCurrentIndex(idx);
                          }}
                          className={`aspect-square rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center p-1 relative ${btnBg}`}
                          title={`[${q.difficulty}] ${q.question}`}
                        >
                          {idx + 1}
                          {bookmarks.includes(q.id) && (
                            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-amber-400 rounded-full"></span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                    答對
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
                    答錯
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-slate-200 inline-block" />
                    未答
                  </span>
                </div>
              </div>

            </div>

            {/* 2. Bento 欄：中間核心答題區 (5/12) */}
            <div className="col-span-12 lg:col-span-6 space-y-6">
              
              {currentQuestion ? (
                <div id="bento-question-container" className="bg-white rounded-3xl border-2 border-slate-200/80 shadow-sm hover:shadow-md p-6 sm:p-8 flex flex-col min-h-[500px]">
                  
                  {/* 考題資訊 Header */}
                  <div className="flex justify-between items-center mb-6 gap-2 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-[11px] font-bold rounded-lg border border-indigo-100 font-mono text-center">
                        Q-ID: {currentQuestion.id}
                      </span>
                      <span className="hidden sm:inline text-xs text-slate-400">
                        {currentQuestion.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-[10px] sm:text-xs rounded-md font-bold ${
                        currentQuestion.difficulty === '難' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                        currentQuestion.difficulty === '中' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                        'bg-emerald-50 text-emerald-600 border border-emerald-100'
                      }`}>
                        難度: {currentQuestion.difficulty}
                      </span>
                      
                      {/* 收藏按鈕 */}
                      <button
                        onClick={() => toggleBookmark(currentQuestion.id)}
                        className={`p-1.5 rounded-lg border transition-all ${
                          bookmarks.includes(currentQuestion.id)
                            ? "bg-amber-50 border-amber-300 text-amber-500"
                            : "bg-slate-50 border-slate-200 text-slate-400 hover:text-amber-500 hover:bg-amber-50/50"
                        }`}
                        title="將此試題加入收藏本"
                      >
                        <Heart size={15} fill={bookmarks.includes(currentQuestion.id) ? "currentColor" : "none"} />
                      </button>
                    </div>
                  </div>

                  {/* 題目主旨敘述 */}
                  <div className="space-y-4 mb-6">
                    <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider block">QUESTION STATEMENTS</span>
                    <h2 className="text-base sm:text-lg font-semibold leading-relaxed text-slate-800">
                      {currentQuestion.question}
                    </h2>
                  </div>

                  {/* 四個大選項 (A, B, C, D) */}
                  <div className="space-y-3 my-6">
                    {Object.entries(currentQuestion.options).map(([key, value]) => {
                      const isSelected = selectedOption === key;
                      const isCorrectAnswer = currentQuestion.correctAnswer === key;
                      
                      // 計算各選項底色與外框 (作答前後不同)
                      let optionStyle = "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30 text-slate-700";
                      let letterStyle = "bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600";

                      if (isSubmitted) {
                        if (isCorrectAnswer) {
                          // 正確答案永遠變綠
                          optionStyle = "border-emerald-500 bg-emerald-50/60 text-emerald-900 font-semibold";
                          letterStyle = "bg-emerald-600 text-white";
                        } else if (isSelected) {
                          // 答錯那項變紅
                          optionStyle = "border-rose-500 bg-rose-50/60 text-rose-900";
                          letterStyle = "bg-rose-600 text-white";
                        } else {
                          // 其他選項變淡半透明
                          optionStyle = "border-slate-100 bg-slate-50/30 text-slate-400 opacity-60";
                          letterStyle = "bg-slate-150 text-slate-400";
                        }
                      } else {
                        // 尚未提交時，點選那一項亮起
                        if (isSelected) {
                          optionStyle = "border-2 border-indigo-500 bg-indigo-50 text-indigo-900 font-medium scale-[1.01]";
                          letterStyle = "bg-indigo-600 text-white";
                        }
                      }

                      return (
                        <button
                          key={key}
                          disabled={isSubmitted}
                          onClick={() => handleOptionSelect(key as 'A' | 'B' | 'C' | 'D')}
                          className={`w-full text-left p-4 rounded-xl border group flex items-start gap-4 transition-all duration-150 active:scale-[0.99] ${optionStyle}`}
                        >
                          <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm shrink-0 transition-all ${letterStyle}`}>
                            {key}
                          </span>
                          <span className="pt-1.5 text-xs sm:text-sm line-clamp-3 leading-relaxed">
                            {value}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* 驗證提示文字 */}
                  {isSubmitted && (
                    <div className={`p-4 rounded-xl mb-6 flex items-start gap-3 border ${
                      selectedOption === currentQuestion.correctAnswer 
                        ? "bg-emerald-50/50 border-emerald-200 text-emerald-800"
                        : "bg-rose-50/50 border-rose-200 text-rose-800"
                    }`}>
                      <div className="pt-0.5">
                        {selectedOption === currentQuestion.correctAnswer ? (
                          <div className="p-1 bg-emerald-500 text-white rounded-full">
                            <Check size={14} />
                          </div>
                        ) : (
                          <div className="p-1 bg-rose-500 text-white rounded-full">
                            <X size={14} />
                          </div>
                        )}
                      </div>
                      <div className="text-xs space-y-1">
                        <p className="font-bold">
                          {selectedOption === currentQuestion.correctAnswer 
                            ? "回答正確！太棒了，繼續保持穩居高分線。" 
                            : `回答錯誤。正確解答為 (${currentQuestion.correctAnswer})。`}
                        </p>
                        <p className="opacity-80">
                          右側 AI 思路詳解區已解鎖，提供精準學術背景、考題拆解、重點概念與高敏度高分口訣！
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 下方控制按鈕列 */}
                  <div className="mt-auto pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                        disabled={currentIndex === 0}
                        className="p-2 border border-slate-200 hover:bg-slate-100 rounded-xl disabled:opacity-40 disabled:hover:bg-transparent transition-all"
                        title="前一題"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        onClick={() => setCurrentIndex((prev) => Math.min(filteredQuestions.length - 1, prev + 1))}
                        disabled={currentIndex === filteredQuestions.length - 1}
                        className="p-2 border border-slate-200 hover:bg-slate-100 rounded-xl disabled:opacity-40 disabled:hover:bg-transparent transition-all"
                        title="下一題"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => fetchAIExplanation(currentQuestion, selectedOption)}
                        className="px-3.5 py-2 hover:bg-indigo-50 border border-indigo-200 hover:text-indigo-700 bg-white text-indigo-600 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
                        title="免答題，直接取得 AI 思路分析"
                      >
                        <Brain size={13} className="text-indigo-500" />
                        解鎖智慧解析
                      </button>

                      {!isSubmitted ? (
                        <button
                          disabled={!selectedOption}
                          onClick={handleVerifyAnswer}
                          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-indigo-100 disabled:opacity-40 disabled:shadow-none transition-all active:scale-95"
                        >
                          確認提交作答
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            if (currentIndex < filteredQuestions.length - 1) {
                              setCurrentIndex((p) => p + 1);
                            } else {
                              alert("已到本輪考題最末頁，可至左側或分類重新挑題。");
                            }
                          }}
                          className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md shadow-emerald-100 transition-all active:scale-95"
                        >
                          前進下一題
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 flex flex-col items-center justify-center min-h-[400px]">
                  <AlertCircle size={48} className="text-slate-350 mb-3" />
                  <p className="text-sm font-semibold">此學科領域下目前沒有您要搜集的題目資訊。</p>
                  <p className="text-xs text-slate-400 mt-2">請更換您的學科、難度，或者重設收藏篩選器。</p>
                  <button 
                    onClick={() => {
                      setCurrentCategory("全部領域");
                      setSelectedDifficulty("全部難度");
                      setOnlyBookmarks(false);
                    }}
                    className="mt-6 px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl"
                  >
                    重設所有篩選器
                  </button>
                </div>
              )}

              {/* Bento 欄：下方輔助最近作答行為 (1 row) */}
              <div id="bento-footer-history" className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-55 rounded-xl border border-slate-100">
                    <History size={16} className="text-indigo-600" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">最近一次練習摘要</h4>
                    <p className="text-xs font-semibold text-slate-700">
                      {lastAttempt ? (
                        <>
                          大約在 {new Date(lastAttempt.timestamp).toLocaleTimeString("zh-TW", { hour: '2-digit', minute: '2-digit' })} 作答於：{IPAS_QUESTIONS.find(q=>q.id===lastAttempt.questionId)?.category || "綜合難題"}
                        </>
                      ) : (
                        "您尚未開始作答，開始作答後統計將儲存於此。"
                      )}
                    </p>
                  </div>
                </div>
                {lastAttempt && (
                  <span className={`text-[10px] px-2.5 py-1 rounded-md font-bold ${
                    lastAttempt.isCorrect 
                      ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                      : 'bg-rose-50 text-rose-600 border border-rose-100'
                  }`}>
                    {lastAttempt.isCorrect ? "回答正確" : "回答錯誤"}
                  </span>
                )}
              </div>

            </div>

            {/* 3. Bento 欄：右側 AI 智慧解題思維導向看板 (4/12) */}
            <div className="col-span-12 lg:col-span-3">
              
              {currentQuestion && (
                <div 
                  id="bento-ai-panel" 
                  className="bg-zinc-950 text-zinc-100 rounded-3xl p-6 flex flex-col relative overflow-hidden min-h-[500px] border border-zinc-900 shadow-xl"
                >
                  
                  {/* AI 品牌標頭 */}
                  <div className="flex items-center justify-between mb-6 z-10 border-b border-zinc-800 pb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-cyan-400 rounded-xl flex items-center justify-center text-zinc-950 font-black animate-spin-slow">
                        ✨
                      </div>
                      <div>
                        <h3 className="font-bold text-sm tracking-wide text-zinc-100">AI 思路詳解</h3>
                        <p className="text-[9px] text-zinc-400 font-mono">Gemini 3.5 Engine 精準輔導</p>
                      </div>
                    </div>
                    {/* 一個高雅的水深藍色狀態標示 */}
                    <span className="text-[9px] font-mono tracking-widest text-cyan-400 uppercase">
                      Analysis
                    </span>
                  </div>

                  {/* AI 內容展現 */}
                  <div className="space-y-5 text-xs sm:text-xs leading-relaxed text-zinc-300 z-10 flex-1 overflow-y-auto max-h-[560px] pr-1">
                    
                    {aiLoading ? (
                      <div className="flex flex-col items-center justify-center py-16 space-y-3">
                        <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin"></div>
                        <p className="text-[11px] text-zinc-400 animate-pulse text-center">
                          AI 智能正在剖析背景學理外加選項比對...<br />
                          <span className="text-[9px] text-zinc-500">(這通常需要 2 到 4 秒鐘)</span>
                        </p>
                      </div>
                    ) : aiError ? (
                      <div className="p-4 bg-rose-950/40 border border-rose-900 rounded-xl text-rose-300 space-y-2">
                        <div className="flex items-center gap-1.5 font-bold">
                          <AlertCircle size={14} className="text-rose-400 shrink-0" />
                          <span>AI 解析解鎖受阻</span>
                        </div>
                        <p className="text-[11px] leading-relaxed opacity-90">
                          {aiError}
                        </p>
                        <p className="text-[10px] text-zinc-400">
                          您也可以透過右下角 Settings -&gt; Secrets 並設定您的 <code className="text-rose-200">GEMINI_API_KEY</code>，即刻接通全球頂級大規模模型服務。
                        </p>
                      </div>
                    ) : aiExplanations[currentQuestion.id] ? (
                      // 成功拿到 AI 解析
                      <div className="space-y-5 transition-all duration-300">
                        {/* 1. 背景分析 */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">考點背景分析</span>
                          <div className="text-zinc-200 leading-relaxed font-sans pr-1">
                            {aiExplanations[currentQuestion.id].explanation}
                          </div>
                        </div>

                        {/* 2. 各選項詳盡分析 */}
                        <div className="space-y-2 border-t border-zinc-800 pt-4">
                          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">選項深度辨析</span>
                          <div className="space-y-2">
                            {aiExplanations[currentQuestion.id].optionsAnalysis?.map((op, i) => (
                              <div key={i} className="bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800/40 leading-relaxed">
                                <div className="flex items-center gap-1.5 mb-1 text-[11px] font-bold">
                                  <span className={`w-4 h-4 rounded-sm flex items-center justify-center text-[10px] ${
                                    op.isCorrect ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/10 text-rose-300"
                                  }`}>
                                    {op.option}
                                  </span>
                                  <span className={op.isCorrect ? "text-emerald-400" : "text-zinc-400"}>
                                    {op.isCorrect ? "正確選項" : "錯誤原因"}
                                  </span>
                                </div>
                                <p className="text-[11px] text-zinc-300 pr-1">{op.reason}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 3. 必考重點筆記 (Bento 裝飾框) */}
                        <div className="bg-indigo-950/60 border border-indigo-900 rounded-xl p-3.5 space-y-2 text-[11px] text-indigo-100">
                          <strong className="block text-cyan-400 text-xs font-bold flex items-center gap-1">
                            <Sparkles size={12} />
                            考點必背重點：
                          </strong>
                          <ul className="list-disc list-inside space-y-1 text-zinc-300">
                            {aiExplanations[currentQuestion.id].keyNotes?.map((note, idx) => (
                              <li key={idx} className="leading-relaxed list-none pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-cyan-400">
                                {note}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* 4. 高分速記口訣 */}
                        <div className="border-t border-zinc-800 pt-4">
                          <div className="p-3 bg-gradient-to-br from-indigo-950/20 to-cyan-950/20 text-cyan-300 border border-cyan-950/50 rounded-xl relative overflow-hidden text-[11px]">
                            <strong className="block text-zinc-200 mb-1 font-bold">提分秘訣 / 秒殺口訣：</strong>
                            <p className="italic font-medium leading-normal">
                              「{aiExplanations[currentQuestion.id].examTips}」
                            </p>
                          </div>
                        </div>

                      </div>
                    ) : (
                      // 尚未獲取解析之提示
                      <div className="text-center py-16 space-y-4 px-2">
                        <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 mx-auto">
                          💡
                        </div>
                        <div className="space-y-1">
                          <p className="font-semibold text-zinc-200">智慧解答尚未解鎖</p>
                          <p className="text-zinc-400 text-[11px] leading-relaxed">
                            這道試題是考取 IPAS 證書的核心內容。請由左側點擊作答，
                            或隨時點選右方的「解鎖智慧解析」按鈕，由 LLM 大智慧自動生成思路細節和精華摘要。
                          </p>
                        </div>
                        <button
                          onClick={() => fetchAIExplanation(currentQuestion, selectedOption)}
                          className="mt-4 px-4 py-2 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-600 hover:to-indigo-700 text-zinc-950 font-extrabold text-[11px] rounded-xl tracking-wider uppercase transition-all shadow-lg shadow-cyan-500/15 duration-200 active:scale-95 flex items-center gap-1.5 mx-auto text-white"
                        >
                          <Brain size={12} />
                          一鍵剖析本題思路
                        </button>
                      </div>
                    )}

                  </div>

                  {/* 靜態底部裝飾 bar */}
                  <div className="mt-auto pt-4 border-t border-zinc-900 relative z-10 flex flex-col gap-2">
                    <span className="text-[9px] text-zinc-500 uppercase tracking-wider">重點筆記自動生成中</span>
                    <div className="grid grid-cols-4 gap-1.5">
                      <div className={`h-1.5 rounded-full ${aiExplanations[currentQuestion.id] ? 'bg-cyan-500' : 'bg-zinc-800'} transition-colors`}></div>
                      <div className={`h-1.5 rounded-full ${aiExplanations[currentQuestion.id] ? 'bg-cyan-500 animate-pulse' : 'bg-zinc-800'} transition-colors`}></div>
                      <div className={`h-1.5 rounded-full ${aiExplanations[currentQuestion.id] ? 'bg-cyan-500' : 'bg-zinc-800'}`}></div>
                      <div className="h-1.5 rounded-full bg-zinc-800"></div>
                    </div>
                  </div>

                  {/* 多維藍色發光微粒裝飾 */}
                  <div className="absolute -bottom-16 -right-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl"></div>
                  <div className="absolute -top-16 -left-16 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl"></div>
                </div>
              )}

            </div>

          </div>
        )}

      </main>

      {/* 底部功能與系統状态 - 配合 Bento 氛圍 */}
      <footer className="mt-auto h-12 bg-white border-t border-slate-200 px-4 sm:px-8 flex flex-col xs:flex-row items-center justify-between shrink-0 gap-2 text-[10px] text-slate-400 font-medium py-2 sm:py-0">
        <div className="flex gap-4">
          <span className="uppercase tracking-tighter">系統狀態: 運作正常</span>
          <span>•</span>
          <span className="uppercase tracking-tighter">AI 引擎: Gemini 3.5 Flash</span>
        </div>
        <div className="tracking-tight text-center sm:text-right">
          © 2026 IPAS AI PLANNING WORKSPACE. BENTO DESIGN INTERACTIVE Pro.
        </div>
      </footer>
    </div>
  );
}
