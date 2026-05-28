
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, createContext, useContext, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Platform,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
  status: 'published';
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
  thumbnail: string;
  estimatedTime: string;
  participants: number;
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
  points: number;
  quizzesCompleted: number;
  forumReplies: number;
  badge: 'ouro' | 'prata' | 'bronze' | 'participante';
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  bio: string;
  role: 'user' | 'admin';
  subscriptions: string[];
  completedQuizzes: string[];
  watchHistory: string[];
  savedContent: string[];
  joinedAt: string;
  province: string;
  isActive: boolean;
  password?: string;
}

const COLORS = {
  background: '#F8F4F1',
  surface: '#FFFFFF',
  surfaceAlt: '#F0EBE8',
  surfaceStrong: '#E6DDD5',
  text: '#1C1917',
  muted: '#6B7280',
  primary: '#7B1D2D',
  primaryDark: '#5C1520',
  gold: '#C9A84C',
  green: '#5C8A6E',
  orange: '#D64E12',
  border: '#E6DDD5',
};

const TYPE_BADGE_STYLES = {
  video: { label: 'Vídeo', backgroundColor: COLORS.primary, textColor: '#FFFFFF' },
  article: { label: 'Artigo', backgroundColor: '#4A6FA5', textColor: '#FFFFFF' },
  podcast: { label: 'Podcast', backgroundColor: COLORS.green, textColor: '#FFFFFF' },
} as const;

export const AUTHORS: Author[] = [];
export const CATEGORIES: string[] = ['Todos'];
export const CONTENT_ITEMS: ContentItem[] = [];
export const QUIZZES: Quiz[] = [];
export const FORUM_POSTS: ForumPost[] = [];
export const MOCK_USERS: User[] = [];
export const RANKING: RankingEntry[] = [];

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
  return AUTHORS.find((author) => author.id === id);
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
  return date.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
}

const DEFAULT_API_BASE = Platform.OS === 'android' ? 'http://10.0.2.2:8080/api' : 'http://localhost:8080/api';
const API_BASE = (process.env.EXPO_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE).replace(/\/$/, '');
const AUTH_TOKEN_KEY = 'economia-historia-token';
let authToken: string | null = null;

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
  if (init.body && !headers.has('Content-Type')) {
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

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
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
    role: String(raw.role ?? fallback?.role ?? 'ESTUDANTE').toUpperCase().includes('ADMIN') ? 'admin' : 'user',
    subscriptions: fallback?.subscriptions ?? [],
    completedQuizzes: fallback?.completedQuizzes ?? [],
    watchHistory: fallback?.watchHistory ?? [],
    savedContent: fallback?.savedContent ?? [],
    joinedAt: String(raw.registrationDate ?? fallback?.joinedAt ?? new Date().toISOString().split('T')[0]),
    province: fallback?.province ?? String(raw.preferredLanguage ?? 'Angola'),
    isActive: fallback?.isActive ?? true,
    password: String(raw.password ?? fallback?.password ?? ''),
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
    category: String(raw.topicName ?? fallback?.category ?? 'Geral'),
    likes: fallback?.likes ?? 0,
    views: fallback?.views ?? 0,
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
    authorId: fallback?.authorId ?? AUTHORS[0]?.id ?? 'a1',
    thumbnail: String(raw.thumbnailUrl ?? fallback?.thumbnail ?? AUTHORS[0]?.avatar ?? ''),
    duration: String(raw.durationSeconds ? `${Math.max(1, Math.floor(Number(raw.durationSeconds) / 60))} min` : fallback?.duration ?? ''),
    views: fallback?.views ?? 0,
    likes: fallback?.likes ?? 0,
    publishedAt: String(raw.publishedAt ?? fallback?.publishedAt ?? new Date().toISOString().split('T')[0]),
    tags: fallback?.tags ?? [],
    isJindungo: fallback?.isJindungo ?? false,
    featured: fallback?.featured ?? false,
    content: String(raw.sourceUrl ?? raw.fileUrl ?? fallback?.content ?? ''),
    status: fallback?.status ?? 'published',
  } satisfies ContentItem;
}

function mapQuiz(raw: ApiRecord) {
  const fallback = findFallback(QUIZZES, raw);
  return {
    id: String(raw.quizId ?? raw.id ?? fallback?.id ?? `quiz-${Date.now()}`),
    title: String(raw.title ?? fallback?.title ?? 'Quiz sem título'),
    description: String(raw.description ?? fallback?.description ?? ''),
    category: fallback?.category ?? 'Geral',
    difficulty: fallback?.difficulty ?? 'medio',
    questions: fallback?.questions ?? [],
    thumbnail: fallback?.thumbnail ?? AUTHORS[0]?.avatar ?? '',
    estimatedTime: fallback?.estimatedTime ?? '5 min',
    participants: fallback?.participants ?? 0,
    status: fallback?.status ?? 'published',
  } satisfies Quiz;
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
    requestJson<unknown>('/v1/posts'),
    requestJson<unknown>('/v1/comments'),
    requestJson<unknown>('/v1/categories'),
    requestJson<unknown>('/v1/users'),
  ]);

  const contentItems = results[0].status === 'fulfilled' ? extractArray<ApiRecord>(results[0].value).map(mapContentItem) : [];
  const quizzes = results[1].status === 'fulfilled' ? extractArray<ApiRecord>(results[1].value).map(mapQuiz) : [];
  const threads = results[2].status === 'fulfilled' ? extractArray<ApiRecord>(results[2].value) : [];
  const posts = results[3].status === 'fulfilled' ? extractArray<ApiRecord>(results[3].value) : [];
  const comments = results[4].status === 'fulfilled' ? extractArray<ApiRecord>(results[4].value) : [];
  const categories = results[5].status === 'fulfilled' ? extractArray<ApiRecord>(results[5].value) : [];
  const users = results[6].status === 'fulfilled' ? extractArray<ApiRecord>(results[6].value).map(mapUser) : [];

  if (categories.length > 0) {
    applyBackendCategories(categories.map((item) => String(item.name ?? item.slug ?? '')));
  }

  if (contentItems.length > 0) {
    replaceArray(CONTENT_ITEMS, contentItems);
  }

  if (quizzes.length > 0) {
    replaceArray(QUIZZES, quizzes);
  }

  if (threads.length > 0 || posts.length > 0 || comments.length > 0) {
    const repliesByPostId = new Map<string, ForumReply[]>();
    for (const comment of comments) {
      const postId = String(comment.postId ?? '');
      const current = repliesByPostId.get(postId) ?? [];
      current.push(mapForumReply(comment));
      repliesByPostId.set(postId, current);
    }

    const mappedPosts = threads.map((thread) => {
      const threadId = String(thread.threadId ?? thread.id ?? '');
      const firstPost = posts.find((post) => String(post.threadId ?? '') === threadId) ?? {};
      return mapForumPost({ ...thread, ...firstPost, topicName: thread.title, content: firstPost.content ?? thread.description ?? '' }, repliesByPostId.get(String(firstPost.postId ?? '')) ?? []);
    });

    replaceArray(FORUM_POSTS, mappedPosts.length > 0 ? mappedPosts : FORUM_POSTS);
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

async function createForumThreadBackend(payload: { title: string; topicId?: string; forumModuleId?: string }) {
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

async function getPostsByThreadBackend(threadId: string) {
  return requestJson<{ postId: string; threadId: string; userId: string; content: string; postedAt?: string }[]>(`/v1/posts/thread/${threadId}`);
}

async function getCommentsByPostBackend(postId: string) {
  return requestJson<{ commentId: string; postId: string; userId: string; content: string; commentedAt?: string }[]>(`/v1/comments/post/${postId}`);
}

async function getUserProfileByUserIdBackend(userId: string) {
  return requestJson<{ profileId?: string; userId: string; bio?: string; ageRange?: string; educationLevel?: string; region?: string }>(`/v1/profiles/user/${userId}`);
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

async function createUserProfileBackend(payload: { userId: string; bio?: string; ageRange?: string; educationLevel?: string; region?: string }) {
  return requestJson('/v1/profiles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

async function updateUserProfileBackend(profileId: string, payload: { userId: string; bio?: string; ageRange?: string; educationLevel?: string; region?: string }) {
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
};

type LikeState = Record<string, boolean>;

async function getCollection(userId: string, path: 'history' | 'saved' | 'subscriptions') {
  return requestJson<UserCollectionItem[]>(`/v1/users/${userId}/${path}`);
}

async function addCollectionItem(userId: string, path: 'history' | 'saved' | 'subscriptions', itemType: CollectionItemType, itemId: string) {
  return requestJson<UserCollectionItem>(`/v1/users/${userId}/${path}`, {
    method: 'POST',
    body: JSON.stringify({ userId, itemType, itemId }),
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
  updateUser: (patch: Partial<Pick<User, 'name' | 'bio' | 'province'>>) => void;
  createForumPost: (post: Omit<ForumPost, 'id' | 'likes' | 'views' | 'replies' | 'publishedAt' | 'status' | 'approvedUsers'>) => void;
  toggleContentLike: (contentId: string) => void;
  toggleForumPostLike: (postId: string) => void;
  toggleReplyLike: (replyId: string) => void;
  getContentLikeCount: (contentId: string) => number;
  getForumPostLikeCount: (postId: string) => number;
  getReplyLikeCount: (replyId: string) => number;
  isContentLiked: (contentId: string) => boolean;
  isForumPostLiked: (postId: string) => boolean;
  isReplyLiked: (replyId: string) => boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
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

    const updateUser = (patch: Partial<Pick<User, 'name' | 'bio' | 'province'>>) => {
      if (!isAuthenticated) return;
      setUser((current) => {
        const next = { ...current, ...patch };
        const payload = {
          userId: next.id,
          bio: next.bio,
          region: next.province,
          educationLevel: '',
          ageRange: '',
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
      setContentLikes((current) => ({
        ...current,
        [contentId]: !current[contentId],
      }));
    };

    const toggleForumPostLike = (postId: string) => {
      setForumPostLikes((current) => ({
        ...current,
        [postId]: !current[postId],
      }));
    };

    const toggleReplyLike = (replyId: string) => {
      setReplyLikes((current) => ({
        ...current,
        [replyId]: !current[replyId],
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
        const createdThread = await createForumThreadBackend({ title: post.title });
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
        role: (String(response.role ?? 'ESTUDANTE').toLowerCase().includes('admin') ? 'admin' : 'user') as 'admin' | 'user',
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
        role: (String(response.role ?? 'ESTUDANTE').toLowerCase().includes('admin') ? 'admin' : 'user') as 'admin' | 'user',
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
      getContentLikeCount,
      getForumPostLikeCount,
      getReplyLikeCount,
      isContentLiked,
      isForumPostLiked,
      isReplyLiked,
      login,
      register,
      logout,
    };
  }, [user, forumPosts, contentLikes, forumPostLikes, replyLikes, isAuthenticated, dataVersion, profileId]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useMobileApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useMobileApp must be used within MobileAppProvider');
  }
  return context;
}

function AppIcon({ color }: { color: string }) {
  return (
    <View style={[styles.appIcon, { backgroundColor: color }]}>
      <Ionicons name="book" size={18} color="#FFFFFF" />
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
        <Text style={styles.pageTitle}>{title}</Text>
        {subtitle ? <Text style={styles.pageSubtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statDot, { backgroundColor: color }]} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Chip({ label, active, onPress, tone = 'primary' }: { label: string; active?: boolean; onPress?: () => void; tone?: 'primary' | 'muted' | 'gold' | 'green' | 'orange' }) {
  const backgroundColor = active
    ? COLORS.primary
    : tone === 'gold'
      ? '#F8F2DE'
      : tone === 'green'
        ? '#EBF3EE'
        : tone === 'orange'
          ? '#FEF0E6'
          : COLORS.surface;

  const color = active
    ? '#FFFFFF'
    : tone === 'gold'
      ? COLORS.gold
      : tone === 'green'
        ? COLORS.green
        : tone === 'orange'
          ? COLORS.orange
          : COLORS.muted;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.chip, { backgroundColor, opacity: pressed ? 0.85 : 1 }]}>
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

function Avatar({ uri, size = 44 }: { uri: string; size?: number }) {
  return (
    <Image
      source={{ uri }}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: COLORS.surfaceAlt }}
      contentFit="cover"
    />
  );
}

function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionTitleRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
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
    <Pressable style={({ pressed }) => [styles.card, compact && styles.compactCard, pressed && styles.pressed]} onPress={() => router.push(`/conteudo/${content.id}`)}>
      <View style={compact ? styles.compactImageWrap : styles.cardImageWrap}>
        <Image source={{ uri: content.thumbnail }} style={compact ? styles.compactImage : styles.cardImage} contentFit="cover" />
        <View style={styles.cardOverlay} />
        <View style={styles.cardTopBadges}>
          <View style={[styles.cardTypePill, { backgroundColor: TYPE_BADGE_STYLES[content.type].backgroundColor }]}>
            <Text style={[styles.cardTypePillText, { color: TYPE_BADGE_STYLES[content.type].textColor }]}>
              {TYPE_BADGE_STYLES[content.type].label}
            </Text>
          </View>
          {content.isJindungo ? (
            <View style={styles.cardJindungoStack}>
              <View style={styles.cardJindungoPill}>
                <Text style={styles.cardJindungoText}>Jindungo</Text>
              </View>
              {locked ? (
                <View style={styles.cardLockPill}>
                  <Text style={styles.cardLockText}>Subscritores</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
        <View style={styles.cardDurationPill}>
          <Text style={styles.cardDurationText}>{content.duration}</Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.cardCategoryWrap}>
          <Text style={styles.cardCategoryPill}>{content.category}</Text>
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {content.title}
        </Text>
        <Text style={styles.cardText} numberOfLines={2}>
          {content.description}
        </Text>

        <View style={styles.cardAuthorRow}>
          <Avatar uri={author?.avatar ?? ''} size={20} />
          <Text style={styles.cardAuthorText} numberOfLines={1}>
            {author?.name}
          </Text>
        </View>

        <View style={styles.cardStatsRow}>
          <Text style={styles.cardStatText}>{formatViews(content.views)}</Text>
          <Text style={styles.cardStatDot}>•</Text>
          <Text style={styles.cardStatText}>{formatViews(likeCount)}</Text>
          <Text style={styles.cardStatDot}>•</Text>
          <Text style={styles.cardStatText}>{formatDate(content.publishedAt)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function QuizCard({ quiz }: { quiz: Quiz }) {
  const router = useRouter();

  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={() => router.push(`/quiz/${quiz.id}`)}>
      <Image source={{ uri: quiz.thumbnail }} style={styles.cardImage} contentFit="cover" />
      <View style={styles.cardBody}>
        <View style={styles.cardBadges}>
          <Chip label={quiz.category} tone="muted" />
          <DifficultyBadge difficulty={quiz.difficulty} />
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {quiz.title}
        </Text>
        <Text style={styles.cardText} numberOfLines={2}>
          {quiz.description}
        </Text>
        <View style={styles.cardFooter}>
          <Text style={styles.metaText}>{quiz.questions.length} perguntas</Text>
          <Text style={styles.metaText}>{quiz.estimatedTime}</Text>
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
      <View style={styles.forumCardTop}>
        <Avatar uri={author?.avatar ?? ''} size={40} />
        <View style={styles.forumCardContent}>
          <View style={styles.cardBadges}>
            {post.isPinned ? <Chip label="Fixado" tone="gold" /> : null}
            <Chip label={post.isPrivate ? 'Privado' : 'Aberto'} tone={post.isPrivate ? 'orange' : 'green'} />
            <Chip label={post.category} tone="muted" />
          </View>
          <Text style={styles.forumTitle} numberOfLines={2}>
            {post.title}
          </Text>
          <Text style={styles.cardText} numberOfLines={2}>
            {post.content}
          </Text>
        </View>
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{author?.name}</Text>
        <Text style={styles.metaText}>•</Text>
        <Text style={styles.metaText}>{formatDate(post.publishedAt)}</Text>
        <Text style={styles.metaText}>•</Text>
        <Text style={styles.metaText}>{formatViews(post.views)} vistas</Text>
        <Text style={styles.metaText}>•</Text>
        <Text style={styles.metaText}>{formatViews(likeCount)} gostos</Text>
      </View>
    </Pressable>
  );
}

function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const current = pathname.startsWith('/explore')
    ? 'explore'
    : pathname.startsWith('/quiz')
      ? 'quiz'
      : pathname.startsWith('/forum')
        ? 'forum'
        : pathname.startsWith('/perfil')
          ? 'perfil'
          : 'home';

  const tabs = [
    { key: 'home', label: 'Início', path: '/', icon: 'home', iconOutline: 'home-outline' },
    { key: 'explore', label: 'Explorar', path: '/explore', icon: 'compass', iconOutline: 'compass-outline' },
    { key: 'quiz', label: 'Quiz', path: '/quiz', icon: 'help-circle', iconOutline: 'help-circle-outline' },
    { key: 'forum', label: 'Fórum', path: '/forum', icon: 'chatbubbles', iconOutline: 'chatbubbles-outline' },
    { key: 'perfil', label: 'Perfil', path: '/perfil', icon: 'person', iconOutline: 'person-outline' },
  ] as const;

  return (
    <View style={styles.bottomNav}>
      {tabs.map((tab) => {
        const active = current === tab.key;
        return (
          <Pressable key={tab.key} onPress={() => router.replace(tab.path)} style={({ pressed }) => [styles.navItem, pressed && { opacity: 0.8 }] }>
            <View style={[styles.navIcon, active && { backgroundColor: COLORS.primary }]}>
              <Ionicons
                name={active ? tab.icon : tab.iconOutline}
                size={18}
                color={active ? '#FFFFFF' : COLORS.text}
              />
            </View>
            <Text style={[styles.navLabel, active && { color: COLORS.primary }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function PageShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hideNav =
    pathname.startsWith('/conteudo/') || pathname.startsWith('/quiz/') || pathname.startsWith('/forum/');

  return (
    <SafeAreaView style={styles.shell} edges={['top']}>
      <View style={styles.brandBar}>
        <View style={styles.brandCopy}>
          <Text style={styles.brandTitle}>Economia com História</Text>
          <Text style={styles.brandSubtitle}>Aprendizagem, debate e quizzes no telemóvel</Text>
        </View>
        <AppIcon color={COLORS.gold} />
      </View>
      <View style={styles.shellContent}>{children}</View>
      {!hideNav ? <BottomNav /> : null}
    </SafeAreaView>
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
            <Chip label="Destaque" tone="orange" />
            {featured.isJindungo ? <Chip label="Jindungo" tone="gold" /> : null}
          </View>
          <Text style={styles.heroTitle}>{featured.title}</Text>
          <Text style={styles.heroText}>{featured.description}</Text>
          <View style={styles.heroActions}>
            <Pressable style={styles.primaryButton} onPress={() => (CONTENT_ITEMS.length > 0 ? router.push(`/conteudo/${featured.id}`) : router.push('/explore'))}>
              <Text style={styles.primaryButtonText}>Ver agora</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={() => router.push('/explore')}>
              <Text style={styles.secondaryButtonText}>Explorar</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.statGrid}>
        <StatCard label="Conteúdos" value={`${CONTENT_ITEMS.length}+`} color={COLORS.primary} />
        <StatCard label="Quizzes" value={String(QUIZZES.length)} color={COLORS.gold} />
        <StatCard label="Fórum" value={String(FORUM_POSTS.length)} color={COLORS.green} />
        <StatCard label="Autores" value={String(AUTHORS.length)} color={COLORS.orange} />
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
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.tags.some((tag) => tag.toLowerCase().includes(q)),
      );
    }

    if (sortBy === 'popular') items.sort((a, b) => b.views - a.views);
    else if (sortBy === 'liked') items.sort((a, b) => getContentLikeCount(b.id) - getContentLikeCount(a.id));
    else items.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));

    return items;
  }, [activeCategory, getContentLikeCount, jindungoOnly, search, sortBy, typeFilter]);

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <ScreenHeader title="Explorar" subtitle="Vídeos, artigos e podcasts sobre economia e sociedade angolana" />

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Pesquisar por título, tema ou palavra-chave"
          placeholderTextColor="#8B8680"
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
  const ranking = [...RANKING].sort((a, b) => b.points - a.points);
  const currentRank = ranking.findIndex((entry) => entry.userId === user.id) + 1;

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
          <View style={styles.leaderboard}>
            {ranking.map((entry, index) => {
              const current = getUserById(entry.userId);
              const badge = entry.badge === 'ouro' ? 'Ouro' : entry.badge === 'prata' ? 'Prata' : entry.badge === 'bronze' ? 'Bronze' : 'Participante';
              return (
                <View key={entry.userId} style={styles.leaderRow}>
                  <Text style={styles.rankNumber}>{index + 1}</Text>
                  <Avatar uri={current?.avatar ?? ''} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.authorName}>{current?.name}</Text>
                    <Text style={styles.authorMeta}>{current?.province}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Chip label={badge} tone={entry.badge === 'ouro' ? 'gold' : entry.badge === 'prata' ? 'muted' : entry.badge === 'bronze' ? 'orange' : 'primary'} />
                    <Text style={styles.pointsText}>{entry.points} pts</Text>
                  </View>
                </View>
              );
            })}
          </View>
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
      <ScreenHeader title="Fórum" subtitle="Debate, partilha e aprende com a comunidade" action={<Pressable style={styles.primaryButtonSmall} onPress={() => setShowComposer(true)}><Text style={styles.primaryButtonText}>Novo tópico</Text></Pressable>} />

      <View style={styles.filterRow}>
        {['Todos', ...CATEGORIES.slice(1, 7)].map((item) => (
          <Chip key={item} label={item} active={activeCategory === item} onPress={() => setActiveCategory(item)} />
        ))}
      </View>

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
            <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Título" placeholderTextColor="#8B8680" />
            <TextInput style={styles.input} value={category} onChangeText={setCategory} placeholder="Categoria" placeholderTextColor="#8B8680" />
            <TextInput style={[styles.input, styles.inputMultiline]} value={content} onChangeText={setContent} placeholder="Conteúdo" placeholderTextColor="#8B8680" multiline numberOfLines={5} textAlignVertical="top" />
            <TextInput style={styles.input} value={tags} onChangeText={setTags} placeholder="Tags separadas por vírgula" placeholderTextColor="#8B8680" />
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

  useEffect(() => {
    setName(user.name);
    setBio(user.bio);
  }, [user.bio, user.name]);

  const saveProfile = () => {
    updateUser({ name, bio });
    setEditing(false);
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
              placeholderTextColor="#8B8680"
            />
          ) : null}

          <TextInput
            style={styles.input}
            value={authEmail}
            onChangeText={setAuthEmail}
            placeholder="Email"
            placeholderTextColor="#8B8680"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <TextInput
            style={styles.input}
            value={authPassword}
            onChangeText={setAuthPassword}
            placeholder="Palavra-passe"
            placeholderTextColor="#8B8680"
            secureTextEntry
          />

          {authError ? <Text style={styles.errorText}>{authError}</Text> : null}

          <Pressable style={styles.primaryButton} onPress={submitAuth}>
            <Text style={styles.primaryButtonText}>{authMode === 'login' ? 'Entrar' : 'Criar conta'}</Text>
          </Pressable>
        </View>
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
        <StatCard label="Vistos" value={String(watched.length)} color={COLORS.primary} />
        <StatCard label="Quizzes" value={String(completed.length)} color={COLORS.gold} />
        <StatCard label="Subscrições" value={String(subscribed.length)} color={COLORS.green} />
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
          {['Notificações de novos conteúdos', 'Respostas do fórum', 'Recomendações personalizadas'].map((label) => (
            <View key={label} style={styles.settingRow}>
              <View>
                <Text style={styles.settingTitle}>{label}</Text>
                <Text style={styles.settingText}>Ativo por padrão nesta versão móvel.</Text>
              </View>
              <View style={styles.toggleTrack}>
                <View style={styles.toggleKnob} />
              </View>
            </View>
          ))}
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

export function SubscriptionsScreen() {
  const { user } = useMobileApp();
  const subscribedAuthors = AUTHORS.filter((author) => user.subscriptions.includes(author.id));
  const feed = CONTENT_ITEMS.filter((content) => user.subscriptions.includes(content.authorId)).sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
      <ScreenHeader title="Subscrições" subtitle="Segue os autores que mais acompanhas" />
      {subscribedAuthors.length > 0 ? (
        <View style={styles.authorGrid}>
          {subscribedAuthors.map((author) => (
            <View key={author.id} style={styles.authorCard}>
              <View style={styles.authorTop}>
                <Avatar uri={author.avatar} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.authorName}>{author.name}</Text>
                  <Text style={styles.authorMeta}>{author.specialty}</Text>
                </View>
              </View>
              <Text style={styles.authorBio}>{author.bio}</Text>
              <Text style={styles.metaText}>{formatViews(author.subscribers)} subscritores</Text>
            </View>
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

export function ContentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, subscribeToAuthor, unsubscribeFromAuthor, saveContent, unsaveContent, addToHistory, toggleContentLike, getContentLikeCount, isContentLiked } = useMobileApp();
  const content = CONTENT_ITEMS.find((item) => item.id === id);
  const [comments, setComments] = useState([
    { id: '1', user: 'Maria Fernandes', text: 'Conteúdo excelente e muito claro.', date: '2024-03-16' },
    { id: '2', user: 'Carlos Mwangi', text: 'A ligação entre inflação e guerra ficou muito bem explicada.', date: '2024-03-17' },
  ]);
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (content) addToHistory(content.id);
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

  const submitComment = () => {
    if (!comment.trim()) return;
    setComments((current) => [
      { id: String(Date.now()), user: user.name, text: comment.trim(), date: new Date().toISOString().split('T')[0] },
      ...current,
    ]);
    setComment('');
  };

  return (
    <ScrollView contentContainerStyle={styles.pagePad} showsVerticalScrollIndicator={false}>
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
            <Text style={styles.metaText}>{formatViews(content.views)} vistas</Text>
            <Text style={styles.metaText}>{formatViews(likeCount)} gostos</Text>
            <Text style={styles.metaText}>{formatDate(content.publishedAt)}</Text>
          </View>
          <View style={styles.actionsRow}>
            <Pressable style={styles.actionButton} onPress={() => toggleContentLike(content.id)}>
              <Text style={styles.actionButtonText}>{liked ? 'Gostei' : 'Gosto'}</Text>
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
        <View style={styles.authorCard}>
          <View style={styles.authorTop}>
            <Avatar uri={author.avatar} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.authorName}>{author.name}</Text>
              <Text style={styles.authorMeta}>{author.specialty} • {formatViews(author.subscribers)} subs.</Text>
            </View>
          </View>
          <Text style={styles.authorBio}>{author.bio}</Text>
        </View>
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
        <View style={styles.panel}>
          <Text style={styles.sectionTitle}>Conteúdo do artigo</Text>
          <Text style={styles.articleBody}>{content.content}</Text>
        </View>
      ) : null}

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Comentários</Text>
        <TextInput style={[styles.input, styles.inputMultiline]} value={comment} onChangeText={setComment} placeholder="Adicionar um comentário" placeholderTextColor="#8B8680" multiline />
        <Pressable style={[styles.primaryButton, { marginTop: 10, alignSelf: 'flex-end' }]} onPress={submitComment}>
          <Text style={styles.primaryButtonText}>Comentar</Text>
        </Pressable>
        {comments.map((item) => (
          <View key={item.id} style={styles.commentRow}>
            <View style={styles.commentAvatar}><Text style={styles.commentAvatarText}>{item.user.slice(0, 1)}</Text></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.commentName}>{item.user}</Text>
              <Text style={styles.commentText}>{item.text}</Text>
              <Text style={styles.metaText}>{formatDate(item.date)}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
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
            participants: localQuiz?.participants ?? 0,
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
            <Pressable style={styles.primaryButton} onPress={() => setPhase('quiz')}>
              <Text style={styles.primaryButtonText}>Começar quiz</Text>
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
          <Text style={styles.detailTitle}>{percentage >= 80 ? 'Excelente!' : percentage >= 60 ? 'Bom trabalho!' : 'Continua a estudar'}</Text>
          <Text style={styles.sectionSubtitle}>{score}/{quiz.questions.length} respostas corretas • {percentage}%</Text>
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
  const { forumPosts, isAuthenticated, user, toggleForumPostLike, getForumPostLikeCount, isForumPostLiked, toggleReplyLike, getReplyLikeCount, isReplyLiked } = useMobileApp();
  const post = forumPosts.find((item) => item.id === id);
  const [replies, setReplies] = useState<ForumReply[]>(() => post?.replies ?? []);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadReplies = async () => {
      try {
        if (!post) return;
        setReplies(post.replies ?? []);
        const threadId = post.backendThreadId || post.id;
        const posts = await getPostsByThreadBackend(threadId);
        const rootPostId = post.backendMainPostId || posts[0]?.postId;
        if (!rootPostId) return;

        const backendReplies = await getCommentsByPostBackend(rootPostId);
        if (cancelled) return;

        setReplies(backendReplies.map((item) => ({
          id: item.commentId,
          content: item.content,
          authorId: item.userId,
          publishedAt: (item.commentedAt || new Date().toISOString()).split('T')[0],
          likes: 0,
        })));
      } catch {
        // Mantém replies locais se a API falhar.
      }
    };

    void loadReplies();

    return () => {
      cancelled = true;
    };
  }, [post]);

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
  const postLiked = isForumPostLiked(post.id);
  const postLikeCount = getForumPostLikeCount(post.id);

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
      const posts = await getPostsByThreadBackend(threadId);
      const rootPostId = post.backendMainPostId || posts[0]?.postId;

      if (rootPostId) {
        const created = await createForumCommentBackend({
          postId: rootPostId,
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
          <Text style={styles.metaText}>{author?.name}</Text>
          <Text style={styles.metaText}>{formatDate(post.publishedAt)}</Text>
          <Text style={styles.metaText}>{formatViews(post.views)} vistas</Text>
          <Text style={styles.metaText}>{formatViews(postLikeCount)} gostos</Text>
        </View>
        <View style={styles.actionsRow}>
          <Pressable style={styles.actionButton} onPress={() => toggleForumPostLike(post.id)}>
            <Text style={styles.actionButtonText}>{postLiked ? 'Gostei' : 'Gosto'}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Respostas</Text>
        {replies.length > 0 ? replies.map((reply) => {
          const replyAuthor = getUserById(reply.authorId);
          const replyLiked = isReplyLiked(reply.id);
          const replyLikeCount = getReplyLikeCount(reply.id);
          return (
            <View key={reply.id} style={styles.commentRow}>
              <Avatar uri={replyAuthor?.avatar ?? ''} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={styles.commentName}>{replyAuthor?.name}</Text>
                <Text style={styles.commentText}>{reply.content}</Text>
                <View style={styles.replyMetaRow}>
                  <Text style={styles.metaText}>{formatDate(reply.publishedAt)}</Text>
                  <Text style={styles.metaText}>•</Text>
                  <Text style={styles.metaText}>{replyLikeCount} gostos</Text>
                  <Pressable style={styles.replyLikeButton} onPress={() => toggleReplyLike(reply.id)}>
                    <Text style={styles.replyLikeText}>{replyLiked ? 'Gostei' : 'Gosto'}</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        }) : <Text style={styles.emptyText}>Ainda não há respostas.</Text>}
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Adicionar resposta</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          value={comment}
          onChangeText={setComment}
          placeholder={isAuthenticated ? 'Escreve a tua resposta' : 'Entra para responder'}
          placeholderTextColor="#8B8680"
          editable={isAuthenticated}
          multiline
        />
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <Pressable
          style={[styles.primaryButton, { marginTop: 10, opacity: sending ? 0.6 : 1 }]}
          onPress={() => {
            if (!isAuthenticated) router.push('/perfil');
            else void submitReply();
          }}
          disabled={sending}
        >
          <Text style={styles.primaryButtonText}>{sending ? 'A enviar...' : isAuthenticated ? 'Responder' : 'Entrar para responder'}</Text>
        </Pressable>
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

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  brandBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 4,
  },
  brandCopy: {
    flex: 1,
    paddingRight: 12,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  brandSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: 'rgba(255,255,255,0.78)',
  },
  appIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
  },
  appIconText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  shellContent: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: 'rgba(248,244,241,0.98)',
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 10,
    elevation: 10,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  navIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconText: {
    fontWeight: '800',
    color: COLORS.text,
  },
  navLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '700',
  },
  pagePad: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
  },
  pageSubtitle: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.muted,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 18,
  },
  heroCard: {
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: COLORS.primaryDark,
    minHeight: 320,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 18,
    elevation: 6,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(92,21,32,0.72)',
  },
  heroContent: {
    padding: 22,
    gap: 12,
  },
  heroRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  heroText: {
    fontSize: 14,
    lineHeight: 21,
    color: 'rgba(255,255,255,0.84)',
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    marginTop: 4,
  },
  primaryButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonSmall: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  secondaryButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  linkText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flexGrow: 1,
    minWidth: 150,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.muted,
  },
  chipRail: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterButton: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.muted,
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  sortButton: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortButtonActive: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.primary,
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.muted,
  },
  sortButtonTextActive: {
    color: COLORS.primary,
  },
  resultsText: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '700',
  },
  searchBox: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchIcon: {
    fontSize: 18,
    color: COLORS.primary,
    fontWeight: '900',
  },
  searchInput: {
    flex: 1,
    minHeight: 42,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    minWidth: 0,
  },
  card: {
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  compactCard: {
    flexDirection: 'row',
    minHeight: 148,
  },
  cardImageWrap: {
    position: 'relative',
    width: '100%',
    height: 190,
  },
  compactImageWrap: {
    position: 'relative',
    width: 132,
    minHeight: 148,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.surfaceAlt,
  },
  compactImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.surfaceAlt,
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  cardTopBadges: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTypePill: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  cardTypePillText: {
    fontSize: 11,
    fontWeight: '900',
  },
  cardJindungoStack: {
    alignItems: 'flex-end',
    gap: 6,
    marginLeft: 'auto',
  },
  cardJindungoPill: {
    backgroundColor: COLORS.orange,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  cardJindungoText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  cardLockPill: {
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 999,
    paddingHorizontal: 10,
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
    backgroundColor: 'rgba(0,0,0,0.72)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  cardDurationText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  cardBody: {
    padding: 14,
    gap: 10,
    flex: 1,
  },
  cardBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardCategoryWrap: {
    alignSelf: 'flex-start',
  },
  cardCategoryPill: {
    backgroundColor: '#F5E8EB',
    color: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    overflow: 'hidden',
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: COLORS.text,
  },
  cardText: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.muted,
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
    gap: 8,
  },
  forumCardContent: {
    flex: 1,
    minWidth: 0,
  },
  cardAuthorText: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '700',
  },
  cardStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  cardStatText: {
    fontSize: 11,
    color: '#7A726B',
    fontWeight: '700',
  },
  cardStatDot: {
    fontSize: 11,
    color: '#9B948C',
    fontWeight: '900',
  },
  metaText: {
    fontSize: 11,
    color: '#7A726B',
    fontWeight: '700',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  pressed: {
    opacity: 0.82,
  },
  horizontalRail: {
    gap: 12,
    paddingRight: 8,
  },
  railItem: {
    width: 280,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoCard: {
    flexGrow: 1,
    minWidth: 180,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  infoDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.muted,
  },
  authorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  authorCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  authorTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  authorName: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  authorMeta: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '700',
  },
  authorBio: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.muted,
  },
  forumCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  forumCardTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  forumTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 8,
    lineHeight: 21,
  },
  replyMetaRow: {
    marginTop: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  replyLikeButton: {
    minHeight: 26,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyLikeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.surfaceAlt,
    padding: 6,
    borderRadius: 20,
  },
  segmentButton: {
    flex: 1,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  segmentButtonActive: {
    backgroundColor: COLORS.primary,
  },
  segmentText: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '800',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  rankCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    padding: 18,
    gap: 6,
  },
  rankTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  rankText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    fontWeight: '700',
  },
  leaderboard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 12,
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rankNumber: {
    width: 24,
    textAlign: 'center',
    fontWeight: '900',
    color: COLORS.muted,
  },
  pointsText: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
  },
  panel: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  profileHero: {
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    overflow: 'hidden',
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  authPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  authTabRow: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 16,
    padding: 4,
  },
  authTab: {
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authTabActive: {
    backgroundColor: COLORS.primary,
  },
  authTabText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.muted,
  },
  authTabTextActive: {
    color: '#FFFFFF',
  },
  profileBanner: {
    height: 82,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
  },
  profileTop: {
    marginTop: -44,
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
    color: COLORS.text,
  },
  profileInput: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.text,
    paddingVertical: 0,
  },
  profileSegmentRail: {
    gap: 8,
    paddingRight: 8,
  },
  profileSegmentButton: {
    minHeight: 38,
    borderRadius: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
  },
  outlineDangerButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.orange,
    backgroundColor: '#FEF0E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineDangerText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.orange,
  },
  backButton: {
    alignSelf: 'flex-start',
  },
  detailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailImage: {
    height: 220,
    backgroundColor: COLORS.surfaceAlt,
  },
  detailBody: {
    padding: 16,
    gap: 12,
  },
  detailTitle: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '900',
    color: COLORS.text,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    flexGrow: 1,
    minWidth: 96,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  articleBody: {
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.text,
  },
  lockCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    padding: 18,
    gap: 10,
  },
  lockTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  lockText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    lineHeight: 20,
  },
  commentRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentAvatarText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  commentName: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },
  commentText: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
  },
  detailFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24,
  },
  emptyState: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 8,
    width: '100%',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
  },
  input: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  inputMultiline: {
    minHeight: 100,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleTrack: {
    width: 42,
    height: 22,
    borderRadius: 999,
    backgroundColor: '#D6D3D1',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleKnob: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    padding: 16,
    justifyContent: 'center',
  },
  modalCard: {
    borderRadius: 26,
    backgroundColor: COLORS.background,
    padding: 16,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  errorText: {
    color: COLORS.orange,
    fontWeight: '700',
    fontSize: 12,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  progressRow: {
    gap: 8,
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  progressState: {
    fontSize: 12,
    fontWeight: '900',
  },
  subscribedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  settingText: {
    marginTop: 3,
    fontSize: 12,
    color: COLORS.muted,
  },
  reviewCard: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 18,
    padding: 12,
    gap: 6,
  },
  answerList: {
    gap: 10,
  },
  answerCard: {
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  answerCorrect: {
    backgroundColor: '#EBF3EE',
    borderColor: COLORS.green,
  },
  answerWrong: {
    backgroundColor: '#FEF0E6',
    borderColor: COLORS.orange,
  },
  answerLetter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontWeight: '900',
    color: COLORS.primary,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'hidden',
  },
  answerText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  explanationBox: {
    backgroundColor: '#F5E8EB',
    borderRadius: 18,
    padding: 14,
    gap: 6,
  },
  explanationTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primary,
  },
  backButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
