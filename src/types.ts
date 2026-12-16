export type IslandLocationId =
  | 'moon-house'
  | 'star-plaza'
  | 'story-theater'
  | 'moon-academy'
  | 'journal-workshop';

export type Role = 'insider' | 'visitor';
export type ProfileMode = 'teen' | 'child';
export type ThemePreference = 'night' | 'day';
export type PrivacyScope = 'private' | 'friends' | 'public';
export type TaskId = 'sunscreen' | 'eyewear' | 'journal';

export interface DailyProgress {
  date: string;
  completed: TaskId[];
  fragmentAwarded: boolean;
  focusDone: boolean;
  moodDone: boolean;
}

export interface StreakProgress {
  count: number;
  lastFullDate: string | null;
  chestsEarned: number;
}

export interface PuzzleProgress {
  placements: Record<number, number>;
  errors: number;
  completed: boolean;
  completedAt: string | null;
}

export interface AccessibilityPreferences {
  font: 'normal' | 'large';
  contrast: 'normal' | 'high';
  motion: 'full' | 'reduced';
  readAloud: boolean;
}

export interface SaveStateV1 {
  version: 1;
  role: Role;
  profileMode: ProfileMode;
  theme: ThemePreference;
  preferences: AccessibilityPreferences;
  stars: number;
  moonFragments: number;
  moonPrints: number;
  daily: DailyProgress;
  streak: StreakProgress;
  puzzle: PuzzleProgress;
  weekCards: string[];
  started: boolean;
}

export interface IslandLocation {
  id: IslandLocationId;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  accent: string;
  worldX: number;
}

export interface DailyTask {
  id: TaskId;
  title: string;
  description: string;
  action: string;
  icon: string;
}

export interface StoryItem {
  id: string;
  title: string;
  speaker: string;
  duration: string;
  image: string;
  summary: string;
  quote: string;
}

export interface RadioColumn {
  id: string;
  title: string;
  description: string;
  icon: string;
  tone: string;
}

export interface CommunityPost {
  id: string;
  author: string;
  avatar: string;
  time: string;
  text: string;
  stars: number;
  replies: number;
}

export interface MoodPost {
  id: string;
  phase: number;
  time: string;
  text: string;
  replies: number;
}

export interface LibrarySection {
  id: 'life' | 'rights' | 'growth' | 'light';
  title: string;
  caption: string;
  color: string;
}

export interface LibraryArticle {
  id: string;
  section: LibrarySection['id'];
  title: string;
  subtitle: string;
  image: string;
  readingTime: string;
  tags: string[];
  paragraphs: string[];
}

export interface JournalLayer {
  id: 'diary' | 'jar' | 'mailbox' | 'create';
  level: number;
  title: string;
  subtitle: string;
  prompt: string;
}

export interface ExchangeItem {
  id: string;
  title: string;
  description: string;
  cost: number;
  icon: string;
}

export interface GameEventMap {
  'travel:start': { location: IslandLocationId };
  'travel:arrive': { location: IslandLocationId };
  'zone:open': { location: IslandLocationId };
  'zone:close': undefined;
  'state:changed': SaveStateV1;
}

export interface RewardResult {
  completed: boolean;
  starsEarned: number;
  fragmentEarned: boolean;
  chestEarned: boolean;
  streakCount: number;
}

export type GameEventName = keyof GameEventMap;

