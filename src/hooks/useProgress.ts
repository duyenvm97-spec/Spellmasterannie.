import { useState, useEffect, useCallback } from 'react';
import { UserProgress } from '../types';

const STORAGE_KEY = 'spellmaster_progress';

const INITIAL_PROGRESS: UserProgress = {
  totalScore: 0,
  accuracy: 0,
  wordsLearned: [],
  wordsIncorrect: {},
  pronunciationScores: {},
  streak: 0,
  lastPracticeDate: null,
};

export function useProgress() {
  const [progress, setProgress] = useState<UserProgress>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : INITIAL_PROGRESS;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  const updateProgress = useCallback((wordId: string, isCorrect: boolean, score: number = 0, isPronunciation: boolean = false) => {
    setProgress(prev => {
      const newWordsLearned = isCorrect && !prev.wordsLearned.includes(wordId) 
        ? [...prev.wordsLearned, wordId] 
        : prev.wordsLearned;

      const newWordsIncorrect = { ...prev.wordsIncorrect };
      if (!isCorrect) {
        newWordsIncorrect[wordId] = (newWordsIncorrect[wordId] || 0) + 1;
      }

      const newPronunciationScores = { ...prev.pronunciationScores };
      if (isPronunciation) {
        newPronunciationScores[wordId] = Math.max(newPronunciationScores[wordId] || 0, score);
      }

      // Calculate accuracy
      const totalAttempts = Object.values(newWordsIncorrect).reduce((a: number, b: number) => a + b, 0) + newWordsLearned.length;
      const accuracy = totalAttempts > 0 ? Math.round((newWordsLearned.length / totalAttempts) * 100) : 0;

      // Streak logic
      const today = new Date().toISOString().split('T')[0];
      let newStreak = prev.streak;
      if (prev.lastPracticeDate !== today) {
        if (prev.lastPracticeDate === new Date(Date.now() - 86400000).toISOString().split('T')[0]) {
          newStreak += 1;
        } else {
          newStreak = 1;
        }
      }

      return {
        ...prev,
        totalScore: prev.totalScore + (isCorrect ? 10 : 0) + (isPronunciation ? Math.floor(score / 10) : 0),
        wordsLearned: newWordsLearned,
        wordsIncorrect: newWordsIncorrect,
        pronunciationScores: newPronunciationScores,
        accuracy,
        streak: newStreak,
        lastPracticeDate: today,
      };
    });
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(INITIAL_PROGRESS);
  }, []);

  return { progress, updateProgress, resetProgress };
}
