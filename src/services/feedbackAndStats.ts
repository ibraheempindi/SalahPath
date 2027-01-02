import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  AppLanguage,
  FeedbackCategory,
  FeedbackEntry,
  FeedbackStatus,
  LearnerStatsEntry,
} from '../types/app';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

/**
 * Checks admin privileges purely through Firestore Security Rules
 * so the owner's email address is never exposed in client-side code.
 */
export async function checkIsAppOwner(): Promise<boolean> {
  if (!auth.currentUser) return false;
  try {
    await getDoc(doc(db, 'feedback', '__owner_check__'));
    return true;
  } catch {
    return false;
  }
}

export async function submitFeedbackReport(input: {
  category: FeedbackCategory;
  message: string;
  contactEmail: string;
  appLanguage: AppLanguage;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in first.');

  const cleanMessage = input.message.trim().slice(0, 1000);
  if (cleanMessage.length < 5) {
    throw new Error('Message is too short.');
  }
  const cleanEmail = input.contactEmail.trim().slice(0, 160);
  const newRef = doc(collection(db, 'feedback'));
  const path = `feedback/${newRef.id}`;

  try {
    await setDoc(newRef, {
      ownerId: user.uid,
      category: input.category,
      message: cleanMessage,
      contactEmail: cleanEmail,
      appLanguage: input.appLanguage,
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOwnerInsights(): Promise<{
  learners: LearnerStatsEntry[];
  feedback: FeedbackEntry[];
}> {
  const learnersPath = 'learnerStats';
  const feedbackPath = 'feedback';

  let learners: LearnerStatsEntry[] = [];
  let feedback: FeedbackEntry[] = [];

  try {
    const q = query(collection(db, 'learnerStats'), orderBy('updatedAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    learners = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || d.id),
        xp: Number(data.xp || 0),
        streak: Number(data.streak || 0),
        completedLessonsCount: Number(data.completedLessonsCount || 0),
        masteredPhrasesCount: Number(data.masteredPhrasesCount || 0),
        completedLessons: Array.isArray(data.completedLessons)
          ? data.completedLessons.filter((x: unknown): x is string => typeof x === 'string')
          : [],
        lastActiveDate: String(data.lastActiveDate || ''),
        language:
          data.language === 'en' || data.language === 'ur' || data.language === 'both'
            ? data.language
            : 'both',
        appLanguage: data.appLanguage === 'ur' ? 'ur' : 'en',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, learnersPath);
  }

  try {
    const q = query(collection(db, 'feedback'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    feedback = snap.docs.map((d) => {
      const data = d.data();
      const created = data.createdAt as { toMillis?: () => number } | undefined;
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        category:
          data.category === 'bug' ||
          data.category === 'improvement' ||
          data.category === 'content' ||
          data.category === 'other'
            ? data.category
            : 'other',
        message: String(data.message || ''),
        contactEmail: String(data.contactEmail || ''),
        appLanguage: data.appLanguage === 'ur' ? 'ur' : 'en',
        status:
          data.status === 'new' || data.status === 'reviewed' || data.status === 'resolved'
            ? data.status
            : 'new',
        createdAtMs: typeof created?.toMillis === 'function' ? created.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, feedbackPath);
  }

  return { learners, feedback };
}

export async function updateFeedbackStatus(id: string, status: FeedbackStatus): Promise<void> {
  const path = `feedback/${id}`;
  try {
    await updateDoc(doc(db, 'feedback', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFeedbackReport(id: string): Promise<void> {
  const path = `feedback/${id}`;
  try {
    await deleteDoc(doc(db, 'feedback', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
