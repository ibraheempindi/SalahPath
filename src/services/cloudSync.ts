import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { UserProgressData } from '../types/app';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeProgress } from './progress';

function progressDocPath(uid: string): string {
  return `users/${uid}/progress/main`;
}

export async function fetchCloudProgress(uid: string): Promise<UserProgressData | null> {
  const path = progressDocPath(uid);
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'progress', 'main'));
    if (!snap.exists()) return null;
    return sanitizeProgress(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudProgress(uid: string, progress: UserProgressData): Promise<void> {
  const path = progressDocPath(uid);
  const currentUid = auth.currentUser?.uid;
  if (!currentUid || currentUid !== uid) return;

  const clean = sanitizeProgress(progress);
  const payload = {
    ownerId: uid,
    xp: clean.xp,
    streak: clean.streak,
    bestStreak: clean.bestStreak,
    lastStudyDate: clean.lastStudyDate,
    dailyGoalXp: clean.dailyGoalXp,
    todayXp: clean.todayXp,
    todayDate: clean.todayDate,
    hearts: clean.hearts,
    language: clean.language,
    completedLessons: clean.completedLessons.slice(0, 50),
    masteredPhrases: clean.masteredPhrases.slice(0, 100),
    studyDays: clean.studyDays.slice(-180),
    updatedAtMs: clean.updatedAtMs,
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'users', uid, 'progress', 'main');
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
