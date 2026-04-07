/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  BookOpen, 
  Mic, 
  Keyboard, 
  ListChecks, 
  ChevronLeft, 
  Play, 
  RotateCcw, 
  CheckCircle2, 
  XCircle,
  Star,
  Flame,
  BarChart3,
  Settings2
} from 'lucide-react';
import { TOPICS } from './data';
import { Topic, Word, PracticeMode, UserProgress } from './types';
import { useSpeech } from './hooks/useSpeech';
import { useProgress } from './hooks/useProgress';

// --- Components ---

const Confetti = () => (
  <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
    {[...Array(20)].map((_, i) => (
      <motion.div
        key={i}
        initial={{ y: 0, x: 0, opacity: 1, scale: 1 }}
        animate={{ 
          y: [0, -200, 400], 
          x: [0, (Math.random() - 0.5) * 400, (Math.random() - 0.5) * 600],
          opacity: [1, 1, 0],
          rotate: [0, 360],
          scale: [1, 1.5, 0.5]
        }}
        transition={{ duration: 2, ease: "easeOut" }}
        className="absolute text-3xl"
      >
        {['🎉', '✨', '🌟', '⭐', '🎈'][Math.floor(Math.random() * 5)]}
      </motion.div>
    ))}
  </div>
);

export default function App() {
  const [view, setView] = useState<'home' | 'topic' | 'practice' | 'dashboard'>('home');
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [mode, setMode] = useState<PracticeMode>('dictation');
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'hint', message: string } | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [quizOptions, setQuizOptions] = useState<string[]>([]);

  const { speak, startListening, isListening, transcript, setTranscript, error: speechError } = useSpeech();
  const { progress, updateProgress, resetProgress } = useProgress();

  const currentWord = selectedTopic?.words[currentWordIndex];

  // --- Logic ---

  const handleTopicSelect = (topic: Topic) => {
    setSelectedTopic(topic);
    setView('topic');
  };

  const startPractice = (practiceMode: PracticeMode) => {
    setMode(practiceMode);
    setCurrentWordIndex(0);
    setAttempts(0);
    setFeedback(null);
    setInputValue('');
    setView('practice');
    if (practiceMode === 'quiz') {
      generateQuizOptions(selectedTopic!.words[0]);
    }
  };

  const generateQuizOptions = (word: Word) => {
    const options = [word.text];
    const alphabet = 'abcdefghijklmnopqrstuvwxyz';
    
    // Generate 3 fake options
    while (options.length < 4) {
      let fake = word.text;
      const randIdx = Math.floor(Math.random() * fake.length);
      const randChar = alphabet[Math.floor(Math.random() * alphabet.length)];
      
      // Simple mutations: replace, double, or remove a char
      const mutation = Math.random();
      if (mutation < 0.33) {
        fake = fake.substring(0, randIdx) + randChar + fake.substring(randIdx + 1);
      } else if (mutation < 0.66) {
        fake = fake.substring(0, randIdx) + fake[randIdx] + fake.substring(randIdx);
      } else {
        fake = fake.substring(0, randIdx) + fake.substring(randIdx + 1);
      }

      if (fake !== word.text && !options.includes(fake) && fake.length > 2) {
        options.push(fake);
      }
    }
    setQuizOptions(options.sort(() => Math.random() - 0.5));
  };

  const checkSpelling = () => {
    if (!currentWord) return;
    const isCorrect = inputValue.trim().toLowerCase() === currentWord.text.toLowerCase();
    
    if (isCorrect) {
      handleSuccess();
    } else {
      handleFailure();
    }
  };

  const handleSuccess = () => {
    setShowConfetti(true);
    setFeedback({ type: 'success', message: 'Great job! 🎉' });
    updateProgress(currentWord!.id, true);
    setTimeout(() => {
      setShowConfetti(false);
      nextWord();
    }, 1500);
  };

  const handleFailure = () => {
    const newAttempts = attempts + 1;
    setAttempts(newAttempts);
    
    if (newAttempts >= 3) {
      setFeedback({ type: 'hint', message: `The correct spelling is: ${currentWord!.text}` });
      updateProgress(currentWord!.id, false);
    } else {
      setFeedback({ type: 'error', message: 'Try again! You can do it! 💪' });
    }
  };

  const nextWord = () => {
    if (!selectedTopic) return;
    const nextIndex = currentWordIndex + 1;
    if (nextIndex < selectedTopic.words.length) {
      setCurrentWordIndex(nextIndex);
      setInputValue('');
      setFeedback(null);
      setAttempts(0);
      if (mode === 'quiz') {
        generateQuizOptions(selectedTopic.words[nextIndex]);
      }
    } else {
      setFeedback({ type: 'success', message: 'Topic Completed! Amazing! 🏆' });
      setTimeout(() => setView('topic'), 2000);
    }
  };

  useEffect(() => {
    if (mode === 'pronunciation' && transcript) {
      const score = calculatePronunciationScore(transcript, currentWord!.text);
      updateProgress(currentWord!.id, score > 80, score, true);
      
      if (score > 80) {
        handleSuccess();
      } else {
        setFeedback({ 
          type: 'error', 
          message: `Score: ${score}/100. Try to say "${currentWord!.text}" more clearly!` 
        });
      }
      setTranscript('');
    }
  }, [transcript, mode]);

  const calculatePronunciationScore = (input: string, target: string) => {
    if (input.includes(target.toLowerCase())) return 100;
    // Simple fuzzy match for kids
    const common = input.split('').filter(char => target.toLowerCase().includes(char)).length;
    return Math.min(100, Math.round((common / target.length) * 100));
  };

  // --- Views ---

  const HomeView = () => (
    <div className="max-w-4xl mx-auto p-6">
      <header className="text-center mb-12">
        <motion.h1 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-6xl font-kids text-blue-600 mb-4 drop-shadow-sm"
        >
          Spellmaster
        </motion.h1>
        <p className="text-slate-500 text-lg">Ready to become a spelling champion?</p>
        
        <div className="flex justify-center gap-6 mt-8">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-blue-100 flex items-center gap-3">
            <Flame className="text-orange-500 w-8 h-8" />
            <div className="text-left">
              <p className="text-xs text-slate-400 uppercase font-bold">Streak</p>
              <p className="text-xl font-bold">{progress.streak} Days</p>
            </div>
          </div>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-blue-100 flex items-center gap-3">
            <Star className="text-yellow-400 w-8 h-8" />
            <div className="text-left">
              <p className="text-xs text-slate-400 uppercase font-bold">Total Stars</p>
              <p className="text-xl font-bold">{progress.totalScore}</p>
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {Object.keys(progress.wordsIncorrect).length > 0 && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              const mistakeWords = Object.keys(progress.wordsIncorrect).map(id => 
                TOPICS.flatMap(t => t.words).find(w => w.id === id)
              ).filter(Boolean) as Word[];
              
              handleTopicSelect({
                id: 'mistakes',
                name: 'Review',
                icon: '🧐',
                color: 'bg-red-500',
                words: mistakeWords
              });
            }}
            className="bg-red-500 p-6 rounded-3xl text-white shadow-lg kid-button flex flex-col items-center gap-3 aspect-square justify-center"
          >
            <span className="text-5xl">🧐</span>
            <span className="font-bold text-lg">Review</span>
          </motion.button>
        )}
        {TOPICS.map((topic) => (
          <motion.button
            key={topic.id}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleTopicSelect(topic)}
            className={`${topic.color} p-6 rounded-3xl text-white shadow-lg kid-button flex flex-col items-center gap-3 aspect-square justify-center`}
          >
            <span className="text-5xl">{topic.icon}</span>
            <span className="font-bold text-lg">{topic.name}</span>
          </motion.button>
        ))}
      </div>

      <div className="mt-12 flex justify-center">
        <button 
          onClick={() => setView('dashboard')}
          className="bg-white text-blue-600 px-8 py-4 rounded-2xl font-bold shadow-sm border-2 border-blue-100 flex items-center gap-2 hover:bg-blue-50 transition-colors"
        >
          <BarChart3 /> View My Progress
        </button>
      </div>
    </div>
  );

  const TopicView = () => (
    <div className="max-w-4xl mx-auto p-6">
      <button 
        onClick={() => setView('home')}
        className="mb-8 flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors font-bold"
      >
        <ChevronLeft /> Back to Topics
      </button>

      <div className="bg-white rounded-3xl p-8 shadow-xl border-4 border-blue-100">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <span className="text-6xl">{selectedTopic?.icon}</span>
            <div>
              <h2 className="text-4xl font-kids text-slate-800">{selectedTopic?.name}</h2>
              <p className="text-slate-500">{selectedTopic?.words.length} words to practice</p>
            </div>
          </div>
          <button 
            onClick={() => {
              if (selectedTopic) {
                const shuffled = [...selectedTopic.words].sort(() => Math.random() - 0.5);
                setSelectedTopic({ ...selectedTopic, words: shuffled });
              }
            }}
            className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl font-bold border border-blue-100 hover:bg-blue-100 transition-colors flex items-center gap-2"
          >
            <RotateCcw size={18} /> Shuffle Words
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button 
            onClick={() => startPractice('dictation')}
            className="bg-orange-100 p-8 rounded-2xl flex flex-col items-center gap-4 hover:bg-orange-200 transition-colors group"
          >
            <div className="bg-orange-400 p-4 rounded-full text-white group-hover:scale-110 transition-transform">
              <Keyboard size={32} />
            </div>
            <div className="text-center">
              <h3 className="font-bold text-xl text-orange-800">Listen & Spell</h3>
              <p className="text-sm text-orange-600">Type what you hear</p>
            </div>
          </button>

          <button 
            onClick={() => startPractice('pronunciation')}
            className="bg-green-100 p-8 rounded-2xl flex flex-col items-center gap-4 hover:bg-green-200 transition-colors group"
          >
            <div className="bg-green-400 p-4 rounded-full text-white group-hover:scale-110 transition-transform">
              <Mic size={32} />
            </div>
            <div className="text-center">
              <h3 className="font-bold text-xl text-green-800">Pronounce</h3>
              <p className="text-sm text-green-600">Speak into the mic</p>
            </div>
          </button>

          <button 
            onClick={() => startPractice('quiz')}
            className="bg-purple-100 p-8 rounded-2xl flex flex-col items-center gap-4 hover:bg-purple-200 transition-colors group"
          >
            <div className="bg-purple-400 p-4 rounded-full text-white group-hover:scale-110 transition-transform">
              <ListChecks size={32} />
            </div>
            <div className="text-center">
              <h3 className="font-bold text-xl text-purple-800">Quiz Time</h3>
              <p className="text-sm text-purple-600">Pick the right one</p>
            </div>
          </button>
        </div>

        <div className="mt-12">
          <h3 className="text-xl font-bold mb-4 text-slate-700">Word List</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {selectedTopic?.words.map(w => (
              <div key={w.id} className="bg-slate-50 p-3 rounded-xl flex items-center justify-between group">
                <span className="font-medium">{w.text}</span>
                <button onClick={() => speak(w.text)} className="text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Play size={16} fill="currentColor" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const PracticeView = () => {
    if (!currentWord) return null;

    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <button 
            onClick={() => setView('topic')}
            className="flex items-center gap-2 text-slate-500 hover:text-blue-600 font-bold"
          >
            <ChevronLeft /> Quit
          </button>
          <div className="bg-white px-4 py-2 rounded-full shadow-sm border border-blue-100 font-bold text-blue-600">
            Word {currentWordIndex + 1} of {selectedTopic?.words.length}
          </div>
        </div>

        <motion.div 
          key={currentWord.id}
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="bg-white rounded-3xl p-10 shadow-xl border-4 border-blue-100 text-center"
        >
          <div className="mb-8">
            <button 
              onClick={() => speak(currentWord.text)}
              className="w-24 h-24 bg-blue-500 rounded-full text-white flex items-center justify-center mx-auto shadow-lg hover:scale-110 active:scale-95 transition-all mb-4"
            >
              <Play size={48} fill="currentColor" />
            </button>
            <p className="text-slate-400 font-medium tracking-widest uppercase text-sm">Click to listen</p>
          </div>

          {mode === 'dictation' && (
            <div className="space-y-6">
              <input 
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && checkSpelling()}
                placeholder="Type the word here..."
                className="w-full text-3xl text-center p-4 border-4 border-blue-100 rounded-2xl focus:border-blue-400 outline-none transition-colors font-kids"
                autoFocus
              />
              <button 
                onClick={checkSpelling}
                className="w-full bg-blue-500 text-white py-4 rounded-2xl text-xl font-bold kid-button"
              >
                Check Spelling
              </button>
            </div>
          )}

          {mode === 'pronunciation' && (
            <div className="space-y-8">
              <div className="flex flex-col items-center gap-4">
                <button 
                  onClick={startListening}
                  disabled={isListening}
                  className={`w-32 h-32 rounded-full flex items-center justify-center transition-all ${
                    isListening ? 'bg-red-500 animate-pulse scale-110' : 'bg-green-500 hover:scale-105'
                  } text-white shadow-lg`}
                >
                  <Mic size={48} />
                </button>
                <p className="text-xl font-bold text-slate-700">
                  {isListening ? 'Listening...' : 'Tap to Record'}
                </p>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl">
                <p className="text-sm text-slate-500 mb-1">Meaning</p>
                <p className="text-2xl font-bold text-blue-600">{currentWord.meaning}</p>
                <p className="text-slate-400 italic">{currentWord.ipa}</p>
              </div>
            </div>
          )}

          {mode === 'quiz' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quizOptions.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setInputValue(option);
                    if (option === currentWord.text) {
                      handleSuccess();
                    } else {
                      handleFailure();
                    }
                  }}
                  className="p-6 text-2xl font-kids bg-slate-50 border-4 border-slate-100 rounded-2xl hover:border-blue-400 hover:bg-blue-50 transition-all text-slate-700"
                >
                  {option}
                </button>
              ))}
            </div>
          )}

          <AnimatePresence>
            {feedback && (
              <motion.div 
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ opacity: 0 }}
                className={`mt-8 p-4 rounded-2xl flex items-center justify-center gap-3 font-bold ${
                  feedback.type === 'success' ? 'bg-green-100 text-green-700' : 
                  feedback.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {feedback.type === 'success' ? <CheckCircle2 /> : <XCircle />}
                {feedback.message}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {showConfetti && <Confetti />}
      </div>
    );
  };

  const DashboardView = () => (
    <div className="max-w-4xl mx-auto p-6">
      <button 
        onClick={() => setView('home')}
        className="mb-8 flex items-center gap-2 text-slate-500 hover:text-blue-600 font-bold"
      >
        <ChevronLeft /> Back Home
      </button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-8 rounded-3xl shadow-lg border-b-8 border-blue-500 text-center">
          <Trophy className="mx-auto text-yellow-400 w-12 h-12 mb-4" />
          <h3 className="text-slate-400 font-bold uppercase text-xs mb-1">Total Score</h3>
          <p className="text-4xl font-bold text-slate-800">{progress.totalScore}</p>
        </div>
        <div className="bg-white p-8 rounded-3xl shadow-lg border-b-8 border-green-500 text-center">
          <CheckCircle2 className="mx-auto text-green-400 w-12 h-12 mb-4" />
          <h3 className="text-slate-400 font-bold uppercase text-xs mb-1">Accuracy</h3>
          <p className="text-4xl font-bold text-slate-800">{progress.accuracy}%</p>
        </div>
        <div className="bg-white p-8 rounded-3xl shadow-lg border-b-8 border-purple-500 text-center">
          <BookOpen className="mx-auto text-purple-400 w-12 h-12 mb-4" />
          <h3 className="text-slate-400 font-bold uppercase text-xs mb-1">Words Learned</h3>
          <p className="text-4xl font-bold text-slate-800">{progress.wordsLearned.length}</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-8 shadow-xl">
        <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <RotateCcw className="text-blue-500" /> Recently Practiced
        </h3>
        <div className="space-y-4">
          {progress.wordsLearned.slice(-5).reverse().map(wordId => {
            const word = TOPICS.flatMap(t => t.words).find(w => w.id === wordId);
            return (
              <div key={wordId} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                <div className="flex items-center gap-4">
                  <div className="bg-green-100 text-green-600 p-2 rounded-full">
                    <CheckCircle2 size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-lg">{word?.text}</p>
                    <p className="text-sm text-slate-500">{word?.meaning}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400 font-bold uppercase">Best Pronunciation</p>
                  <p className="font-bold text-blue-600">{progress.pronunciationScores[wordId] || 0}%</p>
                </div>
              </div>
            );
          })}
          {progress.wordsLearned.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <p>No words learned yet. Start practicing!</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 flex justify-center">
        <button 
          onClick={() => {
            if (confirm('Are you sure you want to reset all your progress?')) {
              resetProgress();
            }
          }}
          className="text-red-400 hover:text-red-600 text-sm font-bold flex items-center gap-1"
        >
          <Settings2 size={16} /> Reset Progress
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pb-20">
      <nav className="bg-white border-b border-blue-100 p-4 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <button onClick={() => setView('home')} className="text-2xl font-kids text-blue-600 flex items-center gap-2">
            <Star fill="currentColor" className="text-yellow-400" /> Spellmaster
          </button>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-blue-50 px-4 py-1 rounded-full border border-blue-100">
              <Flame size={16} className="text-orange-500" />
              <span className="font-bold text-blue-700">{progress.streak}</span>
            </div>
            <button onClick={() => setView('dashboard')} className="p-2 text-slate-500 hover:text-blue-600">
              <BarChart3 />
            </button>
          </div>
        </div>
      </nav>

      <main className="pt-8">
        <AnimatePresence mode="wait">
          {view === 'home' && <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><HomeView /></motion.div>}
          {view === 'topic' && <motion.div key="topic" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><TopicView /></motion.div>}
          {view === 'practice' && <motion.div key="practice" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><PracticeView /></motion.div>}
          {view === 'dashboard' && <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><DashboardView /></motion.div>}
        </AnimatePresence>
      </main>

      {/* Mobile Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-blue-100 p-4 flex justify-around items-center z-40">
        <button onClick={() => setView('home')} className={`flex flex-col items-center gap-1 ${view === 'home' ? 'text-blue-600' : 'text-slate-400'}`}>
          <BookOpen size={24} />
          <span className="text-xs font-bold">Learn</span>
        </button>
        <button onClick={() => setView('dashboard')} className={`flex flex-col items-center gap-1 ${view === 'dashboard' ? 'text-blue-600' : 'text-slate-400'}`}>
          <Trophy size={24} />
          <span className="text-xs font-bold">Progress</span>
        </button>
      </div>
    </div>
  );
}
