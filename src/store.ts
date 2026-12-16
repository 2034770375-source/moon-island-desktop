import type {
  GameEventMap,
  GameEventName,
  Role,
  RewardResult,
  SaveStateV1,
  TaskId,
  ThemePreference,
} from './types';

const STORAGE_KEY = 'moon-island-desktop.save.v1';

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function dateKeyOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function defaultState(): SaveStateV1 {
  return {
    version: 1,
    role: 'insider',
    profileMode: 'teen',
    theme: 'night',
    preferences: {
      font: 'normal',
      contrast: 'normal',
      motion: 'full',
      readAloud: false,
    },
    stars: 12,
    // 原型从“再完成两件小事即可拼成一周”的状态开始，方便立即体验完整闭环。
    moonFragments: 6,
    moonPrints: 0,
    daily: {
      date: todayKey(),
      completed: ['sunscreen'],
      fragmentAwarded: false,
      focusDone: false,
      moodDone: false,
    },
    streak: {
      count: 6,
      lastFullDate: dateKeyOffset(-1),
      chestsEarned: 0,
    },
    puzzle: {
      placements: {},
      errors: 0,
      completed: false,
      completedAt: null,
    },
    weekCards: [],
    started: false,
  };
}

function normalizeDaily(state: SaveStateV1): SaveStateV1 {
  if (state.daily.date === todayKey()) return state;
  return {
    ...state,
    daily: {
      date: todayKey(),
      completed: [],
      fragmentAwarded: false,
      focusDone: false,
      moodDone: false,
    },
  };
}

function loadState(): SaveStateV1 {
  const fallback = defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveStateV1>;
    if (parsed.version !== 1) return fallback;
    const merged: SaveStateV1 = {
      ...fallback,
      ...parsed,
      preferences: { ...fallback.preferences, ...parsed.preferences },
      daily: { ...fallback.daily, ...parsed.daily },
      streak: { ...fallback.streak, ...parsed.streak },
      puzzle: { ...fallback.puzzle, ...parsed.puzzle },
      weekCards: Array.isArray(parsed.weekCards) ? parsed.weekCards : [],
    };
    return normalizeDaily(merged);
  } catch {
    return fallback;
  }
}

type EventHandler<T> = (event: T) => void;

export class AppStore {
  private state: SaveStateV1 = loadState();
  private handlers = new Map<GameEventName, Set<EventHandler<unknown>>>();

  get snapshot(): Readonly<SaveStateV1> {
    return structuredClone(this.state);
  }

  on<K extends GameEventName>(name: K, handler: EventHandler<GameEventMap[K]>): () => void {
    const listeners = this.handlers.get(name) ?? new Set<EventHandler<unknown>>();
    listeners.add(handler as EventHandler<unknown>);
    this.handlers.set(name, listeners);
    return () => listeners.delete(handler as EventHandler<unknown>);
  }

  emit<K extends GameEventName>(name: K, payload: GameEventMap[K]): void {
    this.handlers.get(name)?.forEach((handler) => handler(payload));
  }

  private commit(next: SaveStateV1): void {
    this.state = next;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    this.emit('state:changed', this.snapshot);
  }

  applyTheme(): void {
    const { theme, preferences } = this.state;
    document.body.dataset.theme = theme;
    document.body.dataset.contrast = preferences.contrast;
    document.body.dataset.motion = preferences.motion;
    document.body.dataset.font = preferences.font;
    document.body.dataset.mode = this.state.profileMode;
    document.body.dataset.role = this.state.role;
  }

  start(role: Role): void {
    this.commit({ ...this.state, role, started: true });
    this.emit('zone:close', undefined);
  }

  setRole(role: Role): void {
    this.commit({ ...this.state, role });
  }

  setProfileMode(profileMode: SaveStateV1['profileMode']): void {
    this.commit({ ...this.state, profileMode });
  }

  setTheme(theme: ThemePreference): void {
    this.commit({ ...this.state, theme });
  }

  togglePreference(key: keyof SaveStateV1['preferences']): void {
    if (key === 'font') {
      const font = this.state.preferences.font === 'normal' ? 'large' : 'normal';
      this.commit({ ...this.state, preferences: { ...this.state.preferences, font } });
      return;
    }
    if (key === 'contrast') {
      const contrast = this.state.preferences.contrast === 'normal' ? 'high' : 'normal';
      this.commit({ ...this.state, preferences: { ...this.state.preferences, contrast } });
      return;
    }
    if (key === 'motion') {
      const motion = this.state.preferences.motion === 'full' ? 'reduced' : 'full';
      this.commit({ ...this.state, preferences: { ...this.state.preferences, motion } });
      return;
    }
    this.commit({
      ...this.state,
      preferences: { ...this.state.preferences, readAloud: !this.state.preferences.readAloud },
    });
  }

  toggleTask(taskId: TaskId): RewardResult {
    const completed = this.state.daily.completed.includes(taskId);
    const nextCompleted = completed
      ? this.state.daily.completed.filter((id) => id !== taskId)
      : [...this.state.daily.completed, taskId];

    let stars = this.state.stars;
    let moonFragments = this.state.moonFragments;
    let starsEarned = 0;
    let fragmentEarned = false;

    if (!completed) {
      starsEarned = 2;
      stars += 2;
    } else {
      starsEarned = -2;
      stars = Math.max(0, stars - 2);
    }

    const reachedDailyGoal = nextCompleted.length >= 2;
    if (
      reachedDailyGoal &&
      !this.state.daily.fragmentAwarded &&
      moonFragments < 7
    ) {
      moonFragments += 1;
      fragmentEarned = true;
    }

    const nextDaily = {
      ...this.state.daily,
      completed: nextCompleted,
      fragmentAwarded: this.state.daily.fragmentAwarded || reachedDailyGoal,
    };
    const streakResult = this.settleStreak(nextDaily, stars);

    this.commit({
      ...this.state,
      stars: streakResult.stars,
      moonFragments,
      daily: nextDaily,
      streak: streakResult.streak,
    });
    return {
      completed: !completed,
      starsEarned,
      fragmentEarned,
      chestEarned: streakResult.chestEarned,
      streakCount: streakResult.streak.count,
    };
  }

  toggleFocus(): RewardResult {
    const completed = this.state.daily.focusDone;
    const starsEarned = completed ? -5 : 5;
    const nextDaily = { ...this.state.daily, focusDone: !completed };
    const streakResult = this.settleStreak(
      nextDaily,
      Math.max(0, this.state.stars + starsEarned),
    );
    this.commit({
      ...this.state,
      stars: streakResult.stars,
      daily: nextDaily,
      streak: streakResult.streak,
    });
    return {
      completed: !completed,
      starsEarned,
      fragmentEarned: false,
      chestEarned: streakResult.chestEarned,
      streakCount: streakResult.streak.count,
    };
  }

  toggleMoodCheckIn(): RewardResult {
    const completed = this.state.daily.moodDone;
    const starsEarned = completed ? -1 : 1;
    const nextDaily = { ...this.state.daily, moodDone: !completed };
    const streakResult = this.settleStreak(
      nextDaily,
      Math.max(0, this.state.stars + starsEarned),
    );
    this.commit({
      ...this.state,
      stars: streakResult.stars,
      daily: nextDaily,
      streak: streakResult.streak,
    });
    return {
      completed: !completed,
      starsEarned,
      fragmentEarned: false,
      chestEarned: streakResult.chestEarned,
      streakCount: streakResult.streak.count,
    };
  }

  private settleStreak(
    daily: SaveStateV1['daily'],
    stars: number,
  ): { stars: number; streak: SaveStateV1['streak']; chestEarned: boolean } {
    const isFullDay =
      daily.focusDone &&
      daily.completed.length === 3 &&
      daily.moodDone;
    if (!isFullDay || this.state.streak.lastFullDate === daily.date) {
      return { stars, streak: this.state.streak, chestEarned: false };
    }

    const count = this.state.streak.lastFullDate === dateKeyOffset(-1)
      ? this.state.streak.count + 1
      : 1;
    const cycle = Math.floor(count / 7);
    const chestEarned = count % 7 === 0 && cycle > this.state.streak.chestsEarned;
    return {
      stars: stars + (chestEarned ? 10 : 0),
      streak: {
        count,
        lastFullDate: daily.date,
        chestsEarned: chestEarned ? cycle : this.state.streak.chestsEarned,
      },
      chestEarned,
    };
  }

  recordPuzzleError(): void {
    this.commit({
      ...this.state,
      puzzle: { ...this.state.puzzle, errors: this.state.puzzle.errors + 1 },
    });
  }

  savePuzzle(placements: Record<number, number>, completed: boolean): void {
    if (!completed) {
      this.commit({ ...this.state, puzzle: { ...this.state.puzzle, placements } });
      return;
    }
    const alreadyCompleted = this.state.puzzle.completed;
    const stamp = new Date().toISOString();
    const weekCards = alreadyCompleted
      ? this.state.weekCards
      : [...this.state.weekCards, stamp];
    this.commit({
      ...this.state,
      stars: this.state.stars + (alreadyCompleted ? 0 : 3),
      moonPrints: this.state.moonPrints + (alreadyCompleted ? 0 : 1),
      puzzle: {
        placements,
        errors: this.state.puzzle.errors,
        completed: true,
        completedAt: this.state.puzzle.completedAt ?? stamp,
      },
      weekCards,
    });
  }

  spendStars(cost: number): boolean {
    if (this.state.stars < cost) return false;
    this.commit({ ...this.state, stars: this.state.stars - cost });
    return true;
  }
}

export const appStore = new AppStore();

