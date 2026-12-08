import { SaveStorage, computeStarRating } from './storage.js';
import { InputHandler } from './input.js';
import { SoundEngine } from './audio.js';
import { HudController } from './hud.js';
import { Game } from './game.js';
import { LEVEL_METADATA, TOTAL_ROUNDS, getRoundMeta } from './levels.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const storage = new SaveStorage();
const input = new InputHandler(canvas);
const audio = new SoundEngine(storage.data.settings);
const hud = new HudController(document);

const screens = {
  menu: document.getElementById('menu-main'),
  levelSelect: document.getElementById('menu-levels'),
  settings: document.getElementById('menu-settings'),
  pause: document.getElementById('menu-pause'),
  levelComplete: document.getElementById('menu-complete'),
  campaignVictory: document.getElementById('menu-victory'),
  gameOver: document.getElementById('menu-gameover'),
};

function syncOverlays(state) {
  Object.entries(screens).forEach(([key, el]) => {
    if (!el) return;
    el.classList.toggle('hidden', key !== state);
  });
  if (state === 'menu') renderMainProgress();
  if (state === 'levelSelect') renderLevelCards();
  if (state === 'levelComplete') renderCompleteScreen();
  if (state === 'campaignVictory') renderVictoryScreen();
  if (state === 'settings' || state === 'paused') syncSettingsControls();
}

const game = new Game({
  storage,
  input,
  audio,
  hud,
  onStateChange: syncOverlays,
});

function formatStarsHtml(stars = 0) {
  let html = '<span class="star-strip" aria-label="' + stars + ' of 3 stars">';
  for (let i = 1; i <= 3; i++) {
    html += i <= stars ? '★' : '<span class="star-off">★</span>';
  }
  return html + '</span>';
}

function renderMainProgress() {
  const el = document.getElementById('menu-progress-summary');
  if (!el) return;
  const stats = storage.getTotalCampaignStats();
  el.textContent = `Campaign: ${stats.completedCount} / ${TOTAL_ROUNDS} Rounds · ★ ${stats.totalStars} / ${stats.maxStars}`;
}

function renderLevelCards() {
  const container = document.getElementById('level-cards-container');
  const summary = document.getElementById('levels-campaign-summary');
  if (summary) {
    const done = storage.getCompletedCount();
    summary.textContent = `Campaign Progress: ${done} / ${TOTAL_ROUNDS} Rounds Completed`;
  }
  if (!container) return;
  container.innerHTML = '';

  for (const meta of LEVEL_METADATA) {
    const unlocked = storage.isLevelUnlocked(meta.id);
    const record = storage.getLevelRecord(meta.id);
    const card = document.createElement('div');
    card.className = `level-card${unlocked ? '' : ' locked'}`;
    if (unlocked && meta.theme?.accent) {
      card.style.borderColor = `${meta.theme.accent}77`;
    }

    const statusLabel = record?.completed ? 'COMPLETED' : unlocked ? 'OPEN' : 'LOCKED';
    const statusClass = record?.completed ? 'done' : unlocked ? 'open' : 'locked';
    const starsHtml = record?.completed ? formatStarsHtml(record.bestStars || 1) : '';
    const metaInfo = record?.completed
      ? `${meta.difficulty} · Best: ${record.bestTime.toFixed(1)}s · Relics: ${record.bestRelics ?? 0}/3`
      : `Difficulty: ${meta.difficulty}`;

    card.innerHTML = `
      <div>
        <div class="level-card-header">
          <span class="level-tag">ROUND ${meta.id}</span>
          <span class="level-status ${statusClass}">${statusLabel}</span>
        </div>
        <h3>${meta.name}</h3>
        <p>${meta.subtitle}</p>
      </div>
      <div>
        ${starsHtml}
        <div class="level-meta">${metaInfo}</div>
      </div>
    `;

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'btn btn-primary';
    playBtn.textContent = record?.completed
      ? `Replay Round ${meta.id}`
      : unlocked
        ? `Play Round ${meta.id}`
        : `Complete Round ${meta.id - 1} to Unlock`;
    playBtn.disabled = !unlocked;
    playBtn.addEventListener('click', () => {
      audio.unlock();
      game.startLevel(meta.id);
    });
    card.appendChild(playBtn);
    container.appendChild(card);
  }
}

function renderCompleteScreen() {
  const panel = document.getElementById('complete-panel');
  const eyebrow = document.getElementById('complete-eyebrow');
  const diffBadge = document.getElementById('complete-difficulty');
  const title = document.getElementById('complete-title');
  const msg = document.getElementById('complete-message');
  const prog = document.getElementById('complete-campaign-progress');
  const stats = document.getElementById('complete-stats');
  const nextBtn = document.getElementById('btn-next-level');

  const meta = getRoundMeta(game.currentLevelId);
  const isFinal = game.currentLevelId >= TOTAL_ROUNDS;

  if (panel && meta.theme?.accent) {
    panel.style.borderColor = meta.theme.accent;
  }
  eyebrow.textContent = `ROUND ${meta.id} / ${TOTAL_ROUNDS} STABILIZED`;
  if (diffBadge) diffBadge.textContent = meta.difficulty;
  title.textContent = meta.name.toUpperCase();
  msg.textContent = meta.completionMessage;
  const roundStars = computeStarRating(game.deaths, game.levelTime);
  const relicsFound = (game.level?.relics || []).filter((r) => r.collected).length;
  const relicsTotal = (game.level?.relics || []).length;
  if (prog) {
    prog.innerHTML = `${formatStarsHtml(roundStars)} · Relics: ${relicsFound}/${relicsTotal} · Campaign: ${storage.getCompletedCount()} / ${TOTAL_ROUNDS}`;
  }

  stats.innerHTML = `
    <div class="stat-box"><span>Time</span><strong>${game.levelTime.toFixed(1)}s</strong></div>
    <div class="stat-box"><span>Deaths</span><strong>${game.deaths}</strong></div>
    <div class="stat-box"><span>Activations</span><strong>${game.activationCount}</strong></div>
  `;

  nextBtn.classList.toggle('hidden', isFinal);
}

function renderVictoryScreen() {
  const msg = document.getElementById('victory-message');
  const stats = document.getElementById('victory-stats');
  const campaign = storage.getTotalCampaignStats();

  if (msg) {
    msg.textContent = getRoundMeta(TOTAL_ROUNDS).completionMessage;
  }
  if (stats) {
    stats.innerHTML = `
      <div class="stat-box"><span>Rounds</span><strong>${campaign.completedCount} / ${campaign.totalRounds}</strong></div>
      <div class="stat-box"><span>Stars Earned</span><strong>★ ${campaign.totalStars} / ${campaign.maxStars}</strong></div>
      <div class="stat-box"><span>Total Best Time</span><strong>${campaign.totalTime.toFixed(1)}s</strong></div>
    `;
  }
}

function syncSettingsControls() {
  const s = storage.data.settings;
  const volVal = Math.round(s.volume * 100);
  const settingVol = document.getElementById('setting-volume');
  const settingMute = document.getElementById('setting-mute');
  const settingShake = document.getElementById('setting-shake');
  const settingReduced = document.getElementById('setting-reduced-motion');
  const pauseVol = document.getElementById('pause-volume');
  const pauseMute = document.getElementById('pause-mute');

  if (settingVol) settingVol.value = String(volVal);
  if (pauseVol) pauseVol.value = String(volVal);
  if (settingMute) settingMute.checked = s.muted;
  if (pauseMute) pauseMute.checked = s.muted;
  if (settingShake) settingShake.checked = s.screenShake;
  if (settingReduced) settingReduced.checked = Boolean(s.reducedMotion);
}

// Responsive High-DPI Canvas Sizing
let cssWidth = window.innerWidth;
let cssHeight = window.innerHeight;

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  cssWidth = Math.max(320, window.innerWidth);
  cssHeight = Math.max(240, window.innerHeight);

  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Bind Menu & HUD Events
function unlockAudioOnGesture() {
  audio.unlock();
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && (game.state === 'levelSelect' || game.state === 'settings')) {
    e.preventDefault();
    game.setState('menu');
  }
});

document.addEventListener('click', (e) => {
  const btn = e.target?.closest?.('button');
  if (btn && !btn.disabled) {
    unlockAudioOnGesture();
    audio.playUiClick();
  }
});

document.getElementById('btn-play')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  const nextHall = Math.min(LEVEL_METADATA.length, storage.data.unlockedLevel);
  game.startLevel(nextHall);
});

document.getElementById('btn-level-select')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  game.setState('levelSelect');
});

document.getElementById('btn-settings')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  game.setState('settings');
});

document.getElementById('btn-levels-back')?.addEventListener('click', () => {
  game.setState('menu');
});

document.getElementById('btn-settings-back')?.addEventListener('click', () => {
  game.setState('menu');
});

let resetArmed = false;
let resetArmedTimer = null;
const resetBtn = document.getElementById('btn-reset-progress');
resetBtn?.addEventListener('click', () => {
  if (!resetArmed) {
    resetArmed = true;
    resetBtn.textContent = 'Click Again to Confirm Reset';
    clearTimeout(resetArmedTimer);
    resetArmedTimer = setTimeout(() => {
      resetArmed = false;
      resetBtn.textContent = 'Reset Saved Progress';
    }, 3500);
    return;
  }
  clearTimeout(resetArmedTimer);
  resetArmed = false;
  resetBtn.textContent = 'Progress Reset!';
  storage.resetProgress();
  renderMainProgress();
  setTimeout(() => {
    resetBtn.textContent = 'Reset Saved Progress';
  }, 1500);
});

document.getElementById('btn-resume')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  game.setState('playing');
});

document.getElementById('btn-pause-restart')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  game.restartLevel();
});

document.getElementById('btn-pause-levels')?.addEventListener('click', () => {
  game.setState('levelSelect');
});

document.getElementById('btn-pause-main')?.addEventListener('click', () => {
  game.setState('menu');
});

document.getElementById('btn-next-level')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  game.startLevel(Math.min(LEVEL_METADATA.length, game.currentLevelId + 1));
});

document.getElementById('btn-complete-replay')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  game.restartLevel();
});

document.getElementById('btn-complete-levels')?.addEventListener('click', () => {
  game.setState('levelSelect');
});

document.getElementById('btn-complete-menu')?.addEventListener('click', () => {
  game.setState('menu');
});

document.getElementById('btn-victory-levels')?.addEventListener('click', () => {
  game.setState('levelSelect');
});

document.getElementById('btn-victory-replay')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  game.startLevel(TOTAL_ROUNDS);
});

document.getElementById('btn-victory-menu')?.addEventListener('click', () => {
  game.setState('menu');
});

document.getElementById('btn-gameover-restart')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  game.restartLevel();
});

document.getElementById('btn-gameover-levels')?.addEventListener('click', () => {
  game.setState('levelSelect');
});

document.getElementById('btn-gameover-menu')?.addEventListener('click', () => {
  game.setState('menu');
});

// HUD Quick Buttons
document.getElementById('btn-hud-mute')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  const nextMuted = !storage.data.settings.muted;
  storage.updateSettings({ muted: nextMuted });
  audio.setMuted(nextMuted);
  game.syncHud(0);
});

document.getElementById('btn-hud-restart')?.addEventListener('click', () => {
  unlockAudioOnGesture();
  game.restartLevel();
});

document.getElementById('btn-hud-pause')?.addEventListener('click', () => {
  game.togglePause();
});

// Volume / Mute / Shake settings listeners
function handleVolumeChange(val) {
  unlockAudioOnGesture();
  const vol = Math.min(1, Math.max(0, Number(val) / 100));
  storage.updateSettings({ volume: vol });
  audio.setVolume(vol);
  syncSettingsControls();
}

function handleMuteChange(checked) {
  unlockAudioOnGesture();
  storage.updateSettings({ muted: checked });
  audio.setMuted(checked);
  syncSettingsControls();
  game.syncHud(0);
}

document.getElementById('setting-volume')?.addEventListener('input', (e) => handleVolumeChange(e.target.value));
document.getElementById('pause-volume')?.addEventListener('input', (e) => handleVolumeChange(e.target.value));
document.getElementById('setting-mute')?.addEventListener('change', (e) => handleMuteChange(e.target.checked));
document.getElementById('pause-mute')?.addEventListener('change', (e) => handleMuteChange(e.target.checked));
document.getElementById('setting-shake')?.addEventListener('change', (e) => {
  storage.updateSettings({ screenShake: e.target.checked });
});
document.getElementById('setting-reduced-motion')?.addEventListener('change', (e) => {
  storage.updateSettings({ reducedMotion: e.target.checked });
});

// Initialize menu state & start animation loop
syncOverlays('menu');

let lastTime = performance.now();
function loop(now) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  game.update(dt);
  game.render(ctx, cssWidth, cssHeight);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
