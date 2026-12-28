import { getPhrasesForLesson, PHRASES } from '../data/curriculum';
import { PrayerPhrase, QuizStep } from '../types/app';

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickDistractors(target: PrayerPhrase, count: number): PrayerPhrase[] {
  const pool = shuffle(PHRASES.filter((p) => p.id !== target.id));
  // Prefer phrases with similar length for meaningful challenge
  const sameLesson = pool.filter((p) => p.lessonId === target.lessonId);
  const others = pool.filter((p) => p.lessonId !== target.lessonId);
  return [...sameLesson, ...others].slice(0, count);
}

export function buildLessonSteps(lessonId: string): QuizStep[] {
  const lessonPhrases = getPhrasesForLesson(lessonId);
  if (lessonPhrases.length === 0) return [];

  const steps: QuizStep[] = [];

  // Step 1: Guided Study Cards for each phrase (listen + word-by-word breakdown)
  for (const phrase of lessonPhrases) {
    steps.push({
      kind: 'study',
      id: `study-${phrase.id}`,
      phrase,
    });
  }

  // Step 2: Listen & Match (hear Arabic, choose English/Urdu meaning)
  for (const phrase of lessonPhrases.slice(0, 3)) {
    const options = shuffle([phrase, ...pickDistractors(phrase, 3)]);
    steps.push({
      kind: 'listen-choice',
      id: `listen-${phrase.id}`,
      phrase,
      options,
    });
  }

  // Step 3: Word-by-Word Builder (assemble translation tiles in order)
  const buildable = lessonPhrases.find((p) => p.words.length >= 3) || lessonPhrases[0];
  if (buildable && buildable.words.length >= 2) {
    const correctOrder = buildable.words.map((_, idx) => `w-${idx}`);
    const bank = shuffle(
      buildable.words.map((w, idx) => ({
        id: `w-${idx}`,
        en: w.en,
        ur: w.ur,
        correctIndex: idx,
      }))
    );
    steps.push({
      kind: 'word-builder',
      id: `build-${buildable.id}`,
      phrase: buildable,
      bank,
      correctOrder,
    });
  }

  // Step 4: Meaning check on the last phrase or remaining phrases
  const quizTarget = lessonPhrases[lessonPhrases.length - 1];
  steps.push({
    kind: 'meaning-choice',
    id: `meaning-${quizTarget.id}`,
    phrase: quizTarget,
    options: shuffle([quizTarget, ...pickDistractors(quizTarget, 3)]),
  });

  // Step 5: Pair match round (2–4 phrases)
  const matchSource =
    lessonPhrases.length >= 3
      ? lessonPhrases.slice(0, 4)
      : [...lessonPhrases, ...pickDistractors(lessonPhrases[0], 3 - lessonPhrases.length)];
  steps.push({
    kind: 'pair-match',
    id: `match-${lessonId}`,
    phrases: matchSource,
  });

  return steps;
}
