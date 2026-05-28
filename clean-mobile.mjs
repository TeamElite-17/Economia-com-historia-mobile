import fs from 'fs';

const file = 'c:/Users/DELL/OneDrive/Desktop/frontend/react_native_mobile/src/mobile/education-app.tsx';
let content = fs.readFileSync(file, 'utf-8');

const replacement = `export const AUTHORS: Author[] = [];
export const CATEGORIES: string[] = ['Todos'];
export const CONTENT_ITEMS: ContentItem[] = [];
export const QUIZZES: Quiz[] = [];
export const FORUM_POSTS: ForumPost[] = [];
export const MOCK_USERS: User[] = [];
export const RANKING: RankingEntry[] = [];
`;

content = content.replace(/export const AUTHORS: Author\[\] = \[[\s\S]*?\];\s*export function getAuthorById/, replacement + '\nexport function getAuthorById');

fs.writeFileSync(file, content);
