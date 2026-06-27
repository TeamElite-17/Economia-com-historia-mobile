
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, createContext, useContext, type ReactNode } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  useColorScheme,
  View,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

export type ContentType = 'video' | 'article' | 'podcast';
export type Difficulty = 'facil' | 'medio' | 'dificil';

export interface Author {
  id: string;
  name: string;
  avatar: string;

  bio: string;
  subscribers: number;
  specialty: string;
  institution: string;
}

export interface ContentItem {
  id: string;
  title: string;
  description: string;
  type: ContentType;
  category: string;
  authorId: string;
  thumbnail: string;
  duration: string;
  views: number;
  likes: number;
  publishedAt: string;
  tags: string[];
  isJindungo: boolean;
  featured: boolean;
  content: string;
  status: 'published' | 'draft' | 'under_review' | 'approved' | 'rejected';
  mediaType?: string;
  fileUrl?: string;
  thumbnailUrl?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  questions: QuizQuestion[];
  questionCount?: number;
  thumbnail: string;
  estimatedTime: string;
  participants: number;
  passingScore: number;
  status: 'published';
}

export interface ForumReply {
  id: string;
  content: string;
  authorId: string;
  publishedAt: string;
  likes: number;
}

export interface ForumPost {
  id: string;
  backendThreadId?: string;
  backendMainPostId?: string;
  title: string;
  content: string;
  authorId: string;
  authorName?: string;
  authorAvatar?: string;
  category: string;
  likes: number;
  views: number;
  replies: ForumReply[];
  publishedAt: string;
  isPinned: boolean;
  tags: string[];
  status: 'published';
  isPrivate: boolean;
  approvedUsers: string[];
}

export interface RankingEntry {
  userId: string;
  userName?: string;
  userAvatar?: string;
  points: number;
  quizzesCompleted: number;
  forumReplies?: number;
  badge?: 'ouro' | 'prata' | 'bronze' | 'participante';
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  bio: string;
  role: 'user' | 'admin' | 'escritor' | 'revisor' | 'aprovador' | 'superadmin';
  subscriptions: string[];
  completedQuizzes: string[];
  watchHistory: string[];
  savedContent: string[];
  joinedAt: string;
  province: string;
  isActive: boolean;
  password?: string;
  watchHistoryCount?: number;
  completedQuizzesCount?: number;
  subscriptionsCount?: number;
  subscribersCount?: number;
  youtubeUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  websiteUrl?: string;
}

const THEMES = {
  dark: {
    background: '#0D0809',
    surface: '#1A1114',
    surfaceAlt: '#251A1E',
    surfaceStrong: '#301F25',
    card: '#1E1318',
    text: '#F2EBE5',
    textSoft: '#C8BDB8',
    muted: '#8A7E7A',
    primary: '#9B2335',
    primaryLight: '#C0394A',
    primaryDark: '#6B0F1A',
    gold: '#E8B84B',
    goldLight: '#F0CA72',
    green: '#3AAF72',
    greenLight: '#52C98A',
    orange: '#E8652A',
    orangeLight: '#F07A45',
    border: '#2A1E22',
    borderLight: '#362830',
    overlay: 'rgba(9,4,6,0.75)',
  },
  light: {
    background: '#FAF8F8',
    surface: '#FFFFFF',
    surfaceAlt: '#F3EFEF',
    surfaceStrong: '#EBE5E6',
    card: '#FFFFFF',
    text: '#1A1113',
    textSoft: '#5C4E52',
    muted: '#96888C',
    primary: '#B82337',
    primaryLight: '#D93A4F',
    primaryDark: '#7E1A29',
    gold: '#D49A1C',
    goldLight: '#EBC164',
    green: '#2D965E',
    greenLight: '#45C282',
    orange: '#D95318',
    orangeLight: '#ED7D48',
    border: '#E8E2E3',
    borderLight: '#DDD5D6',
    overlay: 'rgba(250,248,248,0.75)',
  }
};

let activeTheme: 'light' | 'dark' = 'dark';

const COLORS = {
  get background() { return THEMES[activeTheme].background; },
  get surface() { return THEMES[activeTheme].surface; },
  get surfaceAlt() { return THEMES[activeTheme].surfaceAlt; },
  get surfaceStrong() { return THEMES[activeTheme].surfaceStrong; },
  get card() { return THEMES[activeTheme].card; },
  get text() { return THEMES[activeTheme].text; },
  get textSoft() { return THEMES[activeTheme].textSoft; },
  get muted() { return THEMES[activeTheme].muted; },
  get primary() { return THEMES[activeTheme].primary; },
  get primaryLight() { return THEMES[activeTheme].primaryLight; },
  get primaryDark() { return THEMES[activeTheme].primaryDark; },
  get gold() { return THEMES[activeTheme].gold; },
  get goldLight() { return THEMES[activeTheme].goldLight; },
  get green() { return THEMES[activeTheme].green; },
  get greenLight() { return THEMES[activeTheme].greenLight; },
  get orange() { return THEMES[activeTheme].orange; },
  get orangeLight() { return THEMES[activeTheme].orangeLight; },
  get border() { return THEMES[activeTheme].border; },
  get borderLight() { return THEMES[activeTheme].borderLight; },
  get overlay() { return THEMES[activeTheme].overlay; },
};

const TYPE_BADGE_STYLES = {
  get video() { return { label: 'Vídeo', backgroundColor: COLORS.primary, textColor: '#FFFFFF' }; },
  get article() { return { label: 'Artigo', backgroundColor: '#1E4FA5', textColor: '#FFFFFF' }; },
  get podcast() { return { label: 'Podcast', backgroundColor: '#1B6B42', textColor: '#FFFFFF' }; },
};;

export const AUTHORS: Author[] = [];
export const CATEGORIES: string[] = ['Todos'];
export const CONTENT_ITEMS: ContentItem[] = [];
export const QUIZZES: Quiz[] = [];
export const FORUM_POSTS: ForumPost[] = [];
export const MOCK_USERS: User[] = [];
export const RANKING: RankingEntry[] = [];
export const TOPICS: string[] = [];

const HOME_FEATURED_FALLBACK: ContentItem = {
  id: 'home-fallback-1',
  title: 'A economia angolana em contexto histórico',
  description: 'Uma introdução rápida para começar a explorar conteúdos, quizzes e debates enquanto a biblioteca carrega.',
  type: 'article',
  category: 'Destaque',
  authorId: 'a1',
  thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
  duration: '5 min',
  views: 0,
  likes: 0,
  publishedAt: new Date().toISOString().split('T')[0],
  tags: ['introdução', 'economia', 'história'],
  isJindungo: false,
  featured: true,
  content: '',
  status: 'published',
};

export function getAuthorById(id: string) {
  return AUTHORS.find((author) => author.id === id) ?? getUserById(id) ?? null;
}

export function getUserById(id: string) {
  return MOCK_USERS.find((user) => user.id === id);
}

export function formatViews(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toString();
}

export function formatDate(value: string) {
  if (!value) return '';
  const date = new Date(value);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
}

const DEFAULT_API_BASE = 'http://192.168.100.6:8080/api';
const API_BASE = (process.env.EXPO_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE).replace(/\/$/, '');
function resolveUrl(path: string): string {
  if (!path) return path;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('file://')) return path;
  if (path.startsWith('/')) {
    const serverBase = API_BASE.replace(/\/api\/?$/, '');
    return `${serverBase}${path}`;
  }
  return `${API_BASE}/${path}`;
}
const AUTH_TOKEN_KEY = 'economia-historia-token';
let authToken: string | null = null;

function normalizeRole(role: string): User['role'] {
  const upper = role.toUpperCase();
  if (upper === 'ESCRITOR' || upper === 'WRITER') return 'escritor';
  if (upper === 'REVISOR' || upper === 'REVIEWER') return 'revisor';
  if (upper === 'APROVADOR' || upper === 'APPROVER') return 'aprovador';
  if (upper === 'ADMIN') return 'admin';
  if (upper === 'SUPERADMIN') return 'superadmin';
  if (upper === 'ESTUDANTE' || upper === 'STUDENT') return 'user';
  return 'user';
}

type ApiRecord = Record<string, unknown>;

type BackendAnswerOption = {
  optionId?: string;
  text?: string;
  correct?: boolean;
};

type BackendQuestion = {
  questionId?: string;
  text?: string;
  type?: string;
  points?: number;
  quizId?: string;
  answerOptions?: BackendAnswerOption[];
};

function normalizeKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers ?? {});
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = authToken ?? globalThis.localStorage?.getItem(AUTH_TOKEN_KEY);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!response.ok) {
    const rawMessage = await response.text().catch(() => '');
    let message = rawMessage;

    if (rawMessage) {
      try {
        const parsed = JSON.parse(rawMessage) as ApiRecord;
        if (typeof parsed.message === 'string' && parsed.message.trim()) {
          message = parsed.message;
        } else if (parsed.fieldErrors && typeof parsed.fieldErrors === 'object') {
          const fieldErrors = Object.values(parsed.fieldErrors as Record<string, unknown>)
            .filter((value): value is string => typeof value === 'string' && value.trim().length > 0);
          if (fieldErrors.length > 0) {
            message = fieldErrors.join(' · ');
          }
        }
      } catch {
        // Mantém a mensagem textual quando o backend não devolve JSON.
      }
    }

    throw new Error(message || `HTTP ${response.status}`);
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

function setAuthToken(token: string | null | undefined) {
  authToken = token ?? null;
  try {
    if (token) {
      globalThis.localStorage?.setItem(AUTH_TOKEN_KEY, token);
    } else {
      globalThis.localStorage?.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // No-op for environments without localStorage.
  }
}

function extractArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }

  if (payload && typeof payload === 'object') {
    const candidate = payload as ApiRecord;
    for (const key of ['data', 'content', 'items', 'results']) {
      if (Array.isArray(candidate[key])) {
        return candidate[key] as T[];
      }
    }
  }

  return [];
}

function replaceArray<T>(target: T[], next: T[]) {
  target.splice(0, target.length, ...next);
}

function generatedAvatar(name: string) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=7B1D2D&color=fff&size=200`;
}

function findFallback<T extends { id: string; title?: string; name?: string }>(items: T[], raw: ApiRecord) {
  const key = normalizeKey(String(raw.title ?? raw.name ?? raw.slug ?? raw.id ?? ''));
  return items.find((item) => {
    const candidate = normalizeKey(String(item.title ?? item.name ?? item.id));
    return candidate === key || candidate.includes(key) || key.includes(candidate);
  });
}

function applyBackendCategories(values: string[]) {
  const unique = Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
  CATEGORIES.splice(0, CATEGORIES.length, 'Todos', ...unique.filter((value) => value !== 'Todos'));
}

function mapUser(raw: ApiRecord) {
  const fallback = findFallback(MOCK_USERS, raw);
  const name = String(raw.name ?? fallback?.name ?? 'Utilizador');
  const email = String(raw.email ?? fallback?.email ?? '');
  return {
    id: String(raw.userId ?? raw.id ?? fallback?.id ?? `u-${Date.now()}`),
    name,
    email,
    avatar: fallback?.avatar ?? generatedAvatar(name),
    bio: fallback?.bio ?? String(raw.bio ?? ''),
    role: normalizeRole(String(raw.role ?? fallback?.role ?? 'ESTUDANTE')),
    subscriptions: fallback?.subscriptions ?? [],
    completedQuizzes: fallback?.completedQuizzes ?? [],
    watchHistory: fallback?.watchHistory ?? [],
    savedContent: fallback?.savedContent ?? [],
    joinedAt: String(raw.registrationDate ?? fallback?.joinedAt ?? new Date().toISOString().split('T')[0]),
    province: fallback?.province ?? String(raw.region ?? 'Angola'),
    isActive: fallback?.isActive ?? true,
    password: String(raw.password ?? fallback?.password ?? ''),
    watchHistoryCount: Number(raw.watchHistoryCount ?? fallback?.watchHistoryCount) || undefined,
    completedQuizzesCount: Number(raw.completedQuizzesCount ?? fallback?.completedQuizzesCount) || undefined,
    subscriptionsCount: Number(raw.subscriptionsCount ?? fallback?.subscriptionsCount) || undefined,
    subscribersCount: Number(raw.subscribersCount ?? fallback?.subscribersCount) || undefined,
  } satisfies User;
}

function mapForumReply(raw: ApiRecord): ForumReply {
  return {
    id: String(raw.commentId ?? raw.id ?? `reply-${Date.now()}`),
    content: String(raw.content ?? ''),
    authorId: String(raw.userId ?? MOCK_USERS[0]?.id ?? 'u1'),
    publishedAt: String(raw.commentedAt ?? raw.postedAt ?? new Date().toISOString().split('T')[0]),
    likes: 0,
  };
}

function mapForumPost(raw: ApiRecord, replies: ForumReply[] = []) {
  const fallback = findFallback(FORUM_POSTS, raw);
  return {
    id: String(raw.threadId ?? raw.id ?? raw.postId ?? fallback?.id ?? `forum-${Date.now()}`),
    backendThreadId: String(raw.threadId ?? raw.id ?? fallback?.backendThreadId ?? ''),
    backendMainPostId: String(raw.postId ?? raw.mainPostId ?? fallback?.backendMainPostId ?? ''),
    title: String(raw.title ?? fallback?.title ?? 'Tópico sem título'),
    content: String(raw.content ?? fallback?.content ?? ''),
    authorId: String(raw.userId ?? fallback?.authorId ?? MOCK_USERS[0]?.id ?? 'u1'),
    authorName: String(raw.authorName || raw.createdByUserName || fallback?.authorName || ''),
    authorAvatar: String(raw.authorAvatar ?? raw.createdByUserAvatar ?? fallback?.authorAvatar ?? ''),
    category: String(raw.topicName ?? fallback?.category ?? 'Geral'),
    likes: Number(raw.likeCount ?? fallback?.likes ?? 0),
    views: Number(raw.viewCount ?? fallback?.views ?? 0),
    replies,
    publishedAt: String(raw.postedAt ?? fallback?.publishedAt ?? new Date().toISOString().split('T')[0]),
    isPinned: fallback?.isPinned ?? false,
    tags: fallback?.tags ?? [],
    status: fallback?.status ?? 'published',
    isPrivate: fallback?.isPrivate ?? false,
    approvedUsers: fallback?.approvedUsers ?? [],
  } satisfies ForumPost;
}

function mapContentItem(raw: ApiRecord) {
  const fallback = findFallback(CONTENT_ITEMS, raw);
  const mediaType = String(raw.mediaType ?? raw.type ?? fallback?.type ?? 'article').toLowerCase();
  const type = mediaType.includes('video') ? 'video' : mediaType.includes('podcast') ? 'podcast' : 'article';
  const category = Array.isArray(raw.categories) && raw.categories.length > 0 ? String((raw.categories[0] as ApiRecord)?.name ?? fallback?.category ?? 'Geral') : String(raw.topicId ?? fallback?.category ?? 'Geral');

  return {
    id: String(raw.contentId ?? raw.id ?? fallback?.id ?? `content-${Date.now()}`),
    title: String(raw.title ?? fallback?.title ?? 'Conteúdo sem título'),
    description: String(raw.description ?? fallback?.description ?? ''),
    type,
    category,
    authorId: String(raw.authorId ?? fallback?.authorId ?? AUTHORS[0]?.id ?? 'a1'),
    thumbnail: String(raw.thumbnailUrl ?? fallback?.thumbnail ?? AUTHORS[0]?.avatar ?? ''),
    duration: String(raw.durationSeconds ? `${Math.max(1, Math.floor(Number(raw.durationSeconds) / 60))} min` : fallback?.duration ?? ''),
    views: Number(raw.viewCount ?? fallback?.views ?? 0),
    likes: Number(raw.likeCount ?? fallback?.likes ?? 0),
    publishedAt: String(raw.publishedAt ?? fallback?.publishedAt ?? new Date().toISOString().split('T')[0]),
    tags: fallback?.tags ?? [],
    isJindungo: Boolean(raw.isJindungo ?? fallback?.isJindungo ?? false),
    featured: fallback?.featured ?? false,
    content: String(raw.sourceUrl ?? raw.fileUrl ?? fallback?.content ?? ''),
    status: fallback?.status ?? 'published',
  } satisfies ContentItem;
}

function mapQuiz(raw: ApiRecord): Quiz {
  const fallback = findFallback(QUIZZES, raw);
  const rawQuestions = Array.isArray(raw.questions) ? (raw.questions as ApiRecord[]).map(mapBackendQuestion) : undefined;
  return {
    id: String(raw.quizId ?? raw.id ?? fallback?.id ?? `quiz-${Date.now()}`),
    title: String(raw.title ?? fallback?.title ?? 'Quiz sem título'),
    description: String(raw.description ?? fallback?.description ?? ''),
    category: fallback?.category ?? 'Geral',
    difficulty: fallback?.difficulty ?? 'medio',
    questions: rawQuestions ?? fallback?.questions ?? [],
    questionCount: (raw.questionCount as number | undefined) ?? rawQuestions?.length ?? fallback?.questionCount ?? fallback?.questions?.length,
    thumbnail: fallback?.thumbnail ?? AUTHORS[0]?.avatar ?? '',
    estimatedTime: fallback?.estimatedTime ?? '5 min',
    participants: Number(raw.participants ?? fallback?.participants ?? 0),
    passingScore: Number(raw.passingScore ?? fallback?.passingScore ?? 0),
    status: fallback?.status ?? 'published',
  };
}

function mapBackendQuestion(raw: ApiRecord) {
  const answerOptions = Array.isArray(raw.answerOptions) ? (raw.answerOptions as ApiRecord[]) : [];
  const options = answerOptions.map((option) => String(option.text ?? '')).filter(Boolean);
  const correctIndex = answerOptions.findIndex((option) => Boolean(option.correct));
  const resolvedCorrectIndex = correctIndex >= 0 ? correctIndex : 0;

  return {
    id: String(raw.questionId ?? raw.id ?? `question-${Date.now()}`),
    question: String(raw.text ?? 'Pergunta sem texto'),
    options: options.length > 0 ? options : ['Sem opções disponíveis'],
    correctIndex: options.length > 0 ? resolvedCorrectIndex : 0,
    explanation: options[resolvedCorrectIndex]
      ? `Resposta correta: ${options[resolvedCorrectIndex]}`
      : 'O backend não forneceu uma resposta correta para esta pergunta.',
  } satisfies QuizQuestion;
}

async function loadBackendData() {
  const results = await Promise.allSettled([
    requestJson<unknown>('/v1/content-items'),
    requestJson<unknown>('/v1/quizzes'),
    requestJson<unknown>('/v1/forum-threads'),
    requestJson<unknown>('/v1/categories'),
    requestJson<unknown>('/v1/users'),
    requestJson<unknown>('/v1/topics'),
  ]);

  const contentItems = results[0].status === 'fulfilled' ? extractArray<ApiRecord>(results[0].value).map(mapContentItem) : [];
  const quizzes = results[1].status === 'fulfilled' ? extractArray<ApiRecord>(results[1].value).map(mapQuiz) : [];
  const threads = results[2].status === 'fulfilled' ? extractArray<ApiRecord>(results[2].value) : [];
  const categories = results[3].status === 'fulfilled' ? extractArray<ApiRecord>(results[3].value) : [];
  const users = results[4].status === 'fulfilled' ? extractArray<ApiRecord>(results[4].value).map(mapUser) : [];
  const topics = results[5].status === 'fulfilled' ? extractArray<ApiRecord>(results[5].value) : [];

  if (categories.length > 0) {
    applyBackendCategories(categories.map((item) => String(item.name ?? item.slug ?? '')));
  }

  if (contentItems.length > 0) {
    replaceArray(CONTENT_ITEMS, contentItems);
  }

  if (quizzes.length > 0) {
    replaceArray(QUIZZES, quizzes);
  }

  if (threads.length > 0) {
    const mappedPosts = threads.map((thread) => {
      const threadId = String(thread.threadId ?? '');
      return mapForumPost(
        {
          threadId,
          title: String(thread.title ?? 'Tópico sem título'),
          content: '',
          userId: String(thread.createdByUserId ?? ''),
          authorName: thread.createdByUserName || (thread.createdBy as any)?.name || '',
          createdByUserName: thread.createdByUserName || (thread.createdBy as any)?.name || '',
          authorAvatar: String(thread.createdByUserAvatar ?? (thread.createdBy as any)?.avatar ?? ''),
          postedAt: String(thread.createdAt ?? new Date().toISOString()),
          topicName: thread.topicId ? String(thread.topicId) : 'Geral',
          likeCount: Number(thread.likeCount ?? 0),
          viewCount: Number(thread.viewCount ?? 0),
          postCount: Number(thread.postCount ?? 0),
        },
        [],
      );
    });

    replaceArray(FORUM_POSTS, mappedPosts.length > 0 ? mappedPosts : FORUM_POSTS);
  }

  if (topics.length > 0) {
    replaceArray(TOPICS, topics.map((t) => String(t.title ?? t.name ?? '').trim()).filter(Boolean));
  }

  if (users.length > 0) {
    replaceArray(MOCK_USERS, users);
  }
}

async function loginWithBackend(email: string, password: string) {
  const response = await requestJson<{ token: string; userId: string; name: string; email: string; role: string }>('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (response.token) {
    setAuthToken(response.token);
  }
  return response;
}

async function registerWithBackend(name: string, email: string, password: string) {
  const response = await requestJson<{ token?: string; userId?: string; name?: string; email?: string; role?: string }>('/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, preferredLanguage: 'pt' }),
  });
  if (response.token) {
    setAuthToken(response.token);
  }
  return response;
}

async function forgotPasswordBackend(email: string) {
  return requestJson<string>('/v1/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

async function deleteContentBackend(contentId: string) {
  return requestJson<void>(`/v1/content-items/${contentId}`, { method: 'DELETE' });
}

async function createForumThreadBackend(payload: { title: string; topicId?: string; forumModuleId?: string; createdByUserId?: string }) {
  return requestJson<{ threadId: string; title: string; createdAt?: string; topicId?: string; forumModuleId?: string }>('/v1/forum-threads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

async function createForumPostBackend(payload: { threadId: string; userId: string; content: string }) {
  return requestJson<{ postId: string; threadId: string; userId: string; content: string; postedAt?: string }>('/v1/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

async function createForumCommentBackend(payload: { postId: string; userId: string; content: string }) {
  return requestJson<{ commentId: string; postId: string; userId: string; content: string; commentedAt?: string }>('/v1/comments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

async function createContentCommentBackend(payload: { contentItemId: string; userId: string; content: string; parentCommentId?: string }) {
  return requestJson<{ commentId: string; contentItemId: string; userId: string; content: string; commentedAt?: string; userName?: string; parentCommentId?: string }>('/v1/comments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

async function getPostsByThreadBackend(threadId: string) {
  return requestJson<{ postId: string; threadId: string; userId: string; content: string; postedAt?: string }[]>(`/v1/posts/thread/${threadId}`);
}

async function getCommentsByPostBackend(postId: string) {
  return requestJson<{ commentId: string; postId: string; userId: string; content: string; commentedAt?: string }[]>(`/v1/comments/post/${postId}`);
}

async function getUserProfileByUserIdBackend(userId: string) {
  return requestJson<{ profileId?: string; userId: string; bio?: string; ageRange?: string; educationLevel?: string; region?: string; name?: string; avatarUrl?: string; youtubeUrl?: string; instagramUrl?: string; facebookUrl?: string; websiteUrl?: string }>(`/v1/profiles/user/${userId}`);
}

async function getQuizByIdBackend(quizId: string) {
  return requestJson<ApiRecord>(`/v1/quizzes/${encodeURIComponent(quizId)}`);
}

async function getQuestionsByQuizBackend(quizId: string) {
  return requestJson<BackendQuestion[]>(`/v1/questions/quiz/${encodeURIComponent(quizId)}`);
}

async function submitQuizAttemptBackend(payload: { quizId: string; userId: string; score: number; completed: boolean }) {
  return requestJson('/v1/quiz-attempts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

async function registerContentViewBackend(contentId: string) {
  return requestJson<void>(`/v1/content-items/${encodeURIComponent(contentId)}/view`, {
    method: 'POST',
  });
}

async function toggleContentLikeBackend(contentId: string) {
  return requestJson<{ liked: boolean }>(`/v1/content-items/${encodeURIComponent(contentId)}/like`, {
    method: 'POST',
  });
}

async function getContentStatsBackend(contentId: string) {
  return requestJson<{ contentId: string; viewCount: number; shareCount: number; likeCount: number; commentCount: number; likedByCurrentUser?: boolean }>(`/v1/content-items/${encodeURIComponent(contentId)}/stats`);
}

async function shareContentBackend(contentId: string) {
  return requestJson<void>(`/v1/content-items/${encodeURIComponent(contentId)}/share`, {
    method: 'POST',
  });
}

async function toggleForumPostLikeBackend(postId: string) {
  return requestJson<{ liked: boolean; likeCount: number }>(`/v1/posts/${encodeURIComponent(postId)}/like`, {
    method: 'POST',
  });
}

async function getForumPostLikesBackend(postId: string) {
  return requestJson<{ likeCount: number; liked: boolean }>(`/v1/posts/${encodeURIComponent(postId)}/likes`);
}

async function getQuizAttemptsByUserBackend(userId: string) {
  return requestJson<{ attemptId: string; quizId: string; userId: string; score: number; completed: boolean; takenAt?: string }[]>(`/v1/quiz-attempts/user/${encodeURIComponent(userId)}`);
}

async function getContentCommentsBackend(contentId: string) {
  return requestJson<{ commentId: string; content: string; commentedAt?: string; postId?: string; contentItemId?: string; userId: string; userName?: string; userAvatar?: string; parentCommentId?: string }[]>(`/v1/comments/content/${encodeURIComponent(contentId)}`);
}

async function registerForumThreadViewBackend(threadId: string) {
  return requestJson<void>(`/v1/forum-threads/${encodeURIComponent(threadId)}/view`, {
    method: 'POST',
  });
}

async function createUserProfileBackend(payload: { userId: string; bio?: string; ageRange?: string; educationLevel?: string; region?: string; name?: string; avatarUrl?: string; youtubeUrl?: string; instagramUrl?: string; facebookUrl?: string; websiteUrl?: string }) {
  return requestJson('/v1/profiles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

async function updateUserProfileBackend(profileId: string, payload: { userId: string; bio?: string; ageRange?: string; educationLevel?: string; region?: string; name?: string; avatarUrl?: string; youtubeUrl?: string; instagramUrl?: string; facebookUrl?: string; websiteUrl?: string }) {
  return requestJson(`/v1/profiles/${profileId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

type CollectionItemType = 'HISTORY' | 'SAVED' | 'SUBSCRIPTION';

type UserCollectionItem = {
  collectionId?: string;
  userId: string;
  itemType: CollectionItemType;
  itemId: string;
  createdAt?: string;
  updatedAt?: string;
  notificationPref?: string;
};

type LikeState = Record<string, boolean>;

async function getCollection(userId: string, path: 'history' | 'saved' | 'subscriptions') {
  return requestJson<UserCollectionItem[]>(`/v1/users/${userId}/${path}`);
}

async function addCollectionItem(userId: string, path: 'history' | 'saved' | 'subscriptions', itemType: CollectionItemType, itemId: string) {
  return requestJson<UserCollectionItem>(`/v1/users/${userId}/${path}`, {
    method: 'POST',
    body: JSON.stringify({ itemId }),
  });
}

async function removeCollectionItem(userId: string, path: 'history' | 'saved' | 'subscriptions', itemId: string) {
  return requestJson<void>(`/v1/users/${userId}/${path}/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  });
}

function getToggledLikeCount(baseValue: number, likes: LikeState, itemId: string) {
  return baseValue + (likes[itemId] ? 1 : 0);
}

// ─── Notificações ─────────────────────────────────────────────────────────────

type BackendNotification = {
  notificationId: string;
  message: string;
  read: boolean;
  createdAt: string;
  userId: string;
};

async function getNotificationsBackend() {
  return requestJson<BackendNotification[]>('/v1/notifications/my');
}

async function getUnreadCountBackend() {
  return requestJson<{ count: number }>('/v1/notifications/my/unread-count');
}

async function markNotificationReadBackend(notificationId: string) {
  return requestJson<BackendNotification>(`/v1/notifications/${notificationId}/read`, { method: 'PATCH' });
}

async function markAllNotificationsReadBackend() {
  return requestJson<void>('/v1/notifications/my/read-all', { method: 'PATCH' });
}

async function deleteNotificationBackend(notificationId: string) {
  return requestJson<void>(`/v1/notifications/${notificationId}`, { method: 'DELETE' });
}

// ─── Quiz Ranking ─────────────────────────────────────────────────────────────

type BackendRankingEntry = {
  userId: string;
  userName: string;
  userAvatar: string;
  points: number;
  quizzesCompleted: number;
};

async function getQuizRankingBackend() {
  return requestJson<BackendRankingEntry[]>('/v1/quiz-attempts/ranking');
}

// ─── Subscription Notification Preference ────────────────────────────────────

async function updateSubscriptionNotifPrefBackend(userId: string, authorId: string, pref: 'ALL' | 'NONE') {
  return requestJson<{ collectionId: string; userId: string; itemId: string; notificationPref: string }>(
    `/v1/users/${userId}/subscriptions/${authorId}/notification-pref`,
    { method: 'PATCH', body: JSON.stringify({ notificationPref: pref }) }
  );
}

async function getUserCollectionsBackend(userId: string) {
  const [history, saved, subscriptions] = await Promise.allSettled([
    getCollection(userId, 'history'),
    getCollection(userId, 'saved'),
    getCollection(userId, 'subscriptions'),
  ]);

  return {
    history: history.status === 'fulfilled' ? history.value.map((item) => item.itemId) : [],
    saved: saved.status === 'fulfilled' ? saved.value.map((item) => item.itemId) : [],
    subscriptions: subscriptions.status === 'fulfilled' ? subscriptions.value.map((item) => item.itemId) : [],
  };
}

async function addHistoryItemBackend(userId: string, contentId: string) {
  return addCollectionItem(userId, 'history', 'HISTORY', contentId);
}

async function addSavedItemBackend(userId: string, contentId: string) {
  return addCollectionItem(userId, 'saved', 'SAVED', contentId);
}

async function removeSavedItemBackend(userId: string, contentId: string) {
  return removeCollectionItem(userId, 'saved', contentId);
}

async function addSubscriptionItemBackend(userId: string, authorId: string) {
  return addCollectionItem(userId, 'subscriptions', 'SUBSCRIPTION', authorId);
}

async function removeSubscriptionItemBackend(userId: string, authorId: string) {
  return removeCollectionItem(userId, 'subscriptions', authorId);
}

/* ── Writer Backend API ─────────────────────────────────── */
async function createContentBackend(dto: {
  title: string; description?: string; mediaType?: string; sourceUrl?: string;
  regionTag?: string; durationSeconds?: number; wordCount?: number;
  fileUrl?: string; thumbnailUrl?: string; isJindungo?: boolean;
  topicId?: string; status?: string; authorId?: string; categories?: { categoryId?: string; name?: string }[];
}) {
  return requestJson<{ contentId: string; title: string; status: string }>('/v1/content-items', {
    method: 'POST', body: JSON.stringify(dto),
  });
}

async function updateContentBackend(contentId: string, dto: {
  title?: string; description?: string; mediaType?: string; sourceUrl?: string;
  regionTag?: string; durationSeconds?: number; wordCount?: number;
  fileUrl?: string; thumbnailUrl?: string; isJindungo?: boolean;
  topicId?: string; categories?: { categoryId?: string; name?: string }[];
}) {
  return requestJson<{ contentId: string; title: string; status: string }>(`/v1/content-items/${encodeURIComponent(contentId)}`, {
    method: 'PUT', body: JSON.stringify(dto),
  });
}

async function submitContentForReviewBackend(contentId: string) {
  return requestJson<{ contentId: string; status: string }>(`/v1/content-items/${encodeURIComponent(contentId)}/submit`, {
    method: 'PATCH',
  });
}

async function getMyContentBackend() {
  return requestJson<unknown>('/v1/content-items/my');
}

async function createQuizBackend(dto: { title: string; description?: string; passingScore?: number }) {
  return requestJson<{ quizId: string; title: string }>('/v1/quizzes', {
    method: 'POST', body: JSON.stringify(dto),
  });
}

async function updateQuizBackend(quizId: string, dto: { title: string; description?: string; passingScore?: number }) {
  return requestJson<{ quizId: string; title: string }>(`/v1/quizzes/${encodeURIComponent(quizId)}`, {
    method: 'PUT', body: JSON.stringify(dto),
  });
}

async function createQuestionBackend(dto: {
  text: string; type?: string; points?: number; quizId: string;
  answerOptions: { text: string; correct: boolean }[];
}) {
  return requestJson<{ questionId: string; text: string }>('/v1/questions', {
    method: 'POST', body: JSON.stringify({
      text: dto.text,
      type: dto.type ?? 'SINGLE_CHOICE',
      points: dto.points ?? 10,
      quizId: dto.quizId,
      answerOptions: dto.answerOptions,
    }),
  });
}

async function updateQuestionBackend(questionId: string, dto: {
  text?: string; type?: string; points?: number;
}) {
  return requestJson<{ questionId: string; text: string }>(`/v1/questions/${encodeURIComponent(questionId)}`, {
    method: 'PUT', body: JSON.stringify(dto),
  });
}

async function deleteQuestionBackend(questionId: string) {
  return requestJson<void>(`/v1/questions/${encodeURIComponent(questionId)}`, { method: 'DELETE' });
}

async function uploadFileBackend(fileUri: string, fileType: 'image' | 'video' | 'audio') {
  const formData = new FormData();
  const ext = fileUri.split('.').pop()?.toLowerCase() ?? '';
  const mimeMap: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp',
    mp4: 'video/mp4', mov: 'video/quicktime', avi: 'video/x-msvideo',
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4',
  };
  const mimeType = mimeMap[ext] || 'application/octet-stream';
  formData.append('file', {
    uri: fileUri, type: mimeType, name: `upload.${ext}`,
  } as any);
  const headers = new Headers();
  const token = authToken ?? globalThis.localStorage?.getItem(AUTH_TOKEN_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_BASE}/v1/files/upload/${fileType}`, {
    method: 'POST', headers, body: formData,
  });
  const body = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok || body.success === false) {
    throw new Error(String(body.message ?? body.error ?? `HTTP ${response.status}`));
  }
  return { success: true as const, filename: String(body.filename ?? ''), url: String(body.url ?? '') };
}

type AppState = {
  user: User;
  isAuthenticated: boolean;
  forumPosts: ForumPost[];
  dataVersion: number;
};

type AppContextValue = AppState & {
  subscribeToAuthor: (authorId: string) => void;
  unsubscribeFromAuthor: (authorId: string) => void;
  saveContent: (contentId: string) => void;
  unsaveContent: (contentId: string) => void;
  addToHistory: (contentId: string) => void;
  completeQuiz: (quizId: string) => void;
  updateUser: (patch: Partial<Pick<User, 'name' | 'bio' | 'province' | 'youtubeUrl' | 'instagramUrl' | 'facebookUrl' | 'websiteUrl'>>) => void;
  createForumPost: (post: Omit<ForumPost, 'id' | 'likes' | 'views' | 'replies' | 'publishedAt' | 'status' | 'approvedUsers'>) => void;
  toggleContentLike: (contentId: string) => void;
  toggleForumPostLike: (postId: string) => void;
  toggleReplyLike: (replyId: string) => void;
  setForumPostLikeState: (postId: string, liked: boolean) => void;
  getContentLikeCount: (contentId: string) => number;
  getForumPostLikeCount: (postId: string) => number;
  getReplyLikeCount: (replyId: string) => number;
  isContentLiked: (contentId: string) => boolean;
  isForumPostLiked: (postId: string) => boolean;
  isReplyLiked: (replyId: string) => boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currentStyles: Record<string, any>;
  /* ── Writer Actions ────────────────────────────────────── */
  createContent: (dto: {
    title: string; description?: string; mediaType?: string;
    sourceUrl?: string; regionTag?: string; durationSeconds?: number;
    wordCount?: number; fileUrl?: string; thumbnailUrl?: string;
    isJindungo?: boolean; topicId?: string; status?: string;
    categories?: { categoryId?: string; name?: string }[];
  }) => Promise<void>;
  updateContent: (contentId: string, dto: {
    title?: string; description?: string; mediaType?: string;
    sourceUrl?: string; regionTag?: string; durationSeconds?: number;
    wordCount?: number; fileUrl?: string; thumbnailUrl?: string;
    isJindungo?: boolean; topicId?: string;
    categories?: { categoryId?: string; name?: string }[];
  }) => Promise<void>;
  submitForReview: (contentId: string) => Promise<void>;
  createQuiz: (dto: { title: string; description?: string; passingScore?: number }) => Promise<void>;
  createQuestion: (dto: {
    text: string; type?: string; points?: number; quizId: string;
    answerOptions: { text: string; correct: boolean }[];
  }) => Promise<void>;
};

const guestUser: User = {
  id: 'guest',
  name: 'Convidado',
  email: '',
  avatar:
    'https://images.unsplash.com/photo-1599566150163-29194dcaad36?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=200',
  bio: 'Inicia sessão para guardar conteúdos e acompanhar o teu progresso.',
  role: 'user',
  subscriptions: [],
  completedQuizzes: [],
  watchHistory: [],
  savedContent: [],
  joinedAt: new Date().toISOString().split('T')[0],
  province: 'Angola',
  isActive: true,
};

const AppContext = createContext<AppContextValue | null>(null);

export function MobileAppProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const initial = systemScheme === 'light' ? 'light' : 'dark';
    activeTheme = initial;
    return initial;
  });

  useEffect(() => {
    activeTheme = theme;
  }, [theme]);

  const toggleTheme = () => {
    setTheme((t) => {
      const next = t === 'light' ? 'dark' : 'light';
      activeTheme = next;
      return next;
    });
  };
  const [user, setUser] = useState<User>(guestUser);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>(FORUM_POSTS);
  const [contentLikes, setContentLikes] = useState<LikeState>({});
  const [forumPostLikes, setForumPostLikes] = useState<LikeState>({});
  const [replyLikes, setReplyLikes] = useState<LikeState>({});
  const [dataVersion, setDataVersion] = useState(0);
  const [profileId, setProfileId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void loadBackendData()
      .then(() => {
        if (cancelled) return;
        setForumPosts([...FORUM_POSTS]);
        setDataVersion((value) => value + 1);
      })
      .catch(() => {
        if (cancelled) return;
        setDataVersion((value) => value + 1);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AppContextValue>(() => {
    const subscribeToAuthor = (authorId: string) => {
      if (!isAuthenticated) return;
      setUser((current) =>
        current.subscriptions.includes(authorId)
          ? current
          : { ...current, subscriptions: [...current.subscriptions, authorId] },
      );
      void addSubscriptionItemBackend(user.id, authorId).catch(() => undefined);
    };

    const unsubscribeFromAuthor = (authorId: string) => {
      if (!isAuthenticated) return;
      setUser((current) => ({
        ...current,
        subscriptions: current.subscriptions.filter((value) => value !== authorId),
      }));
      void removeSubscriptionItemBackend(user.id, authorId).catch(() => undefined);
    };

    const saveContent = (contentId: string) => {
      if (!isAuthenticated) return;
      setUser((current) =>
        current.savedContent.includes(contentId)
          ? current
          : { ...current, savedContent: [...current.savedContent, contentId] },
      );
      void addSavedItemBackend(user.id, contentId).catch(() => undefined);
    };

    const unsaveContent = (contentId: string) => {
      if (!isAuthenticated) return;
      setUser((current) => ({
        ...current,
        savedContent: current.savedContent.filter((value) => value !== contentId),
      }));
      void removeSavedItemBackend(user.id, contentId).catch(() => undefined);
    };

    const addToHistory = (contentId: string) => {
      if (!isAuthenticated) return;
      setUser((current) =>
        current.watchHistory.includes(contentId)
          ? current
          : { ...current, watchHistory: [contentId, ...current.watchHistory] },
      );
      void addHistoryItemBackend(user.id, contentId).catch(() => undefined);
    };

    const completeQuiz = (quizId: string) => {
      if (!isAuthenticated) return;
      setUser((current) =>
        current.completedQuizzes.includes(quizId)
          ? current
          : { ...current, completedQuizzes: [...current.completedQuizzes, quizId] },
      );
    };

    const updateUser = (patch: Partial<Pick<User, 'name' | 'bio' | 'province' | 'youtubeUrl' | 'instagramUrl' | 'facebookUrl' | 'websiteUrl'>>) => {
      if (!isAuthenticated) return;
      setUser((current) => {
        const next = { ...current, ...patch };
        const payload = {
          userId: next.id,
          bio: next.bio,
          region: next.province,
          name: next.name,
          educationLevel: '',
          ageRange: '',
          youtubeUrl: next.youtubeUrl ?? '',
          instagramUrl: next.instagramUrl ?? '',
          facebookUrl: next.facebookUrl ?? '',
          websiteUrl: next.websiteUrl ?? '',
        };

        if (profileId) {
          void updateUserProfileBackend(profileId, payload).catch(() => undefined);
        } else {
          void createUserProfileBackend(payload)
            .then((created) => setProfileId((created as { profileId?: string })?.profileId ?? null))
            .catch(() => undefined);
        }

        return next;
      });
    };

    const toggleContentLike = (contentId: string) => {
      const newLiked = !contentLikes[contentId];
      setContentLikes((current) => ({
        ...current,
        [contentId]: newLiked,
      }));
      void toggleContentLikeBackend(contentId)
        .then(() => getContentStatsBackend(contentId))
        .then((stats) => {
          const item = CONTENT_ITEMS.find((c) => c.id === contentId);
          if (item && stats) item.likes = Number(stats.likeCount ?? 0);
        })
        .catch(() => undefined);
    };

    const toggleForumPostLike = (postId: string) => {
      setForumPostLikes((current) => ({
        ...current,
        [postId]: !current[postId],
      }));
      void toggleForumPostLikeBackend(postId)
        .then((res) => {
          setForumPosts((current) => current.map((p) =>
            p.id === postId ? { ...p, likes: res.likeCount } : p,
          ));
        })
        .catch(() => undefined);
    };

    const toggleReplyLike = (replyId: string) => {
      setReplyLikes((current) => ({
        ...current,
        [replyId]: !current[replyId],
      }));
    };

    const setForumPostLikeState = (postId: string, liked: boolean) => {
      setForumPostLikes((current) => ({
        ...current,
        [postId]: liked,
      }));
    };

    const getContentLikeCount = (contentId: string) => getToggledLikeCount(CONTENT_ITEMS.find((item) => item.id === contentId)?.likes ?? 0, contentLikes, contentId);

    const getForumPostLikeCount = (postId: string) => getToggledLikeCount(forumPosts.find((post) => post.id === postId)?.likes ?? 0, forumPostLikes, postId);

    const getReplyLikeCount = (replyId: string) => getToggledLikeCount(0, replyLikes, replyId);

    const isContentLiked = (contentId: string) => Boolean(contentLikes[contentId]);

    const isForumPostLiked = (postId: string) => Boolean(forumPostLikes[postId]);

    const isReplyLiked = (replyId: string) => Boolean(replyLikes[replyId]);

    const createForumPost = (
      post: Omit<ForumPost, 'id' | 'likes' | 'views' | 'replies' | 'publishedAt' | 'status' | 'approvedUsers'>,
    ) => {
      if (!isAuthenticated) return;
      const createRemote = async () => {
        const createdThread = await createForumThreadBackend({ title: post.title, createdByUserId: user.id });
        const createdMainPost = await createForumPostBackend({
          threadId: createdThread.threadId,
          userId: user.id,
          content: post.content,
        });

        return {
          ...post,
          id: createdThread.threadId,
          backendThreadId: createdThread.threadId,
          backendMainPostId: createdMainPost.postId,
          likes: 0,
          views: 0,
          replies: [],
          publishedAt: (createdMainPost.postedAt || new Date().toISOString()).split('T')[0],
          status: 'published',
          approvedUsers: post.isPrivate ? [user.id] : [],
        } satisfies ForumPost;
      };

      void createRemote()
        .then((newPost) => setForumPosts((current) => [newPost, ...current]))
        .catch(() => {
          const fallback: ForumPost = {
            ...post,
            id: `f${Date.now()}`,
            likes: 0,
            views: 0,
            replies: [],
            publishedAt: new Date().toISOString().split('T')[0],
            status: 'published',
            approvedUsers: post.isPrivate ? [user.id] : [],
          };
          setForumPosts((current) => [fallback, ...current]);
        });
    };

    const login = async (email: string, password: string) => {
      const response = await loginWithBackend(email, password);
      const baseUser: User = {
        id: response.userId || `u-${Date.now()}`,
        name: response.name || email,
        email: response.email || email,
        avatar: generatedAvatar(response.name || email),
        bio: '',
        role: normalizeRole(String(response.role ?? 'ESTUDANTE')),
        subscriptions: [],
        completedQuizzes: [],
        watchHistory: [],
        savedContent: [],
        joinedAt: new Date().toISOString().split('T')[0],
        province: 'Angola',
        isActive: true,
        password,
      };

      const [profile, collections] = await Promise.all([
        getUserProfileByUserIdBackend(baseUser.id).catch(() => null),
        getUserCollectionsBackend(baseUser.id).catch(() => ({ history: baseUser.watchHistory, saved: baseUser.savedContent, subscriptions: baseUser.subscriptions })),
      ]);

      if (profile?.profileId) {
        setProfileId(profile.profileId);
      }

      const nextUser = {
        ...baseUser,
        bio: profile?.bio ?? baseUser.bio,
        province: profile?.region ?? baseUser.province,
        watchHistory: collections.history,
        savedContent: collections.saved,
        subscriptions: collections.subscriptions,
        youtubeUrl: profile?.youtubeUrl ?? '',
        instagramUrl: profile?.instagramUrl ?? '',
        facebookUrl: profile?.facebookUrl ?? '',
        websiteUrl: profile?.websiteUrl ?? '',
      };

      setUser(nextUser);
      setIsAuthenticated(true);
    };

    const register = async (name: string, email: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedName = name.trim();
      if (!normalizedName || !normalizedEmail) {
        throw new Error('Preenche o nome e o email.');
      }
      if (password.trim().length < 6) {
        throw new Error('A palavra-passe deve ter pelo menos 6 caracteres.');
      }

      const response = await registerWithBackend(normalizedName, normalizedEmail, password);
      const newUser: User = {
        id: response.userId || `u${Date.now()}`,
        name: response.name || normalizedName,
        email: response.email || normalizedEmail,
        avatar: generatedAvatar(response.name || normalizedName),
        bio: 'Novo membro da comunidade Economia com História.',
        role: normalizeRole(String(response.role ?? 'ESTUDANTE')),
        subscriptions: [],
        completedQuizzes: [],
        watchHistory: [],
        savedContent: [],
        joinedAt: new Date().toISOString().split('T')[0],
        province: 'Luanda',
        isActive: true,
        password,
      };

      try {
        const createdProfile = await createUserProfileBackend({
          userId: newUser.id,
          name: newUser.name,
          bio: newUser.bio,
          region: newUser.province,
          educationLevel: '',
          ageRange: '',
        });
        setProfileId((createdProfile as { profileId?: string })?.profileId ?? null);
      } catch {
        setProfileId(null);
      }

      MOCK_USERS.push(newUser);
      setUser(newUser);
      setIsAuthenticated(true);
      setForumPosts([...FORUM_POSTS]);
      setDataVersion((value) => value + 1);
    };

    const logout = () => {
      setUser(guestUser);
      setIsAuthenticated(false);
      setAuthToken(null);
      setProfileId(null);
    };

    /* ── Writer Actions ─────────────────────────────────── */
    const mapMediaType = (mt?: string) => {
      if (mt === 'video') return 'VIDEO';
      if (mt === 'podcast') return 'PODCAST';
      return 'TEXT';
    };

    const createContent = async (dto: Parameters<AppContextValue['createContent']>[0]) => {
      const result = await createContentBackend({ ...dto, mediaType: mapMediaType(dto.mediaType), status: dto.status ?? 'DRAFT', authorId: user.id });
      const mapped: ContentItem = {
        id: result.contentId,
        title: dto.title,
        description: dto.description ?? '',
        type: (dto.mediaType as ContentType) ?? 'article',
        category: '',
        authorId: user.id,
        thumbnail: dto.thumbnailUrl ?? '',
        duration: dto.durationSeconds ? `${Math.max(1, Math.floor(dto.durationSeconds / 60))} min` : '',
        views: 0, likes: 0,
        publishedAt: new Date().toISOString().split('T')[0],
        tags: [], isJindungo: dto.isJindungo ?? false,
        featured: false,
        content: dto.sourceUrl ?? '',
        status: (result.status?.toLowerCase() ?? 'draft') as ContentItem['status'],
      };
      CONTENT_ITEMS.unshift(mapped);
      setForumPosts([...FORUM_POSTS]);
    };

    const updateContent = async (contentId: string, dto: Parameters<AppContextValue['updateContent']>[1]) => {
      await updateContentBackend(contentId, { ...dto, mediaType: dto.mediaType ? mapMediaType(dto.mediaType) : undefined });
      const idx = CONTENT_ITEMS.findIndex((c) => c.id === contentId);
      if (idx >= 0) {
        CONTENT_ITEMS[idx] = { ...CONTENT_ITEMS[idx], ...dto as any };
        setForumPosts([...FORUM_POSTS]);
      }
    };

    const submitForReview = async (contentId: string) => {
      const result = await submitContentForReviewBackend(contentId);
      const idx = CONTENT_ITEMS.findIndex((c) => c.id === contentId);
      if (idx >= 0) {
        CONTENT_ITEMS[idx] = { ...CONTENT_ITEMS[idx], status: (result.status?.toLowerCase() ?? 'under_review') as ContentItem['status'] };
        setForumPosts([...FORUM_POSTS]);
      }
    };

    const createQuiz = async (dto: Parameters<AppContextValue['createQuiz']>[0]) => {
      await createQuizBackend(dto);
    };

    const createQuestion = async (dto: Parameters<AppContextValue['createQuestion']>[0]) => {
      await createQuestionBackend(dto);
    };

    currentStyleSheet = getStyles(theme);
    return {
      user,
      isAuthenticated,
      forumPosts,
      dataVersion,
      subscribeToAuthor,
      unsubscribeFromAuthor,
      saveContent,
      unsaveContent,
      addToHistory,
      completeQuiz,
      updateUser,
      createForumPost,
      toggleContentLike,
      toggleForumPostLike,
      toggleReplyLike,
      setForumPostLikeState,
      getContentLikeCount,
      getForumPostLikeCount,
      getReplyLikeCount,
      isContentLiked,
      isForumPostLiked,
      isReplyLiked,
      login,
      register,
      logout,
      theme,
      toggleTheme,
      currentStyles: currentStyleSheet,
      createContent,
      updateContent,
      submitForReview,
      createQuiz,
      createQuestion,
    };
  }, [user, forumPosts, contentLikes, forumPostLikes, replyLikes, isAuthenticated, dataVersion, profileId, theme]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useMobileApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useMobileApp must be used within MobileAppProvider');
  }
  return context;
}

export function useAppStyles() {
  const { theme } = useMobileApp();
  return getStyles(theme);
}

function AppIcon({ color }: { color: string }) {
  return (
    <View style={[styles.appIcon, { backgroundColor: color }]}>
      <Ionicons name="book-outline" size={17} color={COLORS.textSoft} />
    </View>
  );
}

function ScreenHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.headerRow}>
      <View style={{ flex: 1 }}>
        <View style={styles.headerAccentRow}>
          <View style={styles.headerAccentBar} />
          <Text style={styles.pageTitle}>{title}</Text>
        </View>
        {subtitle ? <Text style={styles.pageSubtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

function StatCard({ label, value, color, icon }: { label: string; value: string; color: string; icon?: string }) {
  return (
    <View style={[styles.statCard, { borderColor: color + '33' }]}>
      <View style={[styles.statIconWrap, { backgroundColor: color + '22' }]}>
        <Ionicons name={(icon ?? 'stats-chart') as 'stats-chart'} size={14} color={color} />
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Chip({ label, active, onPress, tone = 'primary' }: { label: string; active?: boolean; onPress?: () => void; tone?: 'primary' | 'muted' | 'gold' | 'green' | 'orange' }) {
  const backgroundColor = active
    ? COLORS.primary
    : tone === 'gold'
      ? COLORS.gold + '22'
      : tone === 'green'
        ? COLORS.green + '22'
        : tone === 'orange'
          ? COLORS.orange + '22'
          : COLORS.surfaceAlt;

  const color = active
    ? '#FFFFFF'
    : tone === 'gold'
      ? COLORS.goldLight
      : tone === 'green'
        ? COLORS.greenLight
        : tone === 'orange'
          ? COLORS.orangeLight
          : COLORS.muted;

  const borderColor = active
    ? COLORS.primaryLight
    : tone === 'gold'
      ? COLORS.gold + '55'
      : tone === 'green'
        ? COLORS.green + '55'
        : tone === 'orange'
          ? COLORS.orange + '55'
          : COLORS.border;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.chip, { backgroundColor, borderColor, opacity: pressed ? 0.8 : 1 }]}>
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </Pressable>
  );
}

function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const label = difficulty === 'facil' ? 'Fácil' : difficulty === 'medio' ? 'Médio' : 'Difícil';
  const tone = difficulty === 'facil' ? 'green' : difficulty === 'medio' ? 'gold' : 'orange';
  return <Chip label={label} tone={tone} />;
}

function TypeBadge({ type }: { type: ContentType }) {
  const config = TYPE_BADGE_STYLES[type];

  return (
    <View style={[styles.cardTypePill, { backgroundColor: config.backgroundColor }]}>
      <Text style={[styles.cardTypePillText, { color: config.textColor }]}>{config.label}</Text>
    </View>
  );
}

function Avatar({ uri, size = 44, highlight = false }: { uri: string; size?: number; highlight?: boolean }) {
  return (
    <View style={[
      { width: size + 4, height: size + 4, borderRadius: (size + 4) / 2, padding: 2 },
      highlight && { backgroundColor: COLORS.primary },
    ]}>
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: COLORS.surfaceAlt }}
        contentFit="cover"
      />
    </View>
  );
}

function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionTitleRow}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={styles.sectionAccent} />
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

function ContentCard({ content, compact = false }: { content: ContentItem; compact?: boolean }) {
  const router = useRouter();
  const { user, getContentLikeCount } = useMobileApp();
  const author = getAuthorById(content.authorId);
  const locked = content.isJindungo && !user.subscriptions.includes(content.authorId);
  const likeCount = getContentLikeCount(content.id);

  return (
    <Pressable
      style={({ pressed }) => [styles.card, compact && styles.compactCard, pressed && styles.pressed]}
      onPress={() => router.push(`/conteudo/${content.id}`)}
    >
      <View style={compact ? styles.compactImageWrap : styles.cardImageWrap}>
        <Image source={{ uri: content.thumbnail }} style={compact ? styles.compactImage : styles.cardImage} contentFit="cover" />
        <View style={styles.cardGradientOverlay} />
        <View style={styles.cardTopBadges}>
          <View style={[styles.cardTypePill, { backgroundColor: TYPE_BADGE_STYLES[content.type].backgroundColor }]}>
            <Text style={[styles.cardTypePillText, { color: TYPE_BADGE_STYLES[content.type].textColor }]}>
              {TYPE_BADGE_STYLES[content.type].label}
            </Text>
          </View>
          {content.isJindungo ? (
            <View style={styles.cardJindungoStack}>
              <View style={styles.cardJindungoPill}>
                <Ionicons name="flame" size={10} color="#fff" />
                <Text style={styles.cardJindungoText}>Jindungo</Text>
              </View>
              {locked ? (
                <View style={styles.cardLockPill}>
                  <Ionicons name="lock-closed" size={9} color="#fff" />
                  <Text style={styles.cardLockText}>Premium</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
        {content.duration ? (
          <View style={styles.cardDurationPill}>
            <Ionicons name="time-outline" size={10} color="rgba(255,255,255,0.9)" />
            <Text style={styles.cardDurationText}>{content.duration}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.cardBody}>
        <View style={styles.cardCategoryWrap}>
          <Text style={styles.cardCategoryPill}>{content.category}</Text>
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {content.title}
        </Text>

        <Pressable style={styles.cardAuthorRow} onPress={() => router.push(`/perfil/${content.authorId}` as any)}>
          <Avatar uri={author?.avatar ?? ''} size={18} />
          <Text style={styles.cardAuthorText} numberOfLines={1}>
            {author?.name}
          </Text>
        </Pressable>

        <View style={styles.cardStatsRow}>
          <Ionicons name="eye-outline" size={11} color={COLORS.muted} />
          <Text style={styles.cardStatText}>{formatViews(content.views)}</Text>
          <Text style={styles.cardStatDot}>·</Text>
          <Ionicons name="heart-outline" size={11} color={COLORS.muted} />
          <Text style={styles.cardStatText}>{formatViews(likeCount)}</Text>
          <Text style={styles.cardStatDot}>·</Text>
          <Text style={styles.cardStatText}>{formatDate(content.publishedAt)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function QuizCard({ quiz }: { quiz: Quiz }) {
  const router = useRouter();
  const diffColor = quiz.difficulty === 'facil' ? COLORS.green : quiz.difficulty === 'medio' ? COLORS.gold : COLORS.orange;

  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={() => router.push(`/quiz/${quiz.id}`)}
    >
      <View style={styles.cardImageWrap}>
        <Image source={{ uri: quiz.thumbnail }} style={styles.cardImage} contentFit="cover" />
        <View style={styles.cardGradientOverlay} />
        <View style={styles.cardTopBadges}>
          <View style={[styles.cardTypePill, { backgroundColor: COLORS.surfaceStrong + 'CC' }]}>
            <Ionicons name="help-circle" size={11} color={COLORS.gold} />
            <Text style={[styles.cardTypePillText, { color: COLORS.gold }]}>Quiz</Text>
          </View>
          <View style={[styles.cardTypePill, { backgroundColor: diffColor + '33', marginLeft: 'auto' }]}>
            <Text style={[styles.cardTypePillText, { color: diffColor }]}>
              {quiz.difficulty === 'facil' ? 'Fácil' : quiz.difficulty === 'medio' ? 'Médio' : 'Difícil'}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {quiz.title}
        </Text>
        <Text style={styles.cardText} numberOfLines={2}>
          {quiz.description}
        </Text>
        <View style={styles.cardStatsRow}>
          <Ionicons name="time-outline" size={12} color={COLORS.muted} />
          <Text style={styles.cardStatText}>{quiz.estimatedTime}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function ForumCard({ post }: { post: ForumPost }) {
  const router = useRouter();
  const author = getUserById(post.authorId);
  const { getForumPostLikeCount } = useMobileApp();
  const likeCount = getForumPostLikeCount(post.id);
  return (
    <Pressable style={({ pressed }) => [styles.forumCard, pressed && styles.pressed]} onPress={() => router.push(`/forum/${post.id}`)}>
      {post.isPinned ? (
        <View style={styles.forumPinnedBar}>
          <Ionicons name="pin" size={11} color={COLORS.gold} />
          <Text style={styles.forumPinnedText}>Fixado</Text>
        </View>
      ) : null}
      <View style={styles.forumCardTop}>
        <Pressable onPress={() => router.push(`/perfil/${post.authorId}` as any)}>
          <Avatar uri={author?.avatar ?? ''} size={38} />
        </Pressable>
        <View style={styles.forumCardContent}>
          <View style={styles.forumTagRow}>
            <View style={[styles.forumCategoryPill, { backgroundColor: post.isPrivate ? COLORS.orange + '22' : COLORS.green + '22' }]}>
              <Ionicons name={post.isPrivate ? 'lock-closed' : 'globe-outline'} size={10} color={post.isPrivate ? COLORS.orangeLight : COLORS.greenLight} />
              <Text style={[styles.forumCategoryText, { color: post.isPrivate ? COLORS.orangeLight : COLORS.greenLight }]}>
                {post.isPrivate ? 'Privado' : 'Aberto'}
              </Text>
            </View>
            <View style={styles.forumCategoryPill}>
              <Text style={styles.forumCategoryText}>{post.category}</Text>
            </View>
          </View>
          <Text style={styles.forumTitle} numberOfLines={2}>
            {post.title}
          </Text>
          {post.content ? (
            <Text style={styles.cardText} numberOfLines={2}>
              {post.content}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.forumFooterRow}>
        <Pressable onPress={() => router.push(`/perfil/${post.authorId}` as any)}>
          <Text style={styles.metaText}>{post.authorName || author?.name || 'Utilizador'}</Text>
        </Pressable>
        <Text style={styles.metaText}>·</Text>
        <Text style={styles.metaText}>{formatDate(post.publishedAt)}</Text>
        <View style={{ flex: 1 }} />
        <View style={styles.forumStatPill}>
          <Ionicons name="eye-outline" size={11} color={COLORS.muted} />
          <Text style={styles.metaText}>{formatViews(post.views)}</Text>
        </View>
        <View style={styles.forumStatPill}>
          <Ionicons name="heart-outline" size={11} color={COLORS.muted} />
          <Text style={styles.metaText}>{formatViews(likeCount)}</Text>
        </View>
        <View style={styles.forumStatPill}>
          <Ionicons name="chatbubble-outline" size={11} color={COLORS.muted} />
          <Text style={styles.metaText}>{post.replies.length}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useMobileApp();
  const isWriter = user.role === 'escritor' || user.role === 'admin' || user.role === 'revisor' || user.role === 'aprovador';
  const current = pathname.startsWith('/explore')
    ? 'explore'
    : pathname.startsWith('/quiz')
      ? 'quiz'
      : pathname.startsWith('/forum')
        ? 'forum'
        : pathname.startsWith('/perfil')
          ? 'perfil'
          : pathname.startsWith('/escritor')
            ? 'escritor'
            : 'home';

  const tabs = [
    { key: 'home', label: 'Início', path: '/', icon: 'home' as const, iconOutline: 'home-outline' as const },
    { key: 'explore', label: 'Explorar', path: '/explore', icon: 'compass' as const, iconOutline: 'compass-outline' as const },
    { key: 'quiz', label: 'Quiz', path: '/quiz', icon: 'help-circle' as const, iconOutline: 'help-circle-outline' as const },
    { key: 'forum', label: 'Fórum', path: '/forum', icon: 'chatbubbles' as const, iconOutline: 'chatbubbles-outline' as const },
    ...(isWriter ? [{ key: 'escritor' as const, label: 'Escritor', path: '/escritor' as const, icon: 'create' as const, iconOutline: 'create-outline' as const }] : []),
    { key: 'perfil', label: 'Perfil', path: '/perfil', icon: 'person' as const, iconOutline: 'person-outline' as const },
  ];

  return (
    <View style={styles.bottomNav}>
      {tabs.map((tab) => {
        const active = current === tab.key;
        return (
          <Pressable
            key={tab.key}
            onPress={() => router.replace(tab.path as any)}
            style={({ pressed }) => [styles.navItem, active && styles.navItemActive, pressed && { opacity: 0.75 }]}
          >
            <View style={[styles.navIconWrap, active && styles.navIconWrapActive]}>
              <Ionicons
                name={active ? tab.icon : tab.iconOutline}
                size={22}
                color={active ? COLORS.text : COLORS.muted}
              />
            </View>
            <Text style={[styles.navLabel, active && styles.navLabelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function PageShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hideNav =
    pathname.startsWith('/conteudo/') || pathname.startsWith('/quiz/') || pathname.startsWith('/forum/') || pathname.startsWith('/escritor/');
  const { theme, toggleTheme } = useMobileApp();
  const s = useAppStyles();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    getUnreadCountBackend().then((r) => setUnreadCount(r.count)).catch(() => {});
  }, [pathname]);

  return (
    <View key={theme} style={{ flex: 1 }}>
      <SafeAreaView style={s.shell} edges={['top']}>
        <View style={s.brandBar}>
          <View style={s.brandLogoWrap}>
            <AppIcon color={COLORS.gold} />
          </View>
          <View style={s.brandCopy}>
            <Text style={s.brandTitle}>Economia com História</Text>
            <Text style={s.brandSubtitle}>Economia · História · Angola</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Pressable style={s.brandBadge} onPress={toggleTheme}>
              <Ionicons name={theme === 'dark' ? 'sunny-outline' : 'moon-outline'} size={18} color={COLORS.text} />
            </Pressable>
            <Pressable style={s.brandBadge} onPress={() => router.push('/notificacoes' as any)}>
              <Ionicons name="notifications-outline" size={18} color={COLORS.text} />
              {unreadCount > 0 ? (
                <View style={{ position: 'absolute', top: -4, right: -4, backgroundColor: COLORS.primary, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
                  <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>
        <View style={s.shellContent}>{children}</View>
        {!hideNav ? <BottomNav /> : null}
      </SafeAreaView>
    </View>
  );
}

export function AppFrame({ children }: { children: ReactNode }) {
  return <PageShell>{children}</PageShell>;
}

export function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user, isAuthenticated } = useMobileApp();
  const featured = CONTENT_ITEMS.find((content) => content.featured) ?? CONTENT_ITEMS[0] ?? HOME_FEATURED_FALLBACK;
  const jindungo = CONTENT_ITEMS.filter((content) => content.isJindungo).slice(0, 4);
  const recent = [...CONTENT_ITEMS].sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt)).slice(0, 4);
  const isWide = width >= 760;

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <ScreenHeader
        title="Início"
        subtitle="Conteúdo educativo sobre economia, história e desenvolvimento em Angola"
        action={<Chip label={isAuthenticated ? `Olá, ${user.name.split(' ')[0]}` : 'Fazer login'} tone="gold" />}
      />

      <View style={styles.heroCard}>
        <Image source={{ uri: featured.thumbnail }} style={styles.heroImage} contentFit="cover" />
        <View style={styles.heroOverlay} />
        <View style={styles.heroContent}>
          <View style={styles.heroRow}>
            <View style={styles.heroFeaturedBadge}>
              <Ionicons name="flame" size={12} color={COLORS.gold} />
              <Text style={styles.heroFeaturedText}>Destaque</Text>
            </View>
            {featured.isJindungo ? (
              <View style={[styles.heroFeaturedBadge, { backgroundColor: COLORS.orange + '33', borderColor: COLORS.orange + '55' }]}>
                <Text style={[styles.heroFeaturedText, { color: COLORS.orangeLight }]}>Jindungo</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.heroTitle}>{featured.title}</Text>
          <Text style={styles.heroText}>{featured.description}</Text>
          <View style={styles.heroActions}>
            <Pressable
              style={styles.heroButtonPrimary}
              onPress={() => (CONTENT_ITEMS.length > 0 ? router.push(`/conteudo/${featured.id}`) : router.push('/explore'))}
            >
              <Ionicons name="play" size={14} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Ver agora</Text>
            </Pressable>
            <Pressable style={styles.heroButtonSecondary} onPress={() => router.push('/explore')}>
              <Text style={styles.heroButtonSecondaryText}>Explorar</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.statGrid}>
        <StatCard label="Conteúdos" value={`${CONTENT_ITEMS.length}+`} color={COLORS.primary} icon="play-circle-outline" />
        <StatCard label="Quizzes" value={String(QUIZZES.length)} color={COLORS.gold} icon="help-circle-outline" />
        <StatCard label="Fórum" value={String(FORUM_POSTS.length)} color={COLORS.green} icon="chatbubbles-outline" />
        <StatCard label="Autores" value={String(AUTHORS.length)} color={COLORS.orange} icon="person-circle-outline" />
      </View>

      <SectionTitle
        title="Jindungo"
        subtitle="Os conteúdos mais quentes e mais comentados"
        action={
          <Pressable onPress={() => router.push('/explore?filter=jindungo')}>
            <Text style={styles.linkText}>Ver todos</Text>
          </Pressable>
        }
      />
      <View style={styles.gridWrap}>
        {jindungo.map((content) => (
          <View key={content.id} style={[styles.gridItem, { width: isWide ? '48%' : '100%' }]}>
            <ContentCard content={content} />
          </View>
        ))}
      </View>

      <SectionTitle title="Explorar por tema" subtitle="Filtra os assuntos que mais queres estudar" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRail}>
        {CATEGORIES.slice(1, 8).map((category, index) => (
          <Chip
            key={category}
            label={category}
            active={index === 0}
            tone={index % 3 === 0 ? 'primary' : index % 3 === 1 ? 'gold' : 'green'}
          />
        ))}
      </ScrollView>

      <View style={styles.gridWrap}>
        {recent.map((content) => (
          <View key={content.id} style={[styles.gridItem, { width: isWide ? '48%' : '100%' }]}>
            <ContentCard content={content} />
          </View>
        ))}
      </View>

      <SectionTitle title="Como funciona" subtitle="Aprende ao teu ritmo e acompanha o teu progresso" />
      <View style={styles.infoGrid}>
        {[
          { title: 'Lê e assiste', text: 'Vídeos, artigos e podcasts com foco na realidade angolana.', color: COLORS.primary },
          { title: 'Faz quizzes', text: 'Testa o que aprendeste e vê as explicações de cada resposta.', color: COLORS.gold },
          { title: 'Debate no fórum', text: 'Partilha ideias, responde a tópicos e acompanha a comunidade.', color: COLORS.green },
        ].map((item) => (
          <View key={item.title} style={styles.infoCard}>
            <View style={[styles.infoDot, { backgroundColor: item.color }]} />
            <Text style={styles.infoTitle}>{item.title}</Text>
            <Text style={styles.infoText}>{item.text}</Text>
          </View>
        ))}
      </View>

      <SectionTitle title="Especialistas" subtitle="Autores que acompanhas na plataforma" />
      <View style={styles.authorGrid}>
        {AUTHORS.map((author) => (
          <View key={author.id} style={[styles.authorCard, { width: isWide ? '48%' : '100%' }]}>
            <View style={styles.authorTop}>
              <Avatar uri={author.avatar} />
                <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.authorName}>{author.name}</Text>
                <Text style={styles.authorMeta}>{author.specialty}</Text>
              </View>
            </View>
            <Text style={styles.authorBio} numberOfLines={3}>
              {author.bio}
            </Text>
            <View style={styles.cardFooter}>
              <Text style={styles.metaText}>{formatViews(author.subscribers)} subs.</Text>
              <Text style={styles.metaText}>{author.institution}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export function ExploreScreen() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { getContentLikeCount } = useMobileApp();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [typeFilter, setTypeFilter] = useState<'all' | ContentType>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'liked'>('recent');
  const [jindungoOnly, setJindungoOnly] = useState(false);
  const isWide = width >= 760;

  const filtered = useMemo(() => {
    let items = [...CONTENT_ITEMS];
    if (jindungoOnly) items = items.filter((item) => item.isJindungo);
    if (activeCategory !== 'Todos') items = items.filter((item) => item.category === activeCategory);
    if (typeFilter !== 'all') items = items.filter((item) => item.type === typeFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter((item) => {
        const author = getAuthorById(item.authorId);
        return item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          (author && author.name.toLowerCase().includes(q));
      });
    }

    if (sortBy === 'popular') items.sort((a, b) => b.views - a.views);
    else if (sortBy === 'liked') items.sort((a, b) => getContentLikeCount(b.id) - getContentLikeCount(a.id));
    else items.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));

    return items;
  }, [activeCategory, getContentLikeCount, jindungoOnly, search, sortBy, typeFilter]);

  const matchedAuthor = useMemo(() => {
    if (!search.trim()) return null;
    const q = search.toLowerCase();
    return AUTHORS.find((a) => a.name.toLowerCase().includes(q) || a.specialty.toLowerCase().includes(q));
  }, [search]);

  const matchedUsers = useMemo(() => {
    if (!search.trim()) return [];
    const q = search.toLowerCase();
    return MOCK_USERS.filter((u) => u.name.toLowerCase().includes(q));
  }, [search]);

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <ScreenHeader title="Explorar" subtitle="Vídeos, artigos e podcasts sobre economia e sociedade angolana" />

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Pesquisar por título, tema, palavra-chave ou autor"
          placeholderTextColor={COLORS.muted}
          style={styles.searchInput}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')}>
            <Text style={styles.clearText}>Limpar</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.filterRow}>
        <Pressable style={[styles.filterButton, jindungoOnly && styles.filterButtonActive]} onPress={() => setJindungoOnly((value) => !value)}>
          <Text style={[styles.filterButtonText, jindungoOnly && styles.filterButtonTextActive]}>Jindungo</Text>
        </Pressable>
        {(['all', 'video', 'article', 'podcast'] as const).map((value) => {
          const label = value === 'all' ? 'Todos' : value === 'video' ? 'Vídeos' : value === 'article' ? 'Artigos' : 'Podcasts';
          const active = typeFilter === value;
          return (
            <Pressable key={value} style={[styles.filterButton, active && styles.filterButtonActive]} onPress={() => setTypeFilter(value)}>
              <Text style={[styles.filterButtonText, active && styles.filterButtonTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRail}>
        {CATEGORIES.map((category) => (
          <Chip key={category} label={category} active={activeCategory === category} onPress={() => setActiveCategory(category)} />
        ))}
      </ScrollView>

      <View style={styles.filterRow}>
        {[
          { key: 'recent', label: 'Mais recentes' },
          { key: 'popular', label: 'Mais vistos' },
          { key: 'liked', label: 'Mais curtidos' },
        ].map((option) => (
          <Pressable key={option.key} style={[styles.sortButton, sortBy === option.key && styles.sortButtonActive]} onPress={() => setSortBy(option.key as typeof sortBy)}>
            <Text style={[styles.sortButtonText, sortBy === option.key && styles.sortButtonTextActive]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>

      {matchedAuthor ? (
        <Pressable style={styles.authorCard} onPress={() => router.push(`/autor/${matchedAuthor.id}` as any)}>
          <View style={styles.authorTop}>
            <Avatar uri={matchedAuthor.avatar} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.authorName}>{matchedAuthor.name}</Text>
              <Text style={styles.authorMeta}>{matchedAuthor.specialty}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
          </View>
        </Pressable>
      ) : null}

      {matchedUsers.length > 0 ? (
        <View style={{ marginBottom: 12 }}>
          <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>Utilizadores</Text>
          {matchedUsers.map((u) => (
            <Pressable key={u.id} style={styles.authorCard} onPress={() => router.push(`/perfil/${u.id}` as any)}>
              <View style={styles.authorTop}>
                <Avatar uri={u.avatar} size={40} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.authorName}>{u.name}</Text>
                  <Text style={styles.authorMeta}>{u.province} • {u.role === 'escritor' ? 'Escritor' : 'Utilizador'}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={COLORS.muted} />
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}

      <Text style={styles.resultsText}>{filtered.length} resultado{filtered.length === 1 ? '' : 's'}</Text>

      <View style={styles.gridWrap}>
        {filtered.length > 0 ? (
          filtered.map((content) => (
            <View key={content.id} style={[styles.gridItem, { width: isWide ? '48%' : '100%' }]}>
              <ContentCard content={content} />
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Nenhum resultado encontrado</Text>
            <Text style={styles.emptyText}>Ajusta os filtros ou procura por outro termo.</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

export function QuizScreen() {
  const [activeTab, setActiveTab] = useState<'quizzes' | 'ranking'>('quizzes');
  const { user } = useMobileApp();
  const [rankingData, setRankingData] = useState<RankingEntry[]>([]);
  const [rankingLoading, setRankingLoading] = useState(false);
  const ranking = rankingData.length > 0 ? rankingData : [...RANKING].sort((a, b) => b.points - a.points);
  const currentRank = ranking.findIndex((entry) => entry.userId === user.id) + 1;

  const loadRanking = useCallback(() => {
    setRankingLoading(true);
    getQuizRankingBackend()
      .then((data) => setRankingData(data.map((r, i) => ({
        userId: r.userId,
        userName: r.userName,
        userAvatar: r.userAvatar,
        points: r.points,
        quizzesCompleted: r.quizzesCompleted,
        badge: i === 0 ? 'ouro' : i === 1 ? 'prata' : i === 2 ? 'bronze' : 'participante',
      } as RankingEntry))))
      .catch(() => setRankingData([]))
      .finally(() => setRankingLoading(false));
  }, []);

  useEffect(() => { loadRanking(); }, [loadRanking]);

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <ScreenHeader title="Quiz" subtitle="Testa os teus conhecimentos e acompanha o ranking da comunidade" />

      <View style={styles.segmentRow}>
        <Pressable style={[styles.segmentButton, activeTab === 'quizzes' && styles.segmentButtonActive]} onPress={() => setActiveTab('quizzes')}>
          <Text style={[styles.segmentText, activeTab === 'quizzes' && styles.segmentTextActive]}>Quizzes</Text>
        </Pressable>
        <Pressable style={[styles.segmentButton, activeTab === 'ranking' && styles.segmentButtonActive]} onPress={() => setActiveTab('ranking')}>
          <Text style={[styles.segmentText, activeTab === 'ranking' && styles.segmentTextActive]}>Ranking</Text>
        </Pressable>
      </View>

      {activeTab === 'quizzes' ? (
        <>
          <View style={styles.statGrid}>
            <StatCard label="Completos" value={String(user.completedQuizzes.length)} color={COLORS.primary} />
            <StatCard label="Disponíveis" value={String(QUIZZES.length)} color={COLORS.gold} />
            <StatCard label="Progresso" value={`${QUIZZES.length > 0 ? Math.round((user.completedQuizzes.length / QUIZZES.length) * 100) : 0}%`} color={COLORS.green} />
            <StatCard label="Ranking" value={`#${currentRank || '-'}`} color={COLORS.orange} />
          </View>

          <View style={styles.gridWrap}>
            {QUIZZES.map((quiz) => (
              <View key={quiz.id} style={[styles.gridItem, { width: '100%' }]}>
                <QuizCard quiz={quiz} />
              </View>
            ))}
          </View>
        </>
      ) : (
        <View>
          <View style={styles.rankCard}>
            <Text style={styles.rankTitle}>A tua posição</Text>
            <Text style={styles.rankText}>#{currentRank} com {ranking.find((entry) => entry.userId === user.id)?.points ?? 0} pontos</Text>
          </View>
          {rankingLoading ? (
            <Text style={[styles.emptySubtitle, { marginTop: 20 }]}>A carregar ranking...</Text>
          ) : (
            <View style={styles.leaderboard}>
              {ranking.map((entry, index) => {
                const current = entry.userName ? { name: entry.userName, avatar: entry.userAvatar ?? '', province: '' } : getUserById(entry.userId);
                const badgeLabel = entry.badge === 'ouro' ? 'Ouro' : entry.badge === 'prata' ? 'Prata' : entry.badge === 'bronze' ? 'Bronze' : 'Participante';
                const badgeTone = entry.badge === 'ouro' ? 'gold' : entry.badge === 'prata' ? 'muted' : entry.badge === 'bronze' ? 'orange' : 'primary';
                return (
                  <View key={entry.userId} style={styles.leaderRow}>
                    <Text style={styles.rankNumber}>{index + 1}</Text>
                    <Avatar uri={current?.avatar ?? ''} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.authorName}>{current?.name ?? entry.userName}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Chip label={badgeLabel} tone={badgeTone} />
                      <Text style={styles.pointsText}>{entry.points} pts</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

export function ForumScreen() {
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'views'>('recent');
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Inflação');
  const [privateTopic, setPrivateTopic] = useState(false);
  const [tags, setTags] = useState('');
  const [error, setError] = useState('');
  const { forumPosts, createForumPost, user, getForumPostLikeCount } = useMobileApp();

  const filtered = useMemo(() => {
    return [...forumPosts]
      .filter((post) => activeCategory === 'Todos' || post.category === activeCategory)
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        if (sortBy === 'popular') return getForumPostLikeCount(b.id) - getForumPostLikeCount(a.id);
        if (sortBy === 'views') return b.views - a.views;
        return +new Date(b.publishedAt) - +new Date(a.publishedAt);
      });
  }, [activeCategory, forumPosts, getForumPostLikeCount, sortBy]);

  const submit = () => {
    setError('');
    if (!title.trim()) {
      setError('O título é obrigatório.');
      return;
    }
    if (!content.trim()) {
      setError('O conteúdo é obrigatório.');
      return;
    }
    createForumPost({
      title: title.trim(),
      content: content.trim(),
      authorId: user.id,
      category,
      isPinned: false,
      tags: tags.split(',').map((item) => item.trim()).filter(Boolean),
      isPrivate: privateTopic,
    });
    setTitle('');
    setContent('');
    setCategory('Inflação');
    setTags('');
    setPrivateTopic(false);
    setShowComposer(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <ScreenHeader title="Fórum" subtitle="Debate e partilha com a comunidade" action={<Pressable style={styles.primaryButtonSmall} onPress={() => setShowComposer(true)}><Text style={styles.primaryButtonText}>Novo tópico</Text></Pressable>} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRail}>
        {['Todos', ...CATEGORIES.slice(1, 7)].map((item) => (
          <Chip key={item} label={item} active={activeCategory === item} onPress={() => setActiveCategory(item)} />
        ))}
      </ScrollView>

      <View style={styles.filterRow}>
        {[
          { key: 'recent', label: 'Recentes' },
          { key: 'popular', label: 'Populares' },
          { key: 'views', label: 'Mais vistos' },
        ].map((option) => (
          <Pressable key={option.key} style={[styles.sortButton, sortBy === option.key && styles.sortButtonActive]} onPress={() => setSortBy(option.key as typeof sortBy)}>
            <Text style={[styles.sortButtonText, sortBy === option.key && styles.sortButtonTextActive]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.gridWrap}>
        {filtered.map((post) => (
          <View key={post.id} style={[styles.gridItem, { width: '100%' }]}>
            <ForumCard post={post} />
          </View>
        ))}
      </View>

      <Modal visible={showComposer} transparent animationType="fade" onRequestClose={() => setShowComposer(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Novo tópico</Text>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Título" placeholderTextColor={COLORS.muted} />
            <TextInput style={styles.input} value={category} onChangeText={setCategory} placeholder="Categoria" placeholderTextColor={COLORS.muted} />
            <TextInput style={[styles.input, styles.inputMultiline]} value={content} onChangeText={setContent} placeholder="Conteúdo" placeholderTextColor={COLORS.muted} multiline numberOfLines={5} textAlignVertical="top" />
            <TextInput style={styles.input} value={tags} onChangeText={setTags} placeholder="Tags separadas por vírgula" placeholderTextColor={COLORS.muted} />
            <Pressable style={styles.toggleRow} onPress={() => setPrivateTopic((value) => !value)}>
              <View style={[styles.toggleTrack, privateTopic && { backgroundColor: COLORS.primary }]}>
                <View style={[styles.toggleKnob, privateTopic && { transform: [{ translateX: 20 }] }]} />
              </View>
              <Text style={styles.toggleLabel}>{privateTopic ? 'Tópico privado' : 'Tópico aberto'}</Text>
            </Pressable>
            <View style={styles.modalActions}>
              <Pressable style={styles.secondaryButton} onPress={() => setShowComposer(false)}>
                <Text style={styles.secondaryButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable style={styles.primaryButton} onPress={submit}>
                <Text style={styles.primaryButtonText}>Publicar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

export function ProfileScreen() {
  const router = useRouter();
  const { user, isAuthenticated, updateUser, login, register, logout } = useMobileApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'saved' | 'quizzes' | 'settings'>('overview');
  const [editing, setEditing] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const watched = CONTENT_ITEMS.filter((item) => user.watchHistory.includes(item.id));
  const saved = CONTENT_ITEMS.filter((item) => user.savedContent.includes(item.id));
  const completed = QUIZZES.filter((quiz) => user.completedQuizzes.includes(quiz.id));
  const subscribed = AUTHORS.filter((author) => user.subscriptions.includes(author.id));
  const [notifPrefs, setNotifPrefs] = useState<Record<string, boolean>>({ contentNotif: true, forumNotif: true, recommend: true });
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [fetchedProfile, setFetchedProfile] = useState<{ profileId?: string; youtubeUrl?: string; instagramUrl?: string; facebookUrl?: string; websiteUrl?: string } | null>(null);
  const [editingSocial, setEditingSocial] = useState(false);
  const [formYoutube, setFormYoutube] = useState('');
  const [formInstagram, setFormInstagram] = useState('');
  const [formFacebook, setFormFacebook] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [savingSocial, setSavingSocial] = useState(false);

  useEffect(() => {
    setName(user.name);
    setBio(user.bio);
  }, [user.bio, user.name]);

  useEffect(() => {
    if (!isAuthenticated) return;
    getUserProfileByUserIdBackend(user.id).then((p) => {
      setFetchedProfile(p);
      setFormYoutube(p?.youtubeUrl ?? '');
      setFormInstagram(p?.instagramUrl ?? '');
      setFormFacebook(p?.facebookUrl ?? '');
      setFormWebsite(p?.websiteUrl ?? '');
    }).catch(() => {});
  }, [isAuthenticated, user.id]);

  const saveProfile = () => {
    updateUser({ name, bio });
    setEditing(false);
  };

  const handleForgotPassword = async () => {
    if (!forgotEmail.trim()) return;
    setForgotLoading(true);
    setForgotMessage('');
    try {
      await forgotPasswordBackend(forgotEmail.trim());
    } catch {}
    setForgotMessage('Se o email existir, receberás um link de recuperação.');
    setForgotLoading(false);
  };

  const submitAuth = async () => {
    setAuthError('');
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError('Preenche email e palavra-passe.');
      return;
    }

    if (authMode === 'register' && !authName.trim()) {
      setAuthError('Preenche o nome para criar conta.');
      return;
    }

    try {
      if (authMode === 'login') {
        await login(authEmail, authPassword);
      } else {
        await register(authName, authEmail, authPassword);
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : authMode === 'login'
        ? 'Não foi possível entrar. Verifica o email e a palavra-passe.'
        : 'Não foi possível criar conta. Verifica os dados enviados.');
      return;
    }

    setAuthEmail('');
    setAuthPassword('');
    setAuthName('');
    setAuthMode('login');
  };

  if (!isAuthenticated) {
    return (
      <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Perfil" subtitle="Inicia sessão para personalizar a tua conta e acompanhar progresso" />

        <View style={styles.authPanel}>
          <View style={styles.authTabRow}>
            <Pressable style={[styles.authTab, authMode === 'login' && styles.authTabActive]} onPress={() => setAuthMode('login')}>
              <Text style={[styles.authTabText, authMode === 'login' && styles.authTabTextActive]}>Entrar</Text>
            </Pressable>
            <Pressable style={[styles.authTab, authMode === 'register' && styles.authTabActive]} onPress={() => setAuthMode('register')}>
              <Text style={[styles.authTabText, authMode === 'register' && styles.authTabTextActive]}>Cadastrar</Text>
            </Pressable>
          </View>

          {authMode === 'register' ? (
            <TextInput
              style={styles.input}
              value={authName}
              onChangeText={setAuthName}
              placeholder="Nome completo"
              placeholderTextColor={COLORS.muted}
            />
          ) : null}

          <TextInput
            style={styles.input}
            value={authEmail}
            onChangeText={setAuthEmail}
            placeholder="Email"
            placeholderTextColor={COLORS.muted}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <TextInput
            style={styles.input}
            value={authPassword}
            onChangeText={setAuthPassword}
            placeholder="Palavra-passe"
            placeholderTextColor={COLORS.muted}
            secureTextEntry
          />

          {authMode === 'login' ? (
            <Pressable onPress={() => { setShowForgot(true); setForgotEmail(authEmail); setForgotMessage(''); }} style={{ alignSelf: 'flex-end', marginTop: 4 }}>
              <Text style={{ fontSize: 12, color: COLORS.primaryLight, fontWeight: '600' }}>Esqueceu a senha?</Text>
            </Pressable>
          ) : null}

          {authError ? <Text style={styles.errorText}>{authError}</Text> : null}

          <Pressable style={styles.primaryButton} onPress={submitAuth}>
            <Text style={styles.primaryButtonText}>{authMode === 'login' ? 'Entrar' : 'Criar conta'}</Text>
          </Pressable>
        </View>

        <Modal visible={showForgot} transparent animationType="fade" onRequestClose={() => setShowForgot(false)}>
          <Pressable style={styles.modalOverlay} onPress={() => setShowForgot(false)}>
            <Pressable style={styles.modalBody} onPress={() => {}}>
              <Text style={styles.writerSectionTitle}>Recuperar senha</Text>
              <Text style={[styles.metaText, { marginBottom: 12 }]}>Insere o teu email para receberes um link de recuperação.</Text>
              <TextInput
                style={styles.input}
                value={forgotEmail}
                onChangeText={setForgotEmail}
                placeholder="Email"
                placeholderTextColor={COLORS.muted}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              {forgotMessage ? <Text style={[styles.metaText, { color: COLORS.green, marginTop: 8 }]}>{forgotMessage}</Text> : null}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                <Pressable style={[styles.primaryButton, { flex: 1, opacity: forgotLoading ? 0.6 : 1 }]} onPress={handleForgotPassword} disabled={forgotLoading}>
                  <Text style={styles.primaryButtonText}>{forgotLoading ? 'A enviar...' : 'Enviar'}</Text>
                </Pressable>
                <Pressable style={[styles.primaryButton, { flex: 1, backgroundColor: COLORS.surfaceStrong }]} onPress={() => setShowForgot(false)}>
                  <Text style={[styles.primaryButtonText, { color: COLORS.text }]}>Fechar</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <ScreenHeader title="Perfil" subtitle="Acompanha o teu progresso e personaliza a tua conta" />

      <View style={styles.profileHero}>
        <View style={styles.profileBanner} />
        <View style={styles.profileTop}>
          <Avatar uri={user.avatar} size={76} />
          <View style={{ flex: 1, minWidth: 0 }}>
            {editing ? (
              <TextInput style={styles.profileInput} value={name} onChangeText={setName} />
            ) : (
              <Text style={styles.profileName}>{user.name}</Text>
            )}
            <Text style={styles.authorMeta}>{user.province} • Desde {formatDate(user.joinedAt)}</Text>
          </View>
        </View>
        <View style={styles.profileActions}>
          <Pressable style={styles.secondaryButton} onPress={() => setEditing((value) => !value)}>
            <Text style={styles.secondaryButtonText}>{editing ? 'Fechar' : 'Editar'}</Text>
          </Pressable>
          <Pressable style={styles.outlineDangerButton} onPress={logout}>
            <Text style={styles.outlineDangerText}>Sair</Text>
          </Pressable>
        </View>
        {editing ? (
          <TextInput style={[styles.input, { marginTop: 12 }]} multiline value={bio} onChangeText={setBio} />
        ) : (
          <Text style={styles.authorBio}>{user.bio}</Text>
        )}
        {editing ? (
          <Pressable style={[styles.primaryButton, { marginTop: 12 }]} onPress={saveProfile}>
            <Text style={styles.primaryButtonText}>Guardar alterações</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.statGrid}>
        <StatCard label="Vistos" value={String(user.watchHistoryCount ?? watched.length)} color={COLORS.primary} />
        <StatCard label="Quizzes" value={String(user.completedQuizzesCount ?? completed.length)} color={COLORS.gold} />
        <StatCard label="Subscrições" value={String(user.subscriptionsCount ?? subscribed.length)} color={COLORS.green} />
        <StatCard label="Guardados" value={String(saved.length)} color={COLORS.orange} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.profileSegmentRail}>
        {[
          ['overview', 'Visão geral'],
          ['history', 'Histórico'],
          ['saved', 'Guardados'],
          ['quizzes', 'Quizzes'],
          ['settings', 'Definições'],
        ].map(([key, label]) => (
          <Pressable key={key} style={[styles.profileSegmentButton, activeTab === key && styles.segmentButtonActive]} onPress={() => setActiveTab(key as typeof activeTab)}>
            <Text style={[styles.segmentText, activeTab === key && styles.segmentTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {activeTab === 'overview' ? (
        <View style={styles.panel}>
          <SectionTitle title="Progresso" subtitle="Quizzes já completados" />
          {QUIZZES.map((quiz) => {
            const done = user.completedQuizzes.includes(quiz.id);
            return (
              <View key={quiz.id} style={styles.progressRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.progressTitle}>{quiz.title}</Text>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: done ? '100%' : '18%', backgroundColor: done ? COLORS.green : COLORS.primary }]} />
                  </View>
                </View>
                <Text style={[styles.progressState, { color: done ? COLORS.green : COLORS.gold }]}>{done ? 'Completo' : 'Pendente'}</Text>
              </View>
            );
          })}

          {subscribed.length > 0 ? (
            <>
              <SectionTitle title="Autores subscritos" subtitle="Segue os especialistas que acompanhas" />
              {subscribed.map((author) => (
                <View key={author.id} style={styles.subscribedRow}>
                  <Avatar uri={author.avatar} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.authorName}>{author.name}</Text>
                    <Text style={styles.authorMeta}>{author.specialty}</Text>
                  </View>
                </View>
              ))}
            </>
          ) : null}
        </View>
      ) : null}

      {activeTab === 'history' ? (
        <View style={styles.panel}>
          {watched.length > 0 ? watched.map((content) => <ContentCard key={content.id} content={content} compact />) : <Text style={styles.emptyText}>Ainda não viste nenhum conteúdo.</Text>}
        </View>
      ) : null}

      {activeTab === 'saved' ? (
        <View style={styles.panel}>
          {saved.length > 0 ? (
            saved.map((content) => (
              <View key={content.id} style={{ marginBottom: 12 }}>
                <ContentCard content={content} compact />
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>Nenhum conteúdo guardado ainda.</Text>
          )}
        </View>
      ) : null}

      {activeTab === 'quizzes' ? (
        <View style={styles.panel}>
          {completed.length > 0 ? completed.map((quiz) => <QuizCard key={quiz.id} quiz={quiz} />) : <Text style={styles.emptyText}>Ainda não completaste quizzes.</Text>}
        </View>
      ) : null}

      {activeTab === 'settings' ? (
        <View style={styles.panel}>
          <Text style={styles.sectionTitle}>Definições</Text>
          <Text style={styles.sectionSubtitle}>Ajustes rápidos da experiência móvel</Text>
          {([
            { key: 'contentNotif', label: 'Notificações de novos conteúdos', desc: 'Recebe alertas dos teus autores subscritos' },
            { key: 'forumNotif', label: 'Respostas do fórum', desc: 'Notificações quando respondem aos teus tópicos' },
            { key: 'recommend', label: 'Recomendações personalizadas', desc: 'Sugestões de conteúdo baseadas nos teus interesses' },
          ] as const).map(({ key, label, desc }) => (
            <View key={key} style={styles.settingRow}>
              <View>
                <Text style={styles.settingTitle}>{label}</Text>
                <Text style={styles.settingText}>{desc}</Text>
              </View>
              <Switch
                value={notifPrefs[key]}
                onValueChange={(val) => {
                  setNotifPrefs((prev) => ({ ...prev, [key]: val }));
                  if (key === 'contentNotif') {
                    user.subscriptions.forEach((authorId) => {
                      updateSubscriptionNotifPrefBackend(user.id, authorId, val ? 'ALL' : 'NONE').catch(() => {});
                    });
                  }
                }}
                trackColor={{ false: COLORS.border, true: COLORS.gold }}
                thumbColor={notifPrefs[key] ? COLORS.text : COLORS.muted}
              />
            </View>
          ))}

          <View style={styles.writerFormDivider} />

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Text style={styles.sectionTitle}>Redes Sociais</Text>
              <Text style={styles.sectionSubtitle}>Ligações externas do teu perfil</Text>
            </View>
            <Pressable onPress={() => setEditingSocial(!editingSocial)} style={{ padding: 4 }}>
              <Ionicons name={editingSocial ? 'close' : 'create-outline'} size={20} color={COLORS.primary} />
            </Pressable>
          </View>
          {editingSocial ? (
            <>
              {[
                { label: 'YouTube', value: formYoutube, setter: setFormYoutube, icon: 'logo-youtube' as const, placeholder: 'https://youtube.com/...' },
                { label: 'Instagram', value: formInstagram, setter: setFormInstagram, icon: 'logo-instagram' as const, placeholder: 'https://instagram.com/...' },
                { label: 'Facebook', value: formFacebook, setter: setFormFacebook, icon: 'logo-facebook' as const, placeholder: 'https://facebook.com/...' },
                { label: 'Website', value: formWebsite, setter: setFormWebsite, icon: 'link-outline' as const, placeholder: 'https://...' },
              ].map(({ label, value, setter, icon, placeholder }) => (
                <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                  <Ionicons name={icon} size={16} color={COLORS.muted} />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={value}
                    onChangeText={setter}
                    placeholder={placeholder}
                    placeholderTextColor={COLORS.muted}
                    autoCapitalize="none"
                  />
                </View>
              ))}
              <Pressable
                style={[styles.primaryButton, { marginTop: 12, opacity: savingSocial ? 0.6 : 1 }]}
                disabled={savingSocial}
                onPress={async () => {
                  if (!fetchedProfile?.profileId) return;
                  setSavingSocial(true);
                  try {
                    await updateUserProfileBackend(fetchedProfile.profileId, {
                      userId: user.id,
                      bio: user.bio,
                      region: user.province,
                      educationLevel: '',
                      ageRange: '',
                      youtubeUrl: formYoutube,
                      instagramUrl: formInstagram,
                      facebookUrl: formFacebook,
                      websiteUrl: formWebsite,
                    });
                    setFetchedProfile((prev) => prev ? { ...prev, youtubeUrl: formYoutube, instagramUrl: formInstagram, facebookUrl: formFacebook, websiteUrl: formWebsite } : prev);
                    updateUser({ youtubeUrl: formYoutube, instagramUrl: formInstagram, facebookUrl: formFacebook, websiteUrl: formWebsite });
                    setEditingSocial(false);
                  } catch {
                    Alert.alert('Erro', 'Falha ao guardar redes sociais.');
                  } finally {
                    setSavingSocial(false);
                  }
                }}
              >
                <Text style={styles.primaryButtonText}>{savingSocial ? 'A guardar...' : 'Guardar'}</Text>
              </Pressable>
            </>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
              {(fetchedProfile?.youtubeUrl || user.youtubeUrl) ? (
                <Pressable onPress={() => router.push((fetchedProfile?.youtubeUrl || user.youtubeUrl!) as any)}>
                  <Ionicons name="logo-youtube" size={24} color="#FF0000" />
                </Pressable>
              ) : null}
              {(fetchedProfile?.instagramUrl || user.instagramUrl) ? (
                <Pressable onPress={() => router.push((fetchedProfile?.instagramUrl || user.instagramUrl!) as any)}>
                  <Ionicons name="logo-instagram" size={24} color="#E4405F" />
                </Pressable>
              ) : null}
              {(fetchedProfile?.facebookUrl || user.facebookUrl) ? (
                <Pressable onPress={() => router.push((fetchedProfile?.facebookUrl || user.facebookUrl!) as any)}>
                  <Ionicons name="logo-facebook" size={24} color="#1877F2" />
                </Pressable>
              ) : null}
              {(fetchedProfile?.websiteUrl || user.websiteUrl) ? (
                <Pressable onPress={() => router.push((fetchedProfile?.websiteUrl || user.websiteUrl!) as any)}>
                  <Ionicons name="link-outline" size={24} color={COLORS.primary} />
                </Pressable>
              ) : null}
            </View>
          )}
        </View>
      ) : null}

      <Pressable
        style={[styles.secondaryButton, { marginTop: 12, alignSelf: 'flex-start' }]}
        onPress={() => router.push('/subscricoes')}
      >
        <Text style={styles.secondaryButtonText}>Ver subscrições</Text>
      </Pressable>
    </ScrollView>
  );
}

export function PublicProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user: currentUser, isAuthenticated, subscribeToAuthor, unsubscribeFromAuthor } = useMobileApp();
  const profileUser = useMemo(() => getUserById(id ?? ''), [id]);
  const authorContent = useMemo(() => profileUser ? CONTENT_ITEMS.filter((item) => item.authorId === profileUser.id) : [], [profileUser]);
  const isOwn = isAuthenticated && currentUser.id === profileUser?.id;
  const isSubscribed = isAuthenticated && profileUser ? currentUser.subscriptions.includes(profileUser.id) : false;
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingSocial, setEditingSocial] = useState(false);
  const [formYoutube, setFormYoutube] = useState('');
  const [formInstagram, setFormInstagram] = useState('');
  const [formFacebook, setFormFacebook] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [fetchedProfile, setFetchedProfile] = useState<{ profileId?: string; avatarUrl?: string; youtubeUrl?: string; instagramUrl?: string; facebookUrl?: string; websiteUrl?: string } | null>(null);
  const [updatingAvatar, setUpdatingAvatar] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoadingProfile(true);
    getUserProfileByUserIdBackend(id).then((p) => {
      setFetchedProfile(p);
      setFormYoutube(p?.youtubeUrl ?? '');
      setFormInstagram(p?.instagramUrl ?? '');
      setFormFacebook(p?.facebookUrl ?? '');
      setFormWebsite(p?.websiteUrl ?? '');
    }).catch(() => {}).finally(() => setLoadingProfile(false));
  }, [id]);

  useEffect(() => {
    if (fetchedProfile) {
      setFormYoutube(fetchedProfile?.youtubeUrl ?? '');
      setFormInstagram(fetchedProfile?.instagramUrl ?? '');
      setFormFacebook(fetchedProfile?.facebookUrl ?? '');
      setFormWebsite(fetchedProfile?.websiteUrl ?? '');
    }
  }, [fetchedProfile]);

  const handleSaveSocial = async () => {
    if (!profileUser || !fetchedProfile?.profileId) return;
    setSavingProfile(true);
    try {
      await updateUserProfileBackend(fetchedProfile.profileId, {
        userId: profileUser.id,
        name: profileUser.name,
        bio: profileUser.bio,
        region: profileUser.province,
        educationLevel: '',
        ageRange: '',
        youtubeUrl: formYoutube,
        instagramUrl: formInstagram,
        facebookUrl: formFacebook,
        websiteUrl: formWebsite,
      });
      setFetchedProfile((prev) => prev ? { ...prev, youtubeUrl: formYoutube, instagramUrl: formInstagram, facebookUrl: formFacebook, websiteUrl: formWebsite } : prev);
      setEditingSocial(false);
    } catch {
      Alert.alert('Erro', 'Falha ao guardar redes sociais.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePickAvatar = async () => {
    if (!isOwn || !profileUser || !fetchedProfile?.profileId) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8, base64: false });
      if (result.canceled || !result.assets[0]) return;
      setUpdatingAvatar(true);
      const uri = result.assets[0].uri;
      const formData = new FormData();
      formData.append('file', { uri, type: 'image/jpeg', name: 'avatar.jpg' } as any);
      const token = authToken ?? globalThis.localStorage?.getItem(AUTH_TOKEN_KEY);
      const response = await fetch(`${API_BASE}/v1/profiles/${fetchedProfile.profileId}/avatar`, { method: 'POST', body: formData, headers: { 'Authorization': `Bearer ${token}` } });
      const json = await response.json();
      if (json.avatarUrl) {
        setFetchedProfile((prev) => prev ? { ...prev, avatarUrl: json.avatarUrl } : prev);
      }
    } catch (e) { console.error(e); Alert.alert('Erro', 'Falha ao atualizar avatar.'); }
    finally { setUpdatingAvatar(false); }
  };

  if (!profileUser) {
    return (
      <View style={[styles.pagePad, { flex: 1, justifyContent: 'center', alignItems: 'center' }]}>
        <Ionicons name="person-outline" size={48} color={COLORS.muted} />
        <Text style={[styles.emptySubtitle, { marginTop: 12 }]}>Utilizador não encontrado</Text>
        <Pressable style={[styles.primaryButton, { marginTop: 16 }]} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </Pressable>
        <ScreenHeader title={profileUser.name} subtitle={`${profileUser.province} • Desde ${formatDate(profileUser.joinedAt)}`} />
      </View>

      <View style={styles.profileHero}>
        <View style={styles.profileBanner} />
        <View style={styles.profileTop}>
          <Pressable onPress={isOwn ? handlePickAvatar : undefined}>
            <Avatar uri={fetchedProfile?.avatarUrl ?? profileUser.avatar} size={76} />
            {isOwn && updatingAvatar ? <ActivityIndicator size="small" color={COLORS.primary} style={{ position: 'absolute', top: 28, left: 28 }} /> : null}
          </Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.profileName}>{profileUser.name}</Text>
            <Text style={styles.authorMeta}>{profileUser.province} • Desde {formatDate(profileUser.joinedAt)}</Text>
          </View>
        </View>
        <Text style={styles.authorBio}>{profileUser.bio || 'Sem biografia.'}</Text>
        {!isOwn && isAuthenticated ? (
          <Pressable
            style={[styles.primaryButton, isSubscribed && { backgroundColor: COLORS.surfaceStrong }, { marginTop: 12 }]}
            onPress={() => (isSubscribed ? unsubscribeFromAuthor(profileUser.id) : subscribeToAuthor(profileUser.id))}
          >
            <Text style={[styles.primaryButtonText, isSubscribed && { color: COLORS.text }]}>
              {isSubscribed ? 'Subscrito' : 'Subscrever'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.statGrid}>
        <StatCard label="Conteúdos" value={String(authorContent.length)} color={COLORS.primary} />
        <StatCard label="Subscritores" value={formatViews(profileUser.subscribersCount ?? 0)} color={COLORS.green} />
        <StatCard label="A seguir" value={formatViews(profileUser.subscriptionsCount ?? 0)} color={COLORS.gold} />
        <StatCard label="Quizzes" value={formatViews(profileUser.completedQuizzesCount ?? 0)} color={COLORS.orange} />
      </View>

      {/* Redes Sociais */}
      <View style={styles.panel}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <SectionTitle title="Redes Sociais" subtitle="Ligações externas" />
          {isOwn && fetchedProfile?.profileId ? (
            <Pressable onPress={() => setEditingSocial(!editingSocial)} style={{ padding: 4 }}>
              <Ionicons name={editingSocial ? 'checkmark-circle' : 'create-outline'} size={20} color={COLORS.primary} />
            </Pressable>
          ) : null}
        </View>
        {editingSocial ? (
          <>
            {[
              { label: 'YouTube', value: formYoutube, setter: setFormYoutube, icon: 'logo-youtube' as const },
              { label: 'Instagram', value: formInstagram, setter: setFormInstagram, icon: 'logo-instagram' as const },
              { label: 'Facebook', value: formFacebook, setter: setFormFacebook, icon: 'logo-facebook' as const },
              { label: 'Website', value: formWebsite, setter: setFormWebsite, icon: 'link-outline' as const },
            ].map(({ label, value, setter, icon }) => (
              <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <Ionicons name={icon} size={16} color={COLORS.muted} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={value}
                  onChangeText={setter}
                  placeholder={`URL do ${label}`}
                  placeholderTextColor={COLORS.muted}
                  autoCapitalize="none"
                />
              </View>
            ))}
            <Pressable style={[styles.primaryButton, { marginTop: 12, opacity: savingProfile ? 0.6 : 1 }]} disabled={savingProfile} onPress={handleSaveSocial}>
              <Text style={styles.primaryButtonText}>{savingProfile ? 'A guardar...' : 'Guardar Redes Sociais'}</Text>
            </Pressable>
          </>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
            {(fetchedProfile?.youtubeUrl || profileUser.youtubeUrl) ? (
              <Pressable onPress={() => router.push((fetchedProfile?.youtubeUrl || profileUser.youtubeUrl!) as any)}>
                <Ionicons name="logo-youtube" size={24} color="#FF0000" />
              </Pressable>
            ) : null}
            {(fetchedProfile?.instagramUrl || profileUser.instagramUrl) ? (
              <Pressable onPress={() => router.push((fetchedProfile?.instagramUrl || profileUser.instagramUrl!) as any)}>
                <Ionicons name="logo-instagram" size={24} color="#E4405F" />
              </Pressable>
            ) : null}
            {(fetchedProfile?.facebookUrl || profileUser.facebookUrl) ? (
              <Pressable onPress={() => router.push((fetchedProfile?.facebookUrl || profileUser.facebookUrl!) as any)}>
                <Ionicons name="logo-facebook" size={24} color="#1877F2" />
              </Pressable>
            ) : null}
            {(fetchedProfile?.websiteUrl || profileUser.websiteUrl) ? (
              <Pressable onPress={() => router.push((fetchedProfile?.websiteUrl || profileUser.websiteUrl!) as any)}>
                <Ionicons name="link-outline" size={24} color={COLORS.primary} />
              </Pressable>
            ) : null}
          </View>
        )}
      </View>

      <SectionTitle title="Conteúdos publicados" subtitle={`${authorContent.length} conteúdo${authorContent.length === 1 ? '' : 's'}`} />
      {authorContent.length > 0 ? (
        <View style={styles.gridWrap}>
          {authorContent.map((content) => (
            <View key={content.id} style={styles.gridItem}>
              <ContentCard content={content} />
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyText}>Nenhum conteúdo publicado.</Text>
      )}
    </ScrollView>
  );
}

export function SubscriptionsScreen() {
  const router = useRouter();
  const { user } = useMobileApp();
  const subscribedUsers = useMemo(() => {
    return user.subscriptions.map((id) => getAuthorById(id)).filter(Boolean) as (Author | User)[];
  }, [user.subscriptions]);
  const feed = CONTENT_ITEMS.filter((content) => user.subscriptions.includes(content.authorId)).sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <ScreenHeader title="Subscrições" subtitle="Segue os autores que mais acompanhas" />
      {subscribedUsers.length > 0 ? (
        <View style={styles.authorGrid}>
          {subscribedUsers.map((author) => (
            <Pressable key={author.id} style={styles.authorCard} onPress={() => router.push(`/perfil/${author.id}` as any)}>
              <View style={styles.authorTop}>
                <Avatar uri={author.avatar} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.authorName}>{author.name}</Text>
                  <Text style={styles.authorMeta}>{'specialty' in author ? (author as Author).specialty : (author as User).province}</Text>
                </View>
              </View>
              <Text style={styles.authorBio}>{author.bio || 'Sem biografia.'}</Text>
              <Text style={styles.metaText}>{'subscribers' in author ? formatViews((author as Author).subscribers) : formatViews((author as User).subscribersCount ?? 0)} subscritores</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyText}>Ainda não tens autores subscritos.</Text>
      )}

      <SectionTitle title="Conteúdos recentes" subtitle="Publicações dos autores que segues" />
      <View style={styles.gridWrap}>
        {feed.length > 0 ? feed.map((content) => (
          <View key={content.id} style={styles.gridItem}>
            <ContentCard content={content} />
          </View>
        )) : <Text style={styles.emptyText}>Não há conteúdos recentes dos autores seguidos.</Text>}
      </View>
    </ScrollView>
  );
}

export function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<BackendNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    getNotificationsBackend().then(setNotifications).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const markRead = (n: BackendNotification) => {
    if (n.read) return;
    markNotificationReadBackend(n.notificationId).then(() => {
      setNotifications((prev) => prev.map((x) => x.notificationId === n.notificationId ? { ...x, read: true } : x));
    }).catch(() => {});
  };

  const markAllRead = () => {
    markAllNotificationsReadBackend().then(() => {
      setNotifications((prev) => prev.map((x) => ({ ...x, read: true })));
    }).catch(() => {});
  };

  const deleteNotif = (id: string) => {
    deleteNotificationBackend(id).then(() => {
      setNotifications((prev) => prev.filter((x) => x.notificationId !== id));
    }).catch(() => {});
  };

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <ScreenHeader title="Notificações" subtitle="Fica a par de tudo" />
        </View>
        {notifications.some((n) => !n.read) ? (
          <Pressable style={[styles.writerSubmitBtn, { paddingHorizontal: 12, paddingVertical: 6, flex: 0 }]} onPress={markAllRead}>
            <Text style={[styles.writerSubmitBtnText, { fontSize: 12 }]}>Lidas</Text>
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <Text style={[styles.emptySubtitle, { marginTop: 40 }]}>A carregar...</Text>
      ) : notifications.length === 0 ? (
        <View style={{ paddingVertical: 40, alignItems: 'center' }}>
          <Ionicons name="notifications-off-outline" size={40} color={COLORS.muted} />
          <Text style={[styles.emptySubtitle, { marginTop: 12 }]}>Nenhuma notificação</Text>
        </View>
      ) : (
        notifications.map((n) => (
          <Pressable key={n.notificationId} style={[styles.writerContentCard, !n.read && { borderColor: COLORS.gold, borderWidth: 1.5 }]} onPress={() => markRead(n)}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.writerContentMeta, !n.read && { color: COLORS.text, fontWeight: '600' }]}>{n.message}</Text>
                <Text style={[styles.metaText, { marginTop: 4 }]}>{formatDate(n.createdAt ?? '')}</Text>
              </View>
              <Pressable onPress={() => deleteNotif(n.notificationId)} style={{ padding: 4, marginLeft: 8 }}>
                <Ionicons name="trash-outline" size={16} color={COLORS.muted} />
              </Pressable>
            </View>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

export function ContentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, theme, isAuthenticated, subscribeToAuthor, unsubscribeFromAuthor, saveContent, unsaveContent, addToHistory, toggleContentLike, getContentLikeCount, isContentLiked } = useMobileApp();
  const content = CONTENT_ITEMS.find((item) => item.id === id);
  const [comments, setComments] = useState<{ id: string; user: string; text: string; date: string; parentCommentId?: string }[]>([]);
  const [comment, setComment] = useState('');
  const [stats, setStats] = useState<{ viewCount: number; shareCount: number; likeCount: number; commentCount: number } | null>(null);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [readingMode, setReadingMode] = useState(false);

  useEffect(() => {
    if (content) {
      addToHistory(content.id);
      registerContentViewBackend(content.id);
      getContentStatsBackend(content.id).then(setStats).catch(() => undefined);
      getContentCommentsBackend(content.id)
        .then((backend) => setComments(backend.map((c) => ({
          id: c.commentId,
          user: c.userName ?? 'Utilizador',
          text: c.content,
          date: (c.commentedAt ?? '').split('T')[0] ?? new Date().toISOString().split('T')[0],
          parentCommentId: c.parentCommentId,
        }))))
        .catch(() => undefined);
    }
  }, [addToHistory, content]);

  if (!content) {
    return (
      <View style={styles.detailFallback}>
        <Text style={styles.emptyTitle}>Conteúdo não encontrado</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const author = getAuthorById(content.authorId);
  const isSubscribed = user.subscriptions.includes(content.authorId);
  const isSaved = user.savedContent.includes(content.id);
  const isLocked = content.isJindungo && !isSubscribed;
  const liked = isContentLiked(content.id);
  const likeCount = getContentLikeCount(content.id);
  const displayViews = stats?.viewCount ?? content.views;
  const displayLikes = stats?.likeCount ?? likeCount;
  const displayShares = stats?.shareCount ?? 0;

  const submitComment = () => {
    if (!comment.trim()) return;
    const draft = { id: String(Date.now()), user: user.name, text: comment.trim(), date: new Date().toISOString().split('T')[0], parentCommentId: replyingTo ?? undefined };
    setComments((current) => [draft, ...current]);
    setComment('');
    setReplyingTo(null);
    createContentCommentBackend({ contentItemId: content.id, userId: user.id, content: comment.trim(), parentCommentId: replyingTo ?? undefined })
      .then((created) => setComments((current) => current.map((c) => c.id === draft.id ? { ...c, id: created.commentId, user: created.userName ?? c.user } : c)))
      .catch(() => undefined);
  };

  return (
    <View style={{ flex: 1, backgroundColor: readingMode ? THEMES[theme].background : undefined }}>
      <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false} scrollEnabled={!readingMode}>
      <Pressable onPress={() => router.back()} style={styles.backButton}><Text style={styles.linkText}>‹ Voltar</Text></Pressable>
      <View style={styles.detailCard}>
        <Image source={{ uri: content.thumbnail }} style={styles.detailImage} contentFit="cover" />
        <View style={styles.detailBody}>
          <View style={styles.cardBadges}>
            <TypeBadge type={content.type} />
            <Chip label={content.category} tone="muted" />
            {content.isJindungo ? <Chip label="Jindungo" tone="orange" /> : null}
          </View>
          <Text style={styles.detailTitle}>{content.title}</Text>
          <Text style={styles.cardText}>{content.description}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>{formatViews(displayViews)} vistas</Text>
            <Text style={styles.metaText}>{formatViews(displayLikes)} gostos</Text>
            <Text style={styles.metaText}>{formatViews(displayShares)} partilhas</Text>
            <Text style={styles.metaText}>{formatDate(content.publishedAt)}</Text>
          </View>
          <View style={styles.actionsRow}>
            <Pressable style={styles.actionButton} onPress={() => toggleContentLike(content.id)}>
              <Text style={styles.actionButtonText}>{liked ? 'Gostei' : 'Gosto'}</Text>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => { shareContentBackend(content.id); }}>
              <Text style={styles.actionButtonText}>Partilhar</Text>
            </Pressable>
            <Pressable
              style={styles.actionButton}
              onPress={() => (isSaved ? unsaveContent(content.id) : saveContent(content.id))}
            >
              <Text style={styles.actionButtonText}>{isSaved ? 'Guardado' : 'Guardar'}</Text>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => (isSubscribed ? unsubscribeFromAuthor(content.authorId) : subscribeToAuthor(content.authorId))}>
              <Text style={styles.actionButtonText}>{isSubscribed ? 'Subscrito' : 'Subscrever'}</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {author ? (
        <Pressable style={styles.authorCard} onPress={() => router.push(`/perfil/${content.authorId}` as any)}>
          <View style={styles.authorTop}>
            <Avatar uri={author.avatar} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.authorName}>{author.name}</Text>
              <Text style={styles.authorMeta}>{'specialty' in author ? `${(author as Author).specialty} • ${formatViews((author as Author).subscribers)} subs.` : `${(author as User).province}`}</Text>
            </View>
          </View>
          <Text style={styles.authorBio}>{author.bio}</Text>
        </Pressable>
      ) : null}

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Sobre este conteúdo</Text>
        <Text style={styles.sectionSubtitle}>{content.description}</Text>
        <View style={styles.tagWrap}>
          {content.tags.map((tag) => <Chip key={tag} label={`#${tag}`} tone="muted" />)}
        </View>
      </View>

      {isLocked ? (
        <View style={styles.lockCard}>
          <Text style={styles.lockTitle}>Conteúdo Jindungo exclusivo</Text>
          <Text style={styles.lockText}>Este conteúdo está reservado para subscritores do autor. Podes desbloquear com um toque.</Text>
          <Pressable style={styles.primaryButton} onPress={() => subscribeToAuthor(content.authorId)}>
            <Text style={styles.primaryButtonText}>Subscrever agora</Text>
          </Pressable>
        </View>
      ) : content.type === 'article' ? (
        <View style={[styles.panel, readingMode && { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100, borderRadius: 0, margin: 0 }]}>
          <Pressable onPress={() => setReadingMode(!readingMode)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 }}>
            <Text style={[styles.sectionTitle, { flex: 1 }]}>Conteúdo do artigo</Text>
            <Ionicons name={readingMode ? 'contract-outline' : 'expand-outline'} size={18} color={COLORS.primary} />
          </Pressable>
          <View style={{ flex: readingMode ? 1 : 0, height: readingMode ? undefined : 400, borderRadius: 10, overflow: 'hidden', backgroundColor: THEMES[theme].background }}>
            {readingMode ? (
              <WebView
                source={{ html: `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:16px;line-height:1.8;padding:16px;background:${THEMES[theme].background};color:${THEMES[theme].text};}h1,h2,h3{margin:14px 0 8px;}p{margin:6px 0;}blockquote{border-left:3px solid ${THEMES[theme].primary};margin:10px 0;padding:8px 14px;color:${THEMES[theme].textSoft};background:${THEMES[theme].surfaceAlt};}ul,ol{margin:6px 0;padding-left:24px;}li{margin:3px 0;}img{max-width:100%;height:auto;}</style></head><body>${content.content}</body></html>` }}
                style={{ flex: 1, backgroundColor: THEMES[theme].background }}
                scrollEnabled
                originWhitelist={['*']}
                javaScriptEnabled={false}
              />
            ) : (
              <WebView
                source={{ html: `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:15px;line-height:1.7;padding:8px;background:${THEMES[theme].surface};color:${THEMES[theme].text};}h1,h2,h3{margin:12px 0 6px;}p{margin:4px 0;}blockquote{border-left:3px solid ${THEMES[theme].primary};margin:8px 0;padding:6px 12px;color:${THEMES[theme].textSoft};background:${THEMES[theme].surfaceAlt};}ul,ol{margin:4px 0;padding-left:20px;}img{max-width:100%;height:auto;}</style></head><body>${content.content}</body></html>` }}
                style={{ height: 400, backgroundColor: THEMES[theme].surface }}
                scrollEnabled
                originWhitelist={['*']}
                javaScriptEnabled={false}
              />
            )}
          </View>
        </View>
      ) : null}

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Comentários</Text>
        
        {/* Compositor de Comentários */}
        <View style={styles.composerCard}>
          <Avatar uri={user.avatar} size={36} />
          <View style={{ flex: 1 }}>
            {replyingTo ? (
              <Pressable onPress={() => setReplyingTo(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                <Ionicons name="arrow-undo" size={12} color={COLORS.gold} />
                <Text style={{ fontSize: 11, color: COLORS.gold }}>A responder a um comentário — toca para cancelar</Text>
              </Pressable>
            ) : null}
            <View style={styles.composerInputWrap}>
              <TextInput
                style={styles.composerInput}
                value={comment}
                onChangeText={setComment}
                placeholder={isAuthenticated ? (replyingTo ? "Escreve a tua resposta..." : "Adicionar um comentário...") : "Entra para comentar"}
                placeholderTextColor={COLORS.muted}
                editable={isAuthenticated}
                multiline
              />
              <Pressable 
                style={[styles.composerSendBtn, !comment.trim() && { opacity: 0.5 }]} 
                onPress={submitComment}
                disabled={!comment.trim()}
              >
                <Ionicons name="arrow-up" size={16} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Lista de Comentários */}
        <View style={{ gap: 12, marginTop: 16 }}>
          {(() => {
            const topLevel = comments.filter((c) => !c.parentCommentId);
            const replies = comments.filter((c) => c.parentCommentId);
            return topLevel.map((item) => (
              <View key={item.id}>
                <View style={styles.commentCard}>
                  <View style={styles.commentHeader}>
                    <View style={styles.commentAvatar}>
                      <Text style={styles.commentAvatarText}>{item.user.slice(0, 1).toUpperCase()}</Text>
                    </View>
                    <View style={styles.commentMeta}>
                      <Text style={styles.commentName}>{item.user}</Text>
                      <Text style={styles.commentDate}>{formatDate(item.date)}</Text>
                    </View>
                  </View>
                  <Text style={styles.commentBody}>{item.text}</Text>
                  {isAuthenticated ? (
                    <Pressable onPress={() => setReplyingTo(item.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
                      <Ionicons name="arrow-undo" size={12} color={COLORS.muted} />
                      <Text style={{ fontSize: 12, color: COLORS.muted }}>Responder</Text>
                    </Pressable>
                  ) : null}
                </View>
                {/* Respostas aninhadas */}
                {replies.filter((r) => r.parentCommentId === item.id).map((reply) => (
                  <View key={reply.id} style={[styles.commentCard, { marginLeft: 32, borderLeftWidth: 2, borderLeftColor: COLORS.gold }]}>
                    <View style={styles.commentHeader}>
                      <View style={styles.commentAvatar}>
                        <Text style={styles.commentAvatarText}>{reply.user.slice(0, 1).toUpperCase()}</Text>
                      </View>
                      <View style={styles.commentMeta}>
                        <Text style={styles.commentName}>{reply.user}</Text>
                        <Text style={styles.commentDate}>{formatDate(reply.date)}</Text>
                      </View>
                    </View>
                    <Text style={styles.commentBody}>{reply.text}</Text>
                  </View>
                ))}
              </View>
            ));
          })()}
        </View>
      </View>
    </ScrollView>
    </View>
  );
}

type QuizPhase = 'intro' | 'quiz' | 'result';

export function QuizDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, completeQuiz } = useMobileApp();
  const localQuiz = QUIZZES.find((item) => item.id === id);
  const [backendQuiz, setBackendQuiz] = useState<Quiz | null>(null);
  const [phase, setPhase] = useState<QuizPhase>('intro');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const submittedAttemptKey = useRef<string | null>(null);

  const quiz = backendQuiz ?? localQuiz ?? null;

  useEffect(() => {
    let cancelled = false;

    const loadQuizQuestions = async () => {
      if (!id) {
        setBackendQuiz(null);
        return;
      }

      try {
        const [quizResult, questionsResult] = await Promise.allSettled([
          getQuizByIdBackend(id),
          getQuestionsByQuizBackend(id),
        ]);

        if (cancelled) return;

        const questions = questionsResult.status === 'fulfilled'
          ? questionsResult.value.map(mapBackendQuestion)
          : [];

        if (quizResult.status === 'fulfilled' && questions.length > 0) {
          setBackendQuiz({
            id: String(quizResult.value.quizId ?? localQuiz?.id ?? id),
            title: String(quizResult.value.title ?? localQuiz?.title ?? 'Quiz sem título'),
            description: String(quizResult.value.description ?? localQuiz?.description ?? ''),
            category: localQuiz?.category ?? 'Geral',
            difficulty: localQuiz?.difficulty ?? 'medio',
            questions,
            thumbnail: localQuiz?.thumbnail ?? AUTHORS[0]?.avatar ?? '',
            estimatedTime: localQuiz?.estimatedTime ?? `${questions.length} min`,
            participants: Number(quizResult.value.participants ?? localQuiz?.participants ?? 0),
            passingScore: Number(quizResult.value.passingScore ?? localQuiz?.passingScore ?? 0),
            status: 'published',
          });
        } else if (questions.length > 0 && localQuiz) {
          setBackendQuiz({
            ...localQuiz,
            questions,
          });
        } else if (quizResult.status === 'fulfilled' && localQuiz) {
          setBackendQuiz({
            ...localQuiz,
            title: String(quizResult.value.title ?? localQuiz.title),
            description: String(quizResult.value.description ?? localQuiz.description),
            participants: Number(quizResult.value.participants ?? localQuiz.participants),
            passingScore: Number(quizResult.value.passingScore ?? localQuiz.passingScore),
          });
        }
      } catch {
        if (!cancelled) {
          setBackendQuiz(null);
        }
      }
    };

    void loadQuizQuestions();

    return () => {
      cancelled = true;
    };
  }, [id, localQuiz]);

  const score = quiz ? answers.filter((answer, questionIndex) => answer === quiz.questions[questionIndex]?.correctIndex).length : 0;
  const percentage = quiz ? Math.round((score / quiz.questions.length) * 100) : 0;

  useEffect(() => {
    if (phase !== 'result' || !quiz) return;

    completeQuiz(quiz.id);

    const attemptKey = `${quiz.id}:${user.id}:${score}`;
    if (submittedAttemptKey.current === attemptKey) return;
    submittedAttemptKey.current = attemptKey;

    void submitQuizAttemptBackend({
      quizId: quiz.id,
      userId: user.id,
      score,
      completed: true,
    }).catch(() => undefined);
  }, [completeQuiz, phase, quiz, score, user.id]);

  if (!quiz) {
    return (
      <View style={styles.detailFallback}>
        <Text style={styles.emptyTitle}>Quiz não encontrado</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  if (phase === 'intro') {
    const canStart = quiz.questions.length > 0;
    return (
      <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => router.back()} style={styles.backButton}><Text style={styles.linkText}>‹ Voltar</Text></Pressable>
        <View style={styles.detailCard}>
          <Image source={{ uri: quiz.thumbnail }} style={styles.detailImage} contentFit="cover" />
          <View style={styles.detailBody}>
            <View style={styles.cardBadges}>
              <Chip label={quiz.category} tone="muted" />
              <DifficultyBadge difficulty={quiz.difficulty} />
            </View>
            <Text style={styles.detailTitle}>{quiz.title}</Text>
            <Text style={styles.cardText}>{quiz.description}</Text>
            <View style={styles.statGrid}>
              <StatCard label="Perguntas" value={String(quiz.questions.length)} color={COLORS.primary} />
              <StatCard label="Tempo" value={quiz.estimatedTime} color={COLORS.gold} />
              <StatCard label="Participantes" value={formatViews(quiz.participants)} color={COLORS.green} />
            </View>
            <Pressable style={[styles.primaryButton, !canStart && { opacity: 0.5 }]} onPress={() => canStart && setPhase('quiz')}>
              <Text style={styles.primaryButtonText}>{canStart ? 'Começar quiz' : 'A carregar...'}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (phase === 'result') {
    return (
      <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => router.back()} style={styles.backButton}><Text style={styles.linkText}>‹ Voltar</Text></Pressable>
        <View style={styles.panel}>
          <Text style={styles.detailTitle}>{percentage >= (quiz.passingScore || 60) ? 'Parabéns!' : 'Continua a estudar'}</Text>
          <Text style={styles.sectionSubtitle}>{score}/{quiz.questions.length} respostas corretas • {percentage}% {quiz.passingScore > 0 ? `• Mínimo: ${quiz.passingScore}%` : ''}</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${percentage}%`, backgroundColor: percentage >= 80 ? COLORS.green : percentage >= 60 ? COLORS.gold : COLORS.orange }]} />
          </View>
          {quiz.questions.map((question, questionIndex) => {
            const correct = answers[questionIndex] === question.correctIndex;
            return (
              <View key={question.id} style={styles.reviewCard}>
                <Text style={styles.progressTitle}>{question.question}</Text>
                <Text style={[styles.metaText, { color: correct ? COLORS.green : COLORS.orange }]}>
                  {correct ? 'Correto' : `Correto: ${question.options[question.correctIndex]}`}
                </Text>
                <Text style={styles.cardText}>{question.explanation}</Text>
              </View>
            );
          })}
          <View style={styles.actionsRow}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => {
                setPhase('intro');
                setIndex(0);
                setSelected(null);
                setAnswers([]);
                setShowExplanation(false);
              }}
            >
              <Text style={styles.secondaryButtonText}>Tentar de novo</Text>
            </Pressable>
            <Pressable style={styles.primaryButton} onPress={() => router.push('/quiz')}>
              <Text style={styles.primaryButtonText}>Outros quizzes</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    );
  }

  const selectAnswer = (answerIndex: number) => {
    if (selected !== null) return;
    setSelected(answerIndex);
    setShowExplanation(true);
  };

  const next = () => {
    const nextAnswers = [...answers, selected];
    setAnswers(nextAnswers);
    if (index + 1 < quiz.questions.length) {
      setIndex(index + 1);
      setSelected(null);
      setShowExplanation(false);
    } else {
      setPhase('result');
    }
  };

  if (quiz.questions.length === 0) {
    return (
      <View style={styles.detailFallback}>
        <Text style={styles.emptyTitle}>Erro ao carregar perguntas</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const currentQuestion = quiz.questions[index]!;

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <Pressable onPress={() => router.back()} style={styles.backButton}><Text style={styles.linkText}>‹ Voltar</Text></Pressable>
      <View style={styles.panel}>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>Pergunta {index + 1} de {quiz.questions.length}</Text>
          <Text style={styles.metaText}>{quiz.estimatedTime}</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(index / quiz.questions.length) * 100}%` }]} />
        </View>
        <Text style={styles.detailTitle}>{currentQuestion.question}</Text>
        <View style={styles.answerList}>
          {currentQuestion.options.map((option, optionIndex) => {
            const isCorrect = optionIndex === currentQuestion.correctIndex;
            const isSelected = selected === optionIndex;
            const selectedWrong = selected !== null && isSelected && !isCorrect;
            return (
              <Pressable key={option} style={[styles.answerCard, isCorrect && selected !== null && styles.answerCorrect, selectedWrong && styles.answerWrong]} onPress={() => selectAnswer(optionIndex)}>
                <Text style={styles.answerLetter}>{String.fromCharCode(65 + optionIndex)}</Text>
                <Text style={styles.answerText}>{option}</Text>
              </Pressable>
            );
          })}
        </View>
        {showExplanation ? (
          <View style={styles.explanationBox}>
            <Text style={styles.explanationTitle}>Explicação</Text>
            <Text style={styles.cardText}>{currentQuestion.explanation}</Text>
          </View>
        ) : null}
        {selected !== null ? (
          <Pressable style={styles.primaryButton} onPress={next}>
            <Text style={styles.primaryButtonText}>{index + 1 < quiz.questions.length ? 'Próxima pergunta' : 'Ver resultado'}</Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

export function ForumThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { forumPosts, isAuthenticated, user, toggleForumPostLike, getForumPostLikeCount, isForumPostLiked, setForumPostLikeState, toggleReplyLike, getReplyLikeCount, isReplyLiked } = useMobileApp();
  const [post, setPost] = useState<ForumPost | undefined>(() => forumPosts.find((item) => item.id === id));
  const [loadingThread, setLoadingThread] = useState(!post);
  const [replies, setReplies] = useState<ForumReply[]>(() => post?.replies ?? []);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [rootPostId, setRootPostId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadThread = async () => {
      if (post) return;
      setLoadingThread(true);
      try {
        const threads = await requestJson<unknown>('/v1/forum-threads');
        const arr = extractArray<ApiRecord>(threads);
        const found = arr.find((t: ApiRecord) => String(t.threadId ?? t.id ?? '') === id);
        if (found && !cancelled) {
          const mapped = mapForumPost({
            threadId: String(found.threadId ?? ''),
            title: String(found.title ?? ''),
            content: '',
            userId: String(found.createdByUserId ?? ''),
            authorName: found.createdByUserName || (found.createdBy as any)?.name || '',
            createdByUserName: found.createdByUserName || (found.createdBy as any)?.name || '',
            authorAvatar: String(found.createdByUserAvatar ?? (found.createdBy as any)?.avatar ?? ''),
            postedAt: String(found.createdAt ?? new Date().toISOString()),
            topicName: found.topicId ? String(found.topicId) : 'Geral',
            likeCount: Number(found.likeCount ?? 0),
            viewCount: Number(found.viewCount ?? 0),
            postCount: Number(found.postCount ?? 0),
          }, []);
          setPost(mapped);
        }
      } catch {}
      if (!cancelled) setLoadingThread(false);
    };

    void loadThread();

    return () => { cancelled = true; };
  }, [id, post]);

  useEffect(() => {
    let cancelled = false;

    const loadReplies = async () => {
      try {
        if (!post) return;
        setReplies(post.replies ?? []);
        const threadId = post.backendThreadId || post.id;
        registerForumThreadViewBackend(threadId);
        const posts = await getPostsByThreadBackend(threadId);
        const mainPostId = post.backendMainPostId || posts[0]?.postId || null;
        setRootPostId(mainPostId);
        if (!mainPostId) return;

        const [backendReplies, likesData] = await Promise.allSettled([
          getCommentsByPostBackend(mainPostId),
          getForumPostLikesBackend(mainPostId),
        ]);
        if (cancelled) return;

        if (likesData.status === 'fulfilled' && mainPostId) {
          setForumPostLikeState(mainPostId, likesData.value.liked);
        }

        if (backendReplies.status === 'fulfilled') {
          setReplies(backendReplies.value.map((item) => ({
            id: item.commentId,
            content: item.content,
            authorId: item.userId,
            publishedAt: (item.commentedAt || new Date().toISOString()).split('T')[0],
            likes: 0,
          })));
        }
      } catch {
        // Mantém replies locais se a API falhar.
      }
    };

    void loadReplies();

    return () => {
      cancelled = true;
    };
  }, [post]);

  if (!post && loadingThread) {
    return (
      <View style={styles.detailFallback}>
        <Text style={styles.emptyTitle}>A carregar...</Text>
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.detailFallback}>
        <Text style={styles.emptyTitle}>Tópico não encontrado</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const author = getUserById(post.authorId);
  const likeTargetId = rootPostId || post.id;
  const postLiked = isForumPostLiked(likeTargetId);
  const postLikeCount = getForumPostLikeCount(likeTargetId);

  const submitReply = async () => {
    setError('');
    if (!isAuthenticated) {
      router.push('/perfil');
      return;
    }
    if (!comment.trim()) return;
    setSending(true);

    const draftReply: ForumReply = {
      id: String(Date.now()),
      content: comment.trim(),
      authorId: user.id,
      publishedAt: new Date().toISOString().split('T')[0],
      likes: 0,
    };

    setReplies((current) => [draftReply, ...current]);

    try {
      const threadId = post.backendThreadId || post.id;
      const targetPostId = rootPostId || (await getPostsByThreadBackend(threadId))[0]?.postId;

      if (targetPostId) {
        const created = await createForumCommentBackend({
          postId: targetPostId,
          userId: user.id,
          content: comment.trim(),
        });

        setReplies((current) => current.map((reply) => reply.id === draftReply.id
          ? { ...reply, id: created.commentId, publishedAt: (created.commentedAt || reply.publishedAt).split('T')[0] }
          : reply));
      }
    } catch {
      setError('Não foi possível enviar a resposta. Verifica a ligação e tenta novamente.');
      console.warn('submitReply failed for thread', post?.id);
    } finally {
      setSending(false);
      setComment('');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <Pressable onPress={() => router.back()} style={styles.backButton}><Text style={styles.linkText}>‹ Voltar</Text></Pressable>
      <View style={styles.panel}>
        <View style={styles.cardBadges}>
          {post.isPinned ? <Chip label="Fixado" tone="gold" /> : null}
          <Chip label={post.isPrivate ? 'Privado' : 'Aberto'} tone={post.isPrivate ? 'orange' : 'green'} />
          <Chip label={post.category} tone="muted" />
        </View>
        <Text style={styles.detailTitle}>{post.title}</Text>
        <Text style={styles.cardText}>{post.content}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>{post.authorName || author?.name || 'Utilizador'}</Text>
          <Text style={styles.metaText}>{formatDate(post.publishedAt)}</Text>
          <Text style={styles.metaText}>{formatViews(post.views)} vistas</Text>
          <Ionicons name="heart-outline" size={12} color={COLORS.muted} />
          <Text style={styles.metaText}>{formatViews(postLikeCount)}</Text>
        </View>
        <View style={styles.actionsRow}>
          <Pressable style={styles.actionButton} onPress={() => toggleForumPostLike(likeTargetId)}>
            <Ionicons name={postLiked ? 'heart' : 'heart-outline'} size={18} color={postLiked ? COLORS.primary : COLORS.muted} />
            <Text style={styles.actionButtonText}>{postLikeCount}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Respostas</Text>
        <View style={{ gap: 12, marginTop: 8 }}>
          {replies.length > 0 ? replies.map((reply) => {
            const replyAuthor = getUserById(reply.authorId);
            const replyLiked = isReplyLiked(reply.id);
            const replyLikeCount = getReplyLikeCount(reply.id);
            return (
              <View key={reply.id} style={styles.commentCard}>
                <View style={styles.commentHeader}>
                  <Avatar uri={replyAuthor?.avatar ?? ''} size={36} />
                  <View style={styles.commentMeta}>
                    <Text style={styles.commentName}>{replyAuthor?.name}</Text>
                    <Text style={styles.commentDate}>{formatDate(reply.publishedAt)}</Text>
                  </View>
                  <Pressable 
                    style={[styles.commentLikeBtn, replyLiked && { borderColor: COLORS.primary }]} 
                    onPress={() => toggleReplyLike(reply.id)}
                  >
                    <Ionicons 
                      name={replyLiked ? 'heart' : 'heart-outline'} 
                      size={13} 
                      color={replyLiked ? COLORS.primary : COLORS.muted} 
                    />
                    <Text style={[styles.commentLikeCount, replyLiked && { color: COLORS.primary }]}>
                      {replyLikeCount}
                    </Text>
                  </Pressable>
                </View>
                <Text style={styles.commentBody}>{reply.content}</Text>
              </View>
            );
          }) : <Text style={styles.emptyText}>Ainda não há respostas.</Text>}
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Adicionar resposta</Text>
        <View style={styles.composerCard}>
          <Avatar uri={user?.avatar ?? ''} size={36} />
          <View style={styles.composerInputWrap}>
            <TextInput
              style={styles.composerInput}
              value={comment}
              onChangeText={setComment}
              placeholder={isAuthenticated ? 'Escreve a tua resposta...' : 'Entra para responder'}
              placeholderTextColor={COLORS.muted}
              editable={isAuthenticated}
              multiline
            />
            <Pressable
              style={[styles.composerSendBtn, (!comment.trim() || sending) && { opacity: 0.5 }]}
              onPress={() => {
                if (!isAuthenticated) router.push('/perfil');
                else void submitReply();
              }}
              disabled={!comment.trim() || sending}
            >
              <Ionicons name="arrow-up" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
        {error ? <Text style={[styles.errorText, { marginTop: 8 }]}>{error}</Text> : null}
      </View>
    </ScrollView>
  );
}
export function NotFoundScreen() {
  const router = useRouter();
  return (
    <View style={styles.detailFallback}>
      <Text style={styles.emptyTitle}>Página não encontrada</Text>
      <Pressable style={styles.primaryButton} onPress={() => router.replace('/')}>
        <Text style={styles.primaryButtonText}>Voltar ao início</Text>
      </Pressable>
    </View>
  );
}

/* ── Writer Screens ─────────────────────────────────────── */

function StatusBadge({ status }: { status: string }) {
  const color = status === 'published' ? COLORS.green
    : status === 'under_review' ? COLORS.orange
    : status === 'approved' ? COLORS.gold
    : status === 'rejected' ? COLORS.primary
    : COLORS.muted;
  const label = status === 'published' ? 'Publicado'
    : status === 'under_review' ? 'Em Revisão'
    : status === 'approved' ? 'Aprovado'
    : status === 'rejected' ? 'Rejeitado'
    : 'Rascunho';
  return (
    <View style={[styles.writerBadge, { backgroundColor: color + '22', borderColor: color + '55' }]}>
      <Text style={[styles.writerBadgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function WriterDashboardScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useMobileApp();
  const [myContent, setMyContent] = useState<ContentItem[]>([]);

  const loadMyContent = useCallback(() => {
    if (!isAuthenticated) return;
    getMyContentBackend().then((data) => {
      const arr = extractArray<ApiRecord>(data).map(mapContentItem);
      setMyContent(arr);
    }).catch(() => {
      setMyContent(CONTENT_ITEMS.filter((c) => c.authorId === user.id));
    });
  }, [isAuthenticated, user.id]);

  useEffect(() => { loadMyContent(); }, [loadMyContent]);

  if (!isAuthenticated || (user.role !== 'escritor' && user.role !== 'admin')) {
    return (
      <View style={[styles.pagePad, { paddingTop: 80, alignItems: 'center' }]}>
        <Ionicons name="lock-closed-outline" size={48} color={COLORS.muted} />
        <Text style={[styles.emptyTitle, { marginTop: 16 }]}>Acesso restrito a escritores</Text>
        <Text style={[styles.emptySubtitle, { textAlign: 'center' }]}>
          Inicia sessão com uma conta de escritor para aceder a este painel.
        </Text>
      </View>
    );
  }

  const drafts = myContent.filter((c) => c.status === 'draft');
  const underReview = myContent.filter((c) => c.status === 'under_review');
  const published = myContent.filter((c) => c.status === 'published');

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <ScreenHeader title="Painel do Escritor" subtitle="Gerencia os teus conteúdos e quizzes" />

      <View style={styles.writerStatsRow}>
        <StatCard label="Total" value={String(myContent.length)} color={COLORS.text} icon="document-text-outline" />
        <StatCard label="Publicados" value={String(published.length)} color={COLORS.green} icon="checkmark-circle-outline" />
        <StatCard label="Revisão" value={String(underReview.length)} color={COLORS.orange} icon="time-outline" />
        <StatCard label="Rascunhos" value={String(drafts.length)} color={COLORS.muted} icon="create-outline" />
      </View>

      <SectionTitle title="Ações Rápidas" />
      <View style={styles.writerActionsRow}>
        <Pressable style={styles.writerActionCard} onPress={() => router.push('/escritor/criar')}>
          <View style={[styles.writerActionIcon, { backgroundColor: COLORS.primary + '22' }]}>
            <Ionicons name="create-outline" size={22} color={COLORS.primary} />
          </View>
          <Text style={styles.writerActionLabel}>Novo Conteúdo</Text>
        </Pressable>
        <Pressable style={styles.writerActionCard} onPress={() => router.push('/escritor/quizzes')}>
          <View style={[styles.writerActionIcon, { backgroundColor: COLORS.gold + '22' }]}>
            <Ionicons name="help-circle-outline" size={22} color={COLORS.gold} />
          </View>
          <Text style={styles.writerActionLabel}>Gerir Quizzes</Text>
        </Pressable>
      </View>

      <SectionTitle title="Meus Conteúdos" subtitle={myContent.length === 0 ? 'Ainda não tens conteúdos criados.' : undefined} />
      {myContent.length === 0 ? (
        <View style={{ paddingVertical: 40, alignItems: 'center' }}>
          <Text style={styles.emptySubtitle}>Cria o teu primeiro conteúdo clicando em "Novo Conteúdo"</Text>
        </View>
      ) : (
        myContent.map((item) => (
          <Pressable key={item.id} style={styles.writerContentCard} onPress={() => router.push(`/escritor/editar/${item.id}` as any)}>
            <View style={styles.writerContentTop}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.writerContentTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.writerContentMeta}>
                  {item.type} · {formatDate(item.publishedAt)}
                </Text>
              </View>
              <StatusBadge status={item.status} />
              <Pressable onPress={(e) => { e.stopPropagation(); Alert.alert('Apagar conteúdo', `Tens a certeza que queres apagar "${item.title}"?`, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Apagar', style: 'destructive', onPress: async () => {
                  try { await deleteContentBackend(item.id); setMyContent((prev) => prev.filter((c) => c.id !== item.id)); }
                  catch { Alert.alert('Erro', 'Não foi possível apagar o conteúdo.'); }
                }},
              ]); }} style={{ padding: 6 }}>
                <Ionicons name="trash-outline" size={18} color={COLORS.primary} />
              </Pressable>
            </View>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

/* ── Rich Text Editor (WebView com contentEditable) ─────── */
function getRichEditorHtml(theme: 'light' | 'dark') {
  const c = THEMES[theme];
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:15px;line-height:1.6;padding:12px;background:${c.surface};color:${c.text};}
#editor{min-height:200px;outline:none;}
#editor:empty:before{content:'Escreve o teu conteúdo aqui...';color:${c.muted};}
h1{font-size:22px;margin:12px 0 8px;}
h2{font-size:19px;margin:10px 0 6px;}
h3{font-size:17px;margin:8px 0 4px;}
p{margin:4px 0;}
blockquote{border-left:3px solid ${c.primary};margin:8px 0;padding:6px 12px;color:${c.textSoft};background:${c.surfaceAlt};}
ul,ol{margin:4px 0;padding-left:24px;}
li{margin:2px 0;}
::selection{background:${c.primaryLight};color:#fff;}
</style></head><body><div id="editor" contenteditable="true"></div>
<script>
var editor=document.getElementById('editor');
editor.addEventListener('input',function(){
  window.ReactNativeWebView.postMessage(JSON.stringify({html:editor.innerHTML}));
});
editor.addEventListener('focus',function(){
  document.execCommand('defaultParagraphSeparator',false,'p');
});
</script></body></html>`;
}

function RichTextEditor({ value, onChange, style, theme }: { value?: string; onChange: (html: string) => void; style?: any; theme: 'light' | 'dark' }) {
  const webViewRef = useRef<WebView>(null);
  const [focused, setFocused] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const exec = (command: string, value?: string) => {
    const v = value ? `'${value}'` : 'null';
    webViewRef.current?.injectJavaScript(`document.execCommand('${command}',false,${v});editor.focus();true;`);
  };

  const onMessage = useCallback((e: any) => {
    try {
      const { html } = JSON.parse(e.nativeEvent.data);
      onChange(html);
    } catch {}
  }, [onChange]);

  const ToolbarBtn = ({ icon, label, action, title, val }: { icon?: string; label?: string; action: string; title: string; val?: string }) => (
    <Pressable
      onPress={() => exec(action, val)}
      style={({ pressed }) => ({
        width: 28, height: 28, borderRadius: 6, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? COLORS.surfaceAlt : 'transparent',
      })}
    >
      {icon ? (
        <Ionicons name={icon as any} size={14} color={COLORS.text} />
      ) : (
        <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.text, lineHeight: 16 }}>{label}</Text>
      )}
    </Pressable>
  );

  return (
    <View style={[{ borderWidth: 1, borderColor: focused ? COLORS.primary : COLORS.border, borderRadius: 12, overflow: 'hidden' }, style]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 1, padding: 4, backgroundColor: COLORS.surfaceAlt, borderBottomWidth: 1, borderBottomColor: COLORS.border, alignItems: 'center' }}>
        <ToolbarBtn label="B" action="bold" title="Negrito" />
        <ToolbarBtn label="I" action="italic" title="Itálico" />
        <ToolbarBtn label="U" action="underline" title="Sublinhado" />
        <ToolbarBtn label="S" action="strikeThrough" title="Rasurado" />
        <View style={{ width: 1, height: 18, backgroundColor: COLORS.border, marginHorizontal: 3 }} />
        <ToolbarBtn label="H1" action="formatBlock" title="Título 1" val="H1" />
        <ToolbarBtn label="H2" action="formatBlock" title="Título 2" val="H2" />
        <ToolbarBtn label="H3" action="formatBlock" title="Título 3" val="H3" />
        <View style={{ width: 1, height: 18, backgroundColor: COLORS.border, marginHorizontal: 3 }} />
        <ToolbarBtn icon="list-outline" action="insertUnorderedList" title="Lista" />
        <ToolbarBtn label="1." action="insertOrderedList" title="Lista num." />
        <ToolbarBtn icon="chatbubble-ellipses-outline" action="formatBlock" title="Citação" val="BLOCKQUOTE" />
        <View style={{ width: 1, height: 18, backgroundColor: COLORS.border, marginHorizontal: 3 }} />
        <ToolbarBtn label="←" action="justifyLeft" title="Alinhar esq." />
        <ToolbarBtn label="↔" action="justifyCenter" title="Centrar" />
        <ToolbarBtn label="→" action="justifyRight" title="Alinhar dir." />
      </View>
      <WebView
        ref={webViewRef}
        source={{ html: getRichEditorHtml(theme) }}
        style={{ height: 220, backgroundColor: THEMES[theme].surface }}
        onMessage={onMessage}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        scrollEnabled={false}
        originWhitelist={['*']}
        javaScriptEnabled
        key={theme}
        injectedJavaScript={value ? `editor.innerHTML=${JSON.stringify(value)};true;` : undefined}
      />
    </View>
  );
}

export function CreateContentScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user, theme, updateContent, createContent, submitForReview } = useMobileApp();
  const existing = id ? CONTENT_ITEMS.find((c) => c.id === id) : null;
  const isEditing = !!existing;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [mediaType, setMediaType] = useState<'article' | 'video' | 'podcast'>(existing?.type ?? 'article');
  const [sourceUrl, setSourceUrl] = useState(existing?.content ?? '');
  const [thumbnailUrl, setThumbnailUrl] = useState(existing?.thumbnail ?? '');
  const [durationSec, setDurationSec] = useState(
    existing?.duration ? String(parseInt(existing.duration) * 60 || '') : ''
  );
  const [isJindungo, setIsJindungo] = useState(existing?.isJindungo ?? false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const mediaTypes: { key: 'article' | 'video' | 'podcast'; label: string }[] = [
    { key: 'article', label: 'Artigo' },
    { key: 'video', label: 'Vídeo' },
    { key: 'podcast', label: 'Podcast' },
  ];

  const isEscritor = user.role === 'escritor';
  const isAprovador = user.role === 'aprovador' || user.role === 'admin';

  const pickThumbnail = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permissão necessária', 'Precisamos de acesso à galeria para selecionar uma imagem.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true });
    if (result.canceled || !result.assets[0]) return;
    const localUri = result.assets[0].uri;
    setUploading(true);
    try {
      const res = await uploadFileBackend(localUri, 'image');
      console.log('upload response', res);
      setThumbnailUrl(resolveUrl(res.url));
    } catch (e: any) { console.error(e); Alert.alert('Erro', e?.message || 'Falha ao fazer upload da imagem.'); }
    finally { setUploading(false); }
  };

  const pickSourceFile = async () => {
    const fileType = mediaType === 'video' ? 'video' : 'audio';
    const mimeTypes = mediaType === 'video'
      ? ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/*']
      : ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/*'];
    const result = await DocumentPicker.getDocumentAsync({ type: mimeTypes, copyToCacheDirectory: true });
    if (result.canceled || !result.assets[0]) return;
    const file = result.assets[0];
    setUploading(true);
    try {
      const res = await uploadFileBackend(file.uri, fileType as 'video' | 'audio');
      setSourceUrl(resolveUrl(res.url));
    } catch (e) { console.error(e); Alert.alert('Erro', 'Falha ao fazer upload do ficheiro.'); }
    finally { setUploading(false); }
  };

  const handleCreateOrSubmit = async (status: 'DRAFT' | 'PUBLISHED', autoSubmit = false) => {
    if (!title.trim()) { Alert.alert('Validação', 'O título é obrigatório.'); return; }
    if ((mediaType === 'video' || mediaType === 'podcast') && !sourceUrl.trim()) {
      Alert.alert('Validação', `Carregue o ficheiro de ${mediaType === 'video' ? 'vídeo' : 'áudio'}.`);
      return;
    }
    setSaving(true);
    try {
      if (isEditing && id) {
        await updateContent(id, {
          title: title.trim(), description: description.trim(),
          mediaType, sourceUrl: sourceUrl.trim(), thumbnailUrl: thumbnailUrl.trim(),
          durationSeconds: durationSec ? parseInt(durationSec) : undefined,
          isJindungo,
        });
        router.back();
      } else {
        await createContent({
          title: title.trim(), description: description.trim(),
          mediaType, sourceUrl: sourceUrl.trim(), thumbnailUrl: thumbnailUrl.trim(),
          durationSeconds: durationSec ? parseInt(durationSec) : undefined,
          isJindungo, status,
        });
        if (autoSubmit) {
          const created = CONTENT_ITEMS[0];
          if (created) {
            await submitForReview(created.id);
          }
        }
        router.back();
      }
    } catch (e: any) {
      console.error('Erro ao salvar conteúdo', e);
      Alert.alert('Erro', 'Não foi possível salvar o conteúdo.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraftOrUpdate = async () => {
    if (!title.trim()) { Alert.alert('Validação', 'O título é obrigatório.'); return; }
    setSaving(true);
    try {
      if (isEditing && id) {
        await updateContent(id, {
          title: title.trim(), description: description.trim(),
          mediaType, sourceUrl: sourceUrl.trim(), thumbnailUrl: thumbnailUrl.trim(),
          durationSeconds: durationSec ? parseInt(durationSec) : undefined,
          isJindungo,
        });
      } else {
        await createContent({
          title: title.trim(), description: description.trim(),
          mediaType, sourceUrl: sourceUrl.trim(), thumbnailUrl: thumbnailUrl.trim(),
          durationSeconds: durationSec ? parseInt(durationSec) : undefined,
          isJindungo, status: 'DRAFT',
        });
      }
      router.back();
    } catch (e: any) {
      console.error('Erro ao salvar rascunho', e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <ScreenHeader title={isEditing ? 'Editar Conteúdo' : 'Novo Conteúdo'} subtitle="Preenche os campos abaixo" />

      <View style={styles.writerFormGroup}>
        <Text style={styles.writerFormLabel}>Título *</Text>
        <TextInput style={styles.writerFormInput} value={title} onChangeText={setTitle} placeholder="Título do conteúdo" placeholderTextColor={COLORS.muted} />
      </View>

      <View style={styles.writerFormGroup}>
        <Text style={styles.writerFormLabel}>Descrição</Text>
        <TextInput style={styles.writerFormTextArea} value={description} onChangeText={setDescription} placeholder="Descrição breve do conteúdo" placeholderTextColor={COLORS.muted} multiline numberOfLines={3} />
      </View>

      <View style={styles.writerFormGroup}>
        <Text style={styles.writerFormLabel}>Tipo de Conteúdo</Text>
        <View style={styles.writerChipRow}>
          {mediaTypes.map((mt) => (
            <Pressable key={mt.key} style={[styles.writerTypeChip, mediaType === mt.key && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]} onPress={() => setMediaType(mt.key)}>
              <Text style={[styles.writerTypeChipText, mediaType === mt.key && { color: '#FFF' }]}>{mt.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Upload do ficheiro (vídeo/áudio) / Editor de artigo */}
      <View style={styles.writerFormGroup}>
        <Text style={styles.writerFormLabel}>{mediaType === 'video' ? 'Ficheiro de Vídeo' : mediaType === 'podcast' ? 'Ficheiro de Áudio' : 'Conteúdo do Artigo'}</Text>
        {mediaType === 'article' ? (
          <RichTextEditor value={sourceUrl} onChange={setSourceUrl} theme={theme} />
        ) : (
          <>
            {sourceUrl ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, backgroundColor: COLORS.surfaceAlt, borderRadius: 10 }}>
                <Ionicons name={mediaType === 'video' ? 'videocam' : 'musical-notes'} size={18} color={COLORS.green} />
                <Text style={{ flex: 1, fontSize: 12, color: COLORS.text }} numberOfLines={2}>{sourceUrl.split('/').pop() || sourceUrl}</Text>
                <Pressable onPress={() => setSourceUrl('')} style={{ padding: 4 }}>
                  <Ionicons name="close-circle" size={16} color={COLORS.primary} />
                </Pressable>
              </View>
            ) : null}
            <Pressable
              style={[styles.writerTypeChip, { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: sourceUrl ? 8 : 0, opacity: uploading ? 0.6 : 1 }]}
              onPress={pickSourceFile}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Ionicons name="cloud-upload-outline" size={18} color={COLORS.primary} />
              )}
              <Text style={styles.writerTypeChipText}>{uploading ? 'A carregar...' : 'Escolher Ficheiro'}</Text>
            </Pressable>
          </>
        )}
      </View>

      {/* Upload da thumbnail */}
      <View style={styles.writerFormGroup}>
        <Text style={styles.writerFormLabel}>Thumbnail</Text>
        {thumbnailUrl ? (
          <View style={{ marginBottom: 8, borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
            <Image source={{ uri: thumbnailUrl }} style={{ width: '100%', height: 140, borderRadius: 10 }} contentFit="cover" onError={(e) => console.log('thumbnail load error', thumbnailUrl, e)} />
            <Pressable onPress={() => setThumbnailUrl('')} style={{ position: 'absolute', top: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 12, padding: 4 }}>
              <Ionicons name="close-circle" size={20} color="#FFF" />
            </Pressable>
          </View>
        ) : null}
        <Pressable
          style={[styles.writerTypeChip, { flexDirection: 'row', alignItems: 'center', gap: 8, opacity: uploading ? 0.6 : 1 }]}
          onPress={pickThumbnail}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Ionicons name="image-outline" size={18} color={COLORS.primary} />
          )}
          <Text style={styles.writerTypeChipText}>{uploading ? 'A carregar...' : thumbnailUrl ? 'Alterar Imagem' : 'Escolher Imagem'}</Text>
        </Pressable>
        {thumbnailUrl ? <Text style={[styles.writerContentMeta, { marginTop: 4, fontSize: 10 }]} numberOfLines={2}>{thumbnailUrl}</Text> : null}
      </View>

      <View style={styles.writerFormGroup}>
        <Text style={styles.writerFormLabel}>Duração (segundos)</Text>
        <TextInput style={styles.writerFormInput} value={durationSec} onChangeText={setDurationSec} placeholder="Ex: 300" placeholderTextColor={COLORS.muted} keyboardType="number-pad" />
      </View>

      <View style={styles.writerFormGroup}>
        <Pressable style={[styles.writerCheckRow, isJindungo && { backgroundColor: COLORS.orange + '22' }]} onPress={() => setIsJindungo(!isJindungo)}>
          <Ionicons name={isJindungo ? 'checkbox' : 'square-outline'} size={20} color={isJindungo ? COLORS.orange : COLORS.muted} />
          <Text style={[styles.writerCheckLabel, isJindungo && { color: COLORS.orange }]}>Conteúdo Jindungo (exclusivo para subscritores)</Text>
        </Pressable>
      </View>

      <View style={styles.writerFormDivider} />

      <View style={styles.writerButtonRow}>
        {isEditing ? (
          <>
            <Pressable style={[styles.writerSubmitBtn, { backgroundColor: COLORS.orange }]} onPress={async () => {
              if (!id) return;
              setSaving(true);
              try { await submitForReview(id); router.back(); }
              catch (e: any) { console.error(e); Alert.alert('Erro', 'Falha ao submeter para revisão.'); }
              finally { setSaving(false); }
            }} disabled={saving}>
              <Text style={styles.writerSubmitBtnText}>{saving ? 'A submeter...' : 'Submeter para Revisão'}</Text>
            </Pressable>
            <Pressable style={styles.writerDraftBtn} onPress={handleSaveDraftOrUpdate} disabled={saving}>
              <Text style={styles.writerDraftBtnText}>Salvar Rascunho</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable style={styles.writerSubmitBtn} onPress={() => handleCreateOrSubmit(isAprovador ? 'PUBLISHED' : 'DRAFT', isEscritor)} disabled={saving || uploading}>
              <Text style={styles.writerSubmitBtnText}>
                {saving ? 'A salvar...'
                  : isEscritor ? 'Submeter para Revisão'
                  : isAprovador ? 'Publicar'
                  : 'Salvar'}
              </Text>
            </Pressable>
            <Pressable style={styles.writerDraftBtn} onPress={handleSaveDraftOrUpdate} disabled={saving}>
              <Text style={styles.writerDraftBtnText}>Rascunho</Text>
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
  );
}

export function WriterQuizzesScreen() {
  const router = useRouter();
  const { user } = useMobileApp();
  const [quizzes, setQuizzes] = useState(QUIZZES);
  const [showCreate, setShowCreate] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDesc, setQuizDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const [pendingQuestions, setPendingQuestions] = useState<{ text: string; options: string[]; correctIndex: number }[]>([]);
  const [showQForm, setShowQForm] = useState(false);
  const [editingQ, setEditingQ] = useState<number | null>(null);
  const [qText, setQText] = useState('');
  const [qOptions, setQOptions] = useState<string[]>(['', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);

  useEffect(() => {
    setQuizzes([...QUIZZES]);
  }, []);

  const openQForm = () => {
    setEditingQ(null);
    setQText('');
    setQOptions(['', '']);
    setQCorrectIndex(0);
    setShowQForm(true);
  };

  const openEditQ = (idx: number) => {
    const q = pendingQuestions[idx];
    setEditingQ(idx);
    setQText(q.text);
    setQOptions([...q.options]);
    setQCorrectIndex(q.correctIndex);
    setShowQForm(true);
  };

  const savePendingQ = () => {
    if (!qText.trim() || qOptions.some((o) => !o.trim())) return;
    const question = { text: qText.trim(), options: qOptions.map((o) => o.trim()), correctIndex: qCorrectIndex };
    const next = [...pendingQuestions];
    if (editingQ !== null) {
      next[editingQ] = question;
    } else {
      next.push(question);
    }
    setPendingQuestions(next);
    setShowQForm(false);
  };

  const removePendingQ = (idx: number) => {
    setPendingQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreateQuiz = async () => {
    if (!quizTitle.trim()) return;
    setCreating(true);
    try {
      const result = await createQuizBackend({ title: quizTitle.trim(), description: quizDesc.trim(), passingScore: 60 });
      const quizId = result.quizId;
      for (const pq of pendingQuestions) {
        await createQuestionBackend({
          text: pq.text,
          type: 'SINGLE_CHOICE',
          points: 10,
          quizId,
          answerOptions: pq.options.map((opt, i) => ({ text: opt, correct: i === pq.correctIndex })),
        }).catch((e) => console.error('Erro ao criar pergunta', e));
      }
      const newQuestions: QuizQuestion[] = pendingQuestions.map((pq, i) => ({
        id: `q-${Date.now()}-${i}`, question: pq.text,
        options: [...pq.options], correctIndex: pq.correctIndex, explanation: '',
      }));
      const newEntry: Quiz = { id: quizId, title: quizTitle.trim(), description: quizDesc.trim(), questions: newQuestions, questionCount: newQuestions.length, category: 'Geral', difficulty: 'medio', thumbnail: '', estimatedTime: '5 min', participants: 0, passingScore: 60, status: 'published' };
      setQuizTitle('');
      setQuizDesc('');
      setPendingQuestions([]);
      setShowCreate(false);
      const fresh = await requestJson<unknown>('/v1/quizzes');
      const mapped = extractArray<ApiRecord>(fresh).map(mapQuiz);
      const idx = mapped.findIndex((q) => q.id === quizId);
      if (idx >= 0) { mapped[idx] = { ...mapped[idx], questions: newQuestions }; }
      else { mapped.push(newEntry); }
      replaceArray(QUIZZES, mapped);
      setQuizzes([...QUIZZES]);
    } catch (e: any) {
      console.error('Erro ao criar quiz', e);
    } finally {
      setCreating(false);
    }
  };

  const closeCreate = () => {
    setShowCreate(false);
    setQuizTitle('');
    setQuizDesc('');
    setPendingQuestions([]);
    setShowQForm(false);
  };

  if (!showCreate && quizzes.length === 0) {
    return (
      <View style={[styles.pagePad, { paddingTop: 80 }]}>
        <ScreenHeader title="Gerir Quizzes" />
        <View style={{ paddingVertical: 40, alignItems: 'center' }}>
          <Text style={styles.emptySubtitle}>Ainda não há quizzes na plataforma.</Text>
        </View>
        <Pressable style={styles.writerSubmitBtn} onPress={() => setShowCreate(true)}>
          <Text style={styles.writerSubmitBtnText}>Criar Quiz</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <ScreenHeader title="Gerir Quizzes" action={
        <Pressable style={[styles.writerSubmitBtn, { paddingHorizontal: 16, paddingVertical: 8 }]} onPress={() => setShowCreate(true)}>
          <Text style={[styles.writerSubmitBtnText, { fontSize: 13 }]}>+ Criar</Text>
        </Pressable>
      } />

      {showCreate && (
        <View style={[styles.writerContentCard, { marginBottom: 16 }]}>
          <Text style={[styles.writerFormLabel, { marginBottom: 8 }]}>Novo Quiz</Text>
          <TextInput style={[styles.writerFormInput, { marginBottom: 8 }]} value={quizTitle} onChangeText={setQuizTitle} placeholder="Título do quiz" placeholderTextColor={COLORS.muted} />
          <TextInput style={[styles.writerFormInput, { marginBottom: 8 }]} value={quizDesc} onChangeText={setQuizDesc} placeholder="Descrição (opcional)" placeholderTextColor={COLORS.muted} />

          {/* Perguntas Pendentes */}
          <Text style={[styles.writerFormLabel, { marginTop: 8, marginBottom: 6 }]}>Perguntas ({pendingQuestions.length})</Text>
          {pendingQuestions.map((pq, idx) => (
            <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, paddingVertical: 4, paddingHorizontal: 8, backgroundColor: COLORS.surfaceAlt, borderRadius: 8 }}>
              <Text style={{ flex: 1, fontSize: 13, color: COLORS.text }} numberOfLines={1}>{pq.text}</Text>
              <Text style={{ fontSize: 11, color: COLORS.muted }}>{pq.options.length} opções</Text>
              <Pressable onPress={() => openEditQ(idx)} style={{ padding: 2 }}>
                <Ionicons name="pencil-outline" size={14} color={COLORS.gold} />
              </Pressable>
              <Pressable onPress={() => removePendingQ(idx)} style={{ padding: 2 }}>
                <Ionicons name="trash-outline" size={14} color={COLORS.primary} />
              </Pressable>
            </View>
          ))}
          <Pressable onPress={showQForm ? () => setShowQForm(false) : openQForm} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, marginBottom: 12 }}>
            <Ionicons name={showQForm ? 'close-circle-outline' : 'add-circle-outline'} size={16} color={COLORS.gold} />
            <Text style={{ fontSize: 13, color: COLORS.gold }}>{showQForm ? 'Cancelar' : 'Adicionar Pergunta'}</Text>
          </Pressable>

          {/* Mini formulário de pergunta */}
          {showQForm ? (
            <View style={{ marginBottom: 12, padding: 10, backgroundColor: COLORS.surfaceAlt, borderRadius: 10 }}>
              <TextInput style={[styles.writerFormInput, { marginBottom: 8 }]} value={qText} onChangeText={setQText} placeholder="Texto da pergunta" placeholderTextColor={COLORS.muted} />
              {qOptions.map((opt, oi) => (
                <View key={oi} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <Pressable onPress={() => setQCorrectIndex(oi)}>
                    <Ionicons name={oi === qCorrectIndex ? 'radio-button-on' : 'radio-button-off'} size={16} color={oi === qCorrectIndex ? COLORS.green : COLORS.muted} />
                  </Pressable>
                  <TextInput style={[styles.writerFormInput, { flex: 1, fontSize: 13 }]} value={opt} onChangeText={(t) => { const next = [...qOptions]; next[oi] = t; setQOptions(next); }} placeholder={`Opção ${oi + 1}`} placeholderTextColor={COLORS.muted} />
                  <Pressable onPress={() => { if (qOptions.length > 2) { const next = qOptions.filter((_, i) => i !== oi); setQOptions(next); if (qCorrectIndex >= next.length) setQCorrectIndex(next.length - 1); } }}>
                    <Ionicons name="close-circle" size={16} color={qOptions.length <= 2 ? COLORS.border : COLORS.primary} />
                  </Pressable>
                </View>
              ))}
              <Pressable onPress={() => setQOptions([...qOptions, ''])} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 }}>
                <Ionicons name="add-circle-outline" size={14} color={COLORS.gold} />
                <Text style={{ fontSize: 12, color: COLORS.gold }}>Adicionar opção</Text>
              </Pressable>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable style={[styles.writerSubmitBtn, { flex: 1, paddingVertical: 6 }]} onPress={savePendingQ}>
                  <Text style={[styles.writerSubmitBtnText, { fontSize: 12 }]}>Guardar Pergunta</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable style={[styles.writerSubmitBtn, { flex: 1 }]} onPress={handleCreateQuiz} disabled={creating}>
              <Text style={styles.writerSubmitBtnText}>{creating ? 'A criar...' : `Criar (${pendingQuestions.length} perg.)`}</Text>
            </Pressable>
            <Pressable style={styles.writerDraftBtn} onPress={closeCreate}>
              <Text style={styles.writerDraftBtnText}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      )}

      {quizzes.map((quiz) => (
        <Pressable key={quiz.id} style={styles.writerContentCard} onPress={() => router.push(`/escritor/quizzes/${quiz.id}` as any)}>
          <View style={styles.writerContentTop}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.writerContentTitle} numberOfLines={1}>{quiz.title}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function WriterQuizDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const quiz = QUIZZES.find((q) => q.id === id);
  const [questions, setQuestions] = useState<QuizQuestion[]>(quiz?.questions ?? []);
  const [showModal, setShowModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [qText, setQText] = useState('');
  const [qOptions, setQOptions] = useState<string[]>(['', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);
  const [qExplanation, setQExplanation] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!quiz) return;
    getQuestionsByQuizBackend(quiz.id).then((data) => {
      const arr = Array.isArray(data) ? data : [];
      if (arr.length > 0) {
        setQuestions(arr.map(mapBackendQuestion));
      } else if (quiz.questions.length > 0) {
        setQuestions([...quiz.questions]);
      }
    }).catch(() => {
      if (quiz.questions.length > 0) setQuestions([...quiz.questions]);
    });
  }, [quiz?.id]);

  if (!quiz) {
    return (
      <View style={[styles.pagePad, { paddingTop: 80, alignItems: 'center' }]}>
        <Text style={styles.emptyTitle}>Quiz não encontrado</Text>
      </View>
    );
  }

  const openNewQuestion = () => {
    setEditingIndex(null);
    setQText('');
    setQOptions(['', '']);
    setQCorrectIndex(0);
    setQExplanation('');
    setShowModal(true);
  };

  const openEditQuestion = (idx: number) => {
    const q = questions[idx];
    setEditingIndex(idx);
    setQText(q.question);
    setQOptions(q.options.length > 0 ? [...q.options] : ['', '']);
    setQCorrectIndex(q.correctIndex);
    setQExplanation(q.explanation);
    setShowModal(true);
  };

  const saveQuestion = async () => {
    if (!qText.trim() || qOptions.some((o) => !o.trim())) return;
    setSaving(true);
    try {
      if (editingIndex !== null) {
        const existing = questions[editingIndex];
        if (!existing.id.startsWith('q-')) {
          await updateQuestionBackend(existing.id, { text: qText.trim() });
        }
        const next = [...questions];
        next[editingIndex] = {
          ...existing,
          question: qText.trim(),
          options: qOptions.map((o) => o.trim()),
          correctIndex: qCorrectIndex,
          explanation: qExplanation.trim(),
        };
        setQuestions(next);
        if (quiz) {
          const idx = QUIZZES.indexOf(quiz);
          if (idx >= 0) QUIZZES[idx] = { ...quiz, questions: next, questionCount: next.length };
        }
      } else if (quiz) {
        const result = await createQuestionBackend({
          text: qText.trim(), quizId: quiz.id,
          answerOptions: qOptions.map((opt, i) => ({ text: opt.trim(), correct: i === qCorrectIndex })),
        });
        const question: QuizQuestion = {
          id: result.questionId,
          question: qText.trim(),
          options: qOptions.map((o) => o.trim()),
          correctIndex: qCorrectIndex,
          explanation: qExplanation.trim(),
        };
        const next = [...questions, question];
        setQuestions(next);
        const qi = QUIZZES.indexOf(quiz);
        if (qi >= 0) QUIZZES[qi] = { ...quiz, questions: next, questionCount: next.length };
      }
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = (idx: number) => {
    const q = questions[idx];
      const next = questions.filter((_, i) => i !== idx);
    setQuestions(next);
    if (quiz) {
      const qi = QUIZZES.indexOf(quiz);
      if (qi >= 0) QUIZZES[qi] = { ...quiz, questions: next, questionCount: next.length };
    }
    if (q && !q.id.startsWith('q-')) {
      deleteQuestionBackend(q.id).catch(() => {});
    }
  };

  const addOption = () => setQOptions([...qOptions, '']);
  const removeOption = (idx: number) => {
    if (qOptions.length <= 2) return;
    const next = qOptions.filter((_, i) => i !== idx);
    setQOptions(next);
    if (qCorrectIndex >= next.length) setQCorrectIndex(next.length - 1);
    else if (qCorrectIndex === idx && idx < next.length) setQCorrectIndex(Math.min(idx, next.length - 1));
    else if (qCorrectIndex > idx) setQCorrectIndex(qCorrectIndex - 1);
  };

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <Pressable onPress={() => router.replace('/')} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <ScreenHeader title={quiz.title} subtitle={`${questions.length} perguntas`} />
        </View>
      </View>

      <View style={[styles.writerContentCard, { marginBottom: 16 }]}>
        <Text style={styles.writerContentMeta}>{quiz.description}</Text>
        <Text style={[styles.writerContentMeta, { marginTop: 8 }]}>Nota mínima: {quiz.passingScore}%</Text>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Perguntas</Text>
        <Pressable style={[styles.writerSubmitBtn, { paddingHorizontal: 16, paddingVertical: 8, flex: 0 }]} onPress={openNewQuestion}>
          <Text style={[styles.writerSubmitBtnText, { fontSize: 13 }]}>+ Adicionar</Text>
        </Pressable>
      </View>

      {questions.length === 0 ? (
        <View style={{ paddingVertical: 40, alignItems: 'center' }}>
          <Text style={styles.emptySubtitle}>Nenhuma pergunta ainda. Adiciona a primeira!</Text>
        </View>
      ) : (
        questions.map((q, idx) => (
          <View key={q.id} style={[styles.writerContentCard, { marginBottom: 12 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.gold + '22', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.gold }}>{idx + 1}</Text>
                  </View>
                  <Text style={[styles.writerContentTitle, { marginBottom: 0, flex: 1 }]} numberOfLines={2}>{q.question}</Text>
                </View>
                {q.options.map((opt, oi) => (
                  <View key={oi} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: oi === q.correctIndex ? COLORS.green + '15' : COLORS.surfaceAlt, borderRadius: 8, marginBottom: 4 }}>
                    <Ionicons name={oi === q.correctIndex ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={oi === q.correctIndex ? COLORS.green : COLORS.muted} />
                    <Text style={[styles.writerContentMeta, { fontSize: 13, flex: 1, color: COLORS.text }]}>{opt}</Text>
                  </View>
                ))}
                {q.explanation ? <Text style={[styles.writerContentMeta, { marginTop: 6, fontStyle: 'italic', fontSize: 12, color: COLORS.muted }]}>{q.explanation}</Text> : null}
              </View>
              <View style={{ gap: 6, marginLeft: 8 }}>
                <Pressable onPress={() => openEditQuestion(idx)} style={{ padding: 6, backgroundColor: COLORS.surfaceAlt, borderRadius: 8 }}>
                  <Ionicons name="pencil-outline" size={16} color={COLORS.gold} />
                </Pressable>
                <Pressable onPress={() => deleteQuestion(idx)} style={{ padding: 6, backgroundColor: COLORS.surfaceAlt, borderRadius: 8 }}>
                  <Ionicons name="trash-outline" size={16} color={COLORS.primary} />
                </Pressable>
              </View>
            </View>
          </View>
        ))
      )}

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBody, { maxHeight: '90%' }]}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={[styles.writerFormLabel, { fontSize: 16, color: COLORS.text, marginBottom: 16 }]}>
                {editingIndex !== null ? 'Editar Pergunta' : 'Nova Pergunta'}
              </Text>

              <View style={styles.writerFormGroup}>
                <Text style={styles.writerFormLabel}>Pergunta *</Text>
                <TextInput style={styles.writerFormTextArea} value={qText} onChangeText={setQText} placeholder="Escreve a pergunta" placeholderTextColor={COLORS.muted} multiline numberOfLines={2} />
              </View>

              <View style={styles.writerFormGroup}>
                <Text style={styles.writerFormLabel}>Explicação (opcional)</Text>
                <TextInput style={styles.writerFormInput} value={qExplanation} onChangeText={setQExplanation} placeholder="Explica a resposta correta" placeholderTextColor={COLORS.muted} />
              </View>

              <View style={styles.writerFormGroup}>
                <Text style={styles.writerFormLabel}>Opções de Resposta</Text>
                {qOptions.map((opt, oi) => (
                  <View key={oi} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: COLORS.surfaceAlt, borderRadius: 10, marginBottom: 8 }}>
                    <Pressable onPress={() => setQCorrectIndex(oi)} style={{ padding: 2 }}>
                      <Ionicons name={oi === qCorrectIndex ? 'radio-button-on' : 'radio-button-off'} size={20} color={oi === qCorrectIndex ? COLORS.green : COLORS.muted} />
                    </Pressable>
                    <TextInput style={[styles.writerFormInput, { flex: 1, backgroundColor: 'transparent', borderWidth: 0, paddingHorizontal: 0 }]} value={opt} onChangeText={(t) => { const next = [...qOptions]; next[oi] = t; setQOptions(next); }} placeholder={`Opção ${oi + 1}`} placeholderTextColor={COLORS.muted} />
                    <Pressable onPress={() => removeOption(oi)} disabled={qOptions.length <= 2} style={{ padding: 2 }}>
                      <Ionicons name="close-circle" size={18} color={qOptions.length <= 2 ? COLORS.border : COLORS.primary} />
                    </Pressable>
                  </View>
                ))}
                <Pressable onPress={addOption} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: COLORS.surfaceAlt, borderRadius: 10, marginTop: 4 }}>
                  <Ionicons name="add-circle-outline" size={18} color={COLORS.gold} />
                  <Text style={{ fontSize: 13, color: COLORS.gold, fontWeight: '500' }}>Adicionar opção</Text>
                </Pressable>
                <Text style={[styles.writerContentMeta, { marginTop: 8, fontSize: 11, color: COLORS.green }]}>Toca no rádio ao lado para marcar a resposta correta.</Text>
              </View>

              <View style={styles.writerButtonRow}>
                <Pressable style={styles.writerSubmitBtn} onPress={saveQuestion} disabled={saving}>
                  <Text style={styles.writerSubmitBtnText}>{saving ? 'A salvar...' : 'Salvar Pergunta'}</Text>
                </Pressable>
                <Pressable style={styles.writerDraftBtn} onPress={() => setShowModal(false)}>
                  <Text style={styles.writerDraftBtnText}>Cancelar</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const stylesCache: any = { light: null, dark: null };
let currentStyleSheet: any = null;
function getStyles(theme: 'light' | 'dark') {
  if (!stylesCache[theme]) {
    const c = THEMES[theme];
    stylesCache[theme] = {

  /* ── Modern Comments & Composers ─────────────────────────── */
  composerCard: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: c.border,
    marginTop: 8,
  },
  composerInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surfaceAlt,
    borderRadius: 24,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 4,
    minHeight: 44,
    borderWidth: 1,
    borderColor: c.border,
  },
  composerInput: {
    flex: 1,
    color: c.text,
    fontSize: 14,
    maxHeight: 120,
    paddingVertical: 8,
    paddingRight: 8,
  },
  composerSendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentCard: {
    backgroundColor: c.surface,
    borderRadius: 18,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: c.border,
  },
  commentHeader: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  commentMeta: {
    flex: 1,
  },
  commentName: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  commentDate: {
    fontSize: 11,
    color: c.muted,
    marginTop: 1,
  },
  commentBody: {
    fontSize: 13,
    lineHeight: 19,
    color: c.textSoft,
    paddingLeft: 48,
  },
  commentLikeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: c.surfaceAlt,
    borderWidth: 1,
    borderColor: c.border,
  },
  commentLikeCount: {
    fontSize: 11,
    fontWeight: '800',
    color: c.muted,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
  },
  commentAvatarText: {
    color: c.primary,
    fontWeight: '900',
    fontSize: 15,
  },

  /* ── Shell & Navigation ──────────────────────────────────── */
  shell: {
    flex: 1,
    backgroundColor: c.background,
  },
  brandBar: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: c.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 6,
  },
  brandLogoWrap: {
    flexShrink: 0,
  },
  brandCopy: {
    flex: 1,
    minWidth: 0,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: c.text,
    letterSpacing: 0.2,
  },
  brandSubtitle: {
    marginTop: 1,
    fontSize: 11,
    color: c.textSoft,
    letterSpacing: 0.3,
  },
  brandBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
  },
  appIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.gold,
  },
  shellContent: {
    flex: 1,
  },

  /* ── Bottom Nav ──────────────────────────────────────────── */
  bottomNav: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.surface,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowOffset: { width: 0, height: -3 },
    shadowRadius: 12,
    elevation: 14,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 14,
  },
  navItemActive: {
    backgroundColor: c.primary + '1A',
  },
  navIconWrap: {
    width: 40,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    fontSize: 10,
    color: c.muted,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  navLabelActive: {
    color: c.primaryLight,
    fontWeight: '800',
  },

  /* ── Page Layout ─────────────────────────────────────────── */
  pagePad: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 32,
    gap: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerAccentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerAccentBar: {
    width: 4,
    height: 26,
    borderRadius: 3,
    backgroundColor: c.primary,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: c.muted,
  },

  /* ── Section Title ───────────────────────────────────────── */
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  sectionAccent: {
    width: 3,
    height: 18,
    borderRadius: 2,
    backgroundColor: c.primary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: c.text,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: c.muted,
    lineHeight: 18,
  },

  /* ── Hero ────────────────────────────────────────────────── */
  heroCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: c.primaryDark,
    minHeight: 380,
    shadowColor: c.primary,
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 10,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9,4,6,0.68)',
  },
  heroContent: {
    padding: 24,
    paddingTop: 30,
    gap: 14,
    justifyContent: 'flex-end',
    minHeight: 380,
  },
  heroRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 'auto',
  },
  heroFeaturedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: c.gold + '22',
    borderWidth: 1,
    borderColor: c.gold + '55',
  },
  heroFeaturedText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.goldLight,
    letterSpacing: 0.3,
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  heroText: {
    fontSize: 13,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.72)',
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    marginTop: 4,
  },
  heroButtonPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: c.primary,
    shadowColor: c.primary,
    shadowOpacity: 0.6,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 6,
  },
  heroButtonSecondary: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroButtonSecondaryText: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '700',
    fontSize: 14,
  },

  /* ── Buttons ─────────────────────────────────────────────── */
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: c.primary,
    shadowColor: c.primary,
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 4,
  },
  primaryButtonSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: c.primary,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 0.2,
  },
  secondaryButton: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: c.surfaceAlt,
    borderWidth: 1,
    borderColor: c.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: c.textSoft,
    fontWeight: '700',
    fontSize: 14,
  },
  linkText: {
    color: c.primaryLight,
    fontWeight: '800',
    fontSize: 13,
  },

  /* ── Stat Cards ──────────────────────────────────────────── */
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flexGrow: 1,
    minWidth: 140,
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: c.border,
  },
  statIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  statDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: c.text,
  },
  statLabel: {
    fontSize: 11,
    color: c.muted,
    fontWeight: '600',
    letterSpacing: 0.3,
  },

  /* ── Chips & Filters ─────────────────────────────────────── */
  chipRail: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterButton: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    backgroundColor: c.primary,
    borderColor: c.primaryLight,
    shadowColor: c.primary,
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 3,
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.muted,
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  sortButton: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortButtonActive: {
    backgroundColor: c.primary + '22',
    borderColor: c.primary,
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.muted,
  },
  sortButtonTextActive: {
    color: c.primaryLight,
  },
  resultsText: {
    fontSize: 12,
    color: c.muted,
    fontWeight: '600',
  },

  /* ── Search Box ──────────────────────────────────────────── */
  searchBox: {
    minHeight: 50,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: c.surface,
    borderWidth: 1.5,
    borderColor: c.primaryLight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 4,
  },
  searchIcon: {
    fontSize: 20,
    color: c.primary,
    fontWeight: '900',
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    color: c.text,
    fontSize: 14,
    fontWeight: '500',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.primaryLight,
  },

  /* ── Grid ────────────────────────────────────────────────── */
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    minWidth: 0,
  },

  /* ── Content Card ────────────────────────────────────────── */
  card: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 4,
  },
  compactCard: {
    flexDirection: 'row',
    minHeight: 120,
  },
  cardImageWrap: {
    position: 'relative',
    width: '100%',
    height: 200,
  },
  compactImageWrap: {
    position: 'relative',
    width: 120,
    minHeight: 120,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    backgroundColor: c.surfaceAlt,
  },
  compactImage: {
    width: '100%',
    height: '100%',
    backgroundColor: c.surfaceAlt,
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  cardGradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9,4,6,0.5)',
  },
  cardTopBadges: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardTypePill: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardTypePillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  cardJindungoStack: {
    alignItems: 'flex-end',
    gap: 5,
    marginLeft: 'auto',
  },
  cardJindungoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: c.orange,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  cardJindungoText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  cardLockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  cardLockText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  cardDurationPill: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  cardDurationText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 11,
    fontWeight: '700',
  },
  cardBody: {
    padding: 14,
    gap: 8,
    flex: 1,
  },
  cardBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cardCategoryWrap: {
    alignSelf: 'flex-start',
  },
  cardCategoryPill: {
    backgroundColor: c.primary + '30',
    color: c.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 11,
    fontWeight: '800',
    overflow: 'hidden',
    letterSpacing: 0.2,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
    color: c.text,
    letterSpacing: -0.2,
  },
  cardText: {
    fontSize: 12,
    lineHeight: 18,
    color: c.muted,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  cardAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  forumCardContent: {
    flex: 1,
    minWidth: 0,
  },
  cardAuthorText: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    color: c.muted,
    fontWeight: '600',
  },
  cardStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  cardStatText: {
    fontSize: 11,
    color: c.muted,
    fontWeight: '600',
  },
  cardStatDot: {
    fontSize: 12,
    color: c.muted,
    fontWeight: '900',
  },
  metaText: {
    fontSize: 11,
    color: c.muted,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.985 }],
  },
  horizontalRail: {
    gap: 12,
    paddingRight: 8,
  },
  railItem: {
    width: 280,
  },

  /* ── Info Cards ──────────────────────────────────────────── */
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoCard: {
    flexGrow: 1,
    minWidth: 160,
    backgroundColor: c.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
    gap: 10,
  },
  infoDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
    color: c.muted,
  },

  /* ── Author Cards ────────────────────────────────────────── */
  authorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  authorCard: {
    backgroundColor: c.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
    gap: 10,
  },
  authorTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  authorName: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
  },
  authorMeta: {
    marginTop: 2,
    fontSize: 11,
    color: c.muted,
    fontWeight: '600',
  },
  authorBio: {
    fontSize: 12,
    lineHeight: 18,
    color: c.muted,
  },

  /* ── Forum Cards ─────────────────────────────────────────── */
  forumCard: {
    backgroundColor: c.card,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: c.border,
    gap: 12,
    padding: 14,
  },
  forumPinnedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  forumPinnedText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.goldLight,
    letterSpacing: 0.3,
  },
  forumCardTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  forumTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  forumCategoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: c.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  forumCategoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.muted,
  },
  forumTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    lineHeight: 20,
  },
  forumFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: c.border,
    paddingTop: 10,
  },
  forumStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  replyMetaRow: {
    marginTop: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  replyLikeButton: {
    minHeight: 28,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyLikeText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.primaryLight,
  },

  /* ── Segments ────────────────────────────────────────────── */
  segmentRow: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: c.card,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
  },
  segmentButton: {
    flex: 1,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  segmentButtonActive: {
    backgroundColor: c.primary,
    shadowColor: c.primary,
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 4,
  },
  segmentText: {
    fontSize: 13,
    color: c.muted,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },

  /* ── Ranking ─────────────────────────────────────────────── */
  rankCard: {
    backgroundColor: c.primary,
    borderRadius: 18,
    padding: 20,
    gap: 6,
    shadowColor: c.primary,
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 6,
  },
  rankTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  rankText: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    fontWeight: '700',
  },
  leaderboard: {
    backgroundColor: c.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    marginTop: 12,
    overflow: 'hidden',
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  rankNumber: {
    width: 24,
    textAlign: 'center',
    fontWeight: '900',
    fontSize: 14,
    color: c.muted,
  },
  pointsText: {
    marginTop: 5,
    fontSize: 12,
    fontWeight: '800',
    color: c.primaryLight,
  },

  /* ── Panel ───────────────────────────────────────────────── */
  panel: {
    backgroundColor: c.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
    gap: 12,
  },

  /* ── Profile ─────────────────────────────────────────────── */
  profileHero: {
    backgroundColor: c.card,
    borderRadius: 18,
    overflow: 'hidden',
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
    gap: 12,
  },
  authPanel: {
    backgroundColor: c.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.border,
    padding: 20,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 5,
  },
  authTabRow: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: c.surfaceAlt,
    borderRadius: 12,
    padding: 4,
  },
  authTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authTabActive: {
    backgroundColor: c.primary,
    shadowColor: c.primary,
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 4,
  },
  authTabText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.muted,
  },
  authTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  profileBanner: {
    height: 90,
    borderRadius: 12,
    backgroundColor: c.primary,
    shadowColor: c.primary,
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 4,
  },
  profileTop: {
    marginTop: -48,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  profileActions: {
    flexDirection: 'row',
    gap: 10,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '900',
    color: c.text,
  },
  profileInput: {
    fontSize: 20,
    fontWeight: '900',
    color: c.text,
    paddingVertical: 0,
  },
  profileSegmentRail: {
    gap: 8,
    paddingRight: 8,
  },
  profileSegmentButton: {
    minHeight: 38,
    borderRadius: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceAlt,
    borderWidth: 1,
    borderColor: c.border,
  },
  outlineDangerButton: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.orange + '66',
    backgroundColor: c.orange + '18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineDangerText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.orangeLight,
  },

  /* ── Detail Screens ──────────────────────────────────────── */
  backButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: c.surfaceAlt,
    borderWidth: 1,
    borderColor: c.border,
  },
  detailCard: {
    backgroundColor: c.card,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: c.border,
  },
  detailImage: {
    height: 240,
    backgroundColor: c.surfaceAlt,
  },
  detailBody: {
    padding: 18,
    gap: 12,
  },
  detailTitle: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.5,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceAlt,
    gap: 5,
    alignSelf: 'flex-start',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.textSoft,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  articleBody: {
    fontSize: 14,
    lineHeight: 24,
    color: c.textSoft,
  },
  lockCard: {
    backgroundColor: c.primary,
    borderRadius: 20,
    padding: 20,
    gap: 10,
    shadowColor: c.primary,
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 6,
  },
  lockTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  lockText: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    lineHeight: 20,
  },



  /* ── Fallback & Empty ────────────────────────────────────── */
  detailFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: c.background,
  },
  emptyState: {
    backgroundColor: c.card,
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: c.text,
  },
  emptySubtitle: {
    fontSize: 13,
    color: c.muted,
    lineHeight: 18,
    marginTop: 6,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 20,
    color: c.muted,
    textAlign: 'center',
  },

  /* ── Inputs ──────────────────────────────────────────────── */
  input: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.borderLight,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: c.surfaceAlt,
    color: c.text,
    fontSize: 14,
    fontWeight: '500',
  },
  inputMultiline: {
    minHeight: 110,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleTrack: {
    width: 44,
    height: 24,
    borderRadius: 999,
    backgroundColor: c.surfaceStrong,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.muted,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: c.textSoft,
  },

  /* ── Modal ───────────────────────────────────────────────── */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    padding: 16,
    justifyContent: 'center',
  },
  modalCard: {
    borderRadius: 20,
    backgroundColor: c.surface,
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: c.borderLight,
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 12,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.3,
  },
  errorText: {
    color: c.orangeLight,
    fontWeight: '700',
    fontSize: 12,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },

  /* ── Progress ────────────────────────────────────────────── */
  progressRow: {
    gap: 8,
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: c.textSoft,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: c.surfaceStrong,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: c.primary,
  },
  progressState: {
    fontSize: 12,
    fontWeight: '800',
  },
  subscribedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },

  /* ── Settings ────────────────────────────────────────────── */
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: c.textSoft,
  },
  settingText: {
    marginTop: 3,
    fontSize: 12,
    color: c.muted,
  },

  /* ── Quiz ────────────────────────────────────────────────── */
  reviewCard: {
    backgroundColor: c.surfaceAlt,
    borderRadius: 16,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: c.border,
  },
  answerList: {
    gap: 10,
  },
  answerCard: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  answerCorrect: {
    backgroundColor: c.green + '22',
    borderColor: c.green,
  },
  answerWrong: {
    backgroundColor: c.orange + '22',
    borderColor: c.orange,
  },
  answerLetter: {
    width: 30,
    height: 30,
    borderRadius: 10,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontWeight: '900',
    fontSize: 13,
    color: c.primaryLight,
    backgroundColor: c.primary + '22',
    overflow: 'hidden',
  },
  answerText: {
    flex: 1,
    color: c.textSoft,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  explanationBox: {
    backgroundColor: c.primary + '18',
    borderRadius: 16,
    padding: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: c.primary + '33',
  },
  explanationTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: c.primaryLight,
    letterSpacing: 0.2,
  },
  backButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: c.primaryLight,
  },

  /* ── navIcon (legacy, kept for safety) ──────────────────── */
  navIcon: {
    width: 38,
    height: 34,
    borderRadius: 12,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconText: {
    fontWeight: '800',
    color: c.text,
  },
  appIconText: {
    color: c.textSoft,
    fontWeight: '800',
    fontSize: 14,
  },

  /* ── Writer Styles ────────────────────────────────────── */
  writerBadge: {
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 8, borderWidth: 1,
  },
  writerBadgeText: {
    fontSize: 11, fontWeight: '700', textTransform: 'uppercase',
  },
  writerStatsRow: {
    flexDirection: 'row', gap: 8, marginBottom: 24, flexWrap: 'wrap',
  },
  writerActionsRow: {
    flexDirection: 'row', gap: 12, marginBottom: 24,
  },
  writerActionCard: {
    flex: 1, alignItems: 'center', gap: 8,
    backgroundColor: c.card, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: c.border,
  },
  writerActionIcon: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  writerActionLabel: {
    fontSize: 13, fontWeight: '700', color: c.text,
  },
  writerContentCard: {
    backgroundColor: c.card, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: c.border, marginBottom: 8,
  },
  writerContentTop: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  writerContentTitle: {
    fontSize: 14, fontWeight: '700', color: c.text,
    marginBottom: 2,
  },
  writerContentMeta: {
    fontSize: 11, color: c.muted, fontWeight: '500',
  },
  writerFormGroup: {
    marginBottom: 16,
  },
  writerFormLabel: {
    fontSize: 12, fontWeight: '700', color: c.textSoft,
    marginBottom: 6, textTransform: 'uppercase',
  },
  writerFormInput: {
    backgroundColor: c.surfaceAlt, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: c.text, borderWidth: 1, borderColor: c.border,
  },
  writerFormTextArea: {
    backgroundColor: c.surfaceAlt, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: c.text, borderWidth: 1, borderColor: c.border,
    minHeight: 80, textAlignVertical: 'top',
  },
  writerChipRow: {
    flexDirection: 'row', gap: 8,
  },
  writerTypeChip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10,
    borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceAlt,
  },
  writerTypeChipText: {
    fontSize: 13, fontWeight: '600', color: c.textSoft,
  },
  writerCheckRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: 12, borderRadius: 10,
    backgroundColor: c.surfaceAlt,
  },
  writerCheckLabel: {
    fontSize: 13, color: c.textSoft, fontWeight: '500', flex: 1,
  },
  writerFormDivider: {
    height: 1, backgroundColor: c.borderLight, marginVertical: 8,
  },
  writerSubmitBtn: {
    backgroundColor: c.primary, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', justifyContent: 'center',
    flex: 1,
  },
  writerSubmitBtnText: {
    color: '#FFFFFF', fontSize: 14, fontWeight: '800',
  },
  writerDraftBtn: {
    backgroundColor: c.surfaceAlt, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: c.border, flex: 1,
  },
  writerDraftBtnText: {
    color: c.textSoft, fontSize: 14, fontWeight: '700',
  },
  writerButtonRow: {
    flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 40,
  },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center', alignItems: 'center',
    padding: 20,
  },
  modalBody: {
    backgroundColor: c.surface, borderRadius: 20,
    padding: 24, width: '100%', maxWidth: 480,
    borderWidth: 1, borderColor: c.border,
  },

    };
  }
  return stylesCache[theme];
}

const styles = new Proxy({}, {
  get(target, prop) {
    if (currentStyleSheet) return currentStyleSheet[prop];
    return getStyles(activeTheme)[prop];
  }
}) as any;
