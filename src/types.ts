export interface Question {
  id: string;
  category: string;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  difficulty: '易' | '中' | '難';
  source: string;
}

export interface AnswerHistory {
  questionId: string;
  userAnswer: 'A' | 'B' | 'C' | 'D';
  isCorrect: boolean;
  timestamp: string;
}

export interface UserProgress {
  history: AnswerHistory[];
  bookmarks: string[];
}

export interface LLMExplanation {
  explanation: string;
  optionsAnalysis: {
    option: string;
    isCorrect: boolean;
    reason: string;
  }[];
  keyNotes: string[];
  examTips: string;
}
