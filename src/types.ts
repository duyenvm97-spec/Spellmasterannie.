export interface Word {
  id: string;
  text: string;
  ipa: string;
  meaning: string;
}

export interface Topic {
  id: string;
  name: string;
  icon: string;
  color: string;
  words: Word[];
}

export interface UserProgress {
  totalScore: number;
  accuracy: number;
  wordsLearned: string[]; // IDs
  wordsIncorrect: Record<string, number>; // ID -> count
  pronunciationScores: Record<string, number>; // ID -> best score
  streak: number;
  lastPracticeDate: string | null;
}

export type PracticeMode = 'dictation' | 'pronunciation' | 'quiz';
