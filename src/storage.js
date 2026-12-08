const STORAGE_KEY = 'crucible_gyroscope_save_v1';
export const TOTAL_ROUNDS = 10;

export function createDefaultState() {
  return {
    unlockedLevel: 1,
    completedLevels: {},
    settings: {
      volume: 0.7,
      muted: false,
      screenShake: true,
      reducedMotion: false,
    },
  };
}

function getStorageBackend(customStorage) {
  if (customStorage) return customStorage;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

export function computeStarRating(deaths, time) {
  const d = Number(deaths) || 0;
  const t = Number(time) || 0;
  if (d === 0 && t <= 65) return 3;
  if (d <= 2 && t <= 95) return 2;
  return 1;
}

export class SaveStorage {
  constructor(customStorage = null) {
    this.backend = getStorageBackend(customStorage);
    this.data = this.load();
  }

  load() {
    const fallback = createDefaultState();
    if (!this.backend) return fallback;
    try {
      const raw = this.backend.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.min(TOTAL_ROUNDS, Math.max(1, Number(parsed.unlockedLevel) || 1)),
        completedLevels: parsed.completedLevels && typeof parsed.completedLevels === 'object'
          ? parsed.completedLevels
          : {},
        settings: {
          volume: typeof parsed.settings?.volume === 'number'
            ? Math.min(1, Math.max(0, parsed.settings.volume))
            : fallback.settings.volume,
          muted: Boolean(parsed.settings?.muted),
          screenShake: parsed.settings?.screenShake !== undefined
            ? Boolean(parsed.settings.screenShake)
            : fallback.settings.screenShake,
          reducedMotion: Boolean(parsed.settings?.reducedMotion),
        },
      };
    } catch {
      return fallback;
    }
  }

  save() {
    if (!this.backend) return false;
    try {
      this.backend.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  recordLevelCompletion(levelId, stats) {
    const prev = this.data.completedLevels[levelId];
    const time = Math.round((Number(stats.time) || 0) * 100) / 100;
    const deaths = Number(stats.deaths) || 0;
    const activations = Number(stats.activations) || 0;
    const relics = Number(stats.relics) || 0;
    const stars = computeStarRating(deaths, time);

    if (!prev) {
      this.data.completedLevels[levelId] = {
        completed: true,
        bestTime: time,
        bestDeaths: deaths,
        bestStars: stars,
        bestRelics: relics,
        lastActivations: activations,
      };
    } else {
      this.data.completedLevels[levelId] = {
        completed: true,
        bestTime: prev.bestTime > 0 ? Math.min(prev.bestTime, time) : time,
        bestDeaths: Math.min(prev.bestDeaths, deaths),
        bestStars: Math.max(prev.bestStars || 1, stars),
        bestRelics: Math.max(prev.bestRelics || 0, relics),
        lastActivations: activations,
      };
    }

    if (levelId >= this.data.unlockedLevel) {
      this.data.unlockedLevel = Math.min(TOTAL_ROUNDS, levelId + 1);
    }
    this.save();
  }

  getTotalCampaignStats() {
    const entries = Object.entries(this.data.completedLevels).filter(
      ([id, e]) => Number(id) >= 1 && Number(id) <= TOTAL_ROUNDS && e?.completed
    );
    const totalTime = entries.reduce((sum, [, e]) => sum + (Number(e.bestTime) || 0), 0);
    const totalDeaths = entries.reduce((sum, [, e]) => sum + (Number(e.bestDeaths) || 0), 0);
    const totalStars = entries.reduce((sum, [, e]) => sum + (Number(e.bestStars) || 1), 0);
    return {
      completedCount: entries.length,
      totalRounds: TOTAL_ROUNDS,
      totalTime: Math.round(totalTime * 100) / 100,
      totalDeaths,
      totalStars,
      maxStars: TOTAL_ROUNDS * 3,
    };
  }

  updateSettings(partial) {
    this.data.settings = {
      ...this.data.settings,
      ...partial,
    };
    this.save();
  }

  resetProgress() {
    const settings = { ...this.data.settings };
    this.data = createDefaultState();
    this.data.settings = settings;
    this.save();
  }

  isLevelUnlocked(levelId) {
    return levelId <= this.data.unlockedLevel;
  }

  getLevelRecord(levelId) {
    return this.data.completedLevels[levelId] || null;
  }

  getCompletedCount() {
    return Object.values(this.data.completedLevels).filter((entry) => entry?.completed).length;
  }
}
