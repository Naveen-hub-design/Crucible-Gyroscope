export class HudController {
  constructor(doc = typeof document !== 'undefined' ? document : null) {
    this.doc = doc;
    this.toastTimer = 0;

    if (!this.doc) {
      this.els = null;
      return;
    }

    this.els = {
      overlay: this.doc.getElementById('hud-overlay'),
      levelName: this.doc.getElementById('hud-level-name'),
      campaignProgress: this.doc.getElementById('hud-campaign-progress'),
      checkpointStatus: this.doc.getElementById('hud-checkpoint-status'),
      timerValue: this.doc.getElementById('hud-timer-value'),
      hearts: this.doc.getElementById('hud-hearts'),
      stabilityText: this.doc.getElementById('hud-stability-text'),
      stabilityFill: this.doc.getElementById('hud-stability-fill'),
      activationCount: this.doc.getElementById('hud-activation-count'),
      nodesCount: this.doc.getElementById('hud-nodes-count'),
      relicsCount: this.doc.getElementById('hud-relics-count'),
      reversalBadge: this.doc.getElementById('hud-reversal-badge'),
      conveyorPill: this.doc.getElementById('hud-conveyor-pill'),
      conveyorDir: this.doc.getElementById('hud-conveyor-dir'),
      warningPill: this.doc.getElementById('hud-warning-pill'),
      warningText: this.doc.getElementById('hud-warning-text'),
      roundIntro: this.doc.getElementById('hud-round-intro'),
      introNum: this.doc.getElementById('intro-round-num'),
      introDiff: this.doc.getElementById('intro-round-diff'),
      introTitle: this.doc.getElementById('intro-round-title'),
      introQuote: this.doc.getElementById('intro-round-quote'),
      tutorialBanner: this.doc.getElementById('hud-tutorial-banner'),
      tutorialText: this.doc.getElementById('hud-tutorial-text'),
      keyHints: this.doc.getElementById('hud-key-hints'),
      toast: this.doc.getElementById('hud-toast'),
      muteBtn: this.doc.getElementById('btn-hud-mute'),
    };
  }

  setVisible(visible) {
    if (!this.els?.overlay) return;
    this.els.overlay.classList.toggle('hidden', !visible);
  }

  showToast(message, duration = 2.0) {
    this.toastTimer = duration;
    if (!this.els?.toast) return;
    this.els.toast.textContent = message;
    this.els.toast.classList.remove('hidden');
  }

  update(dt, state) {
    if (!this.els) return;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0 && this.els.toast) {
        this.els.toast.classList.add('hidden');
      }
    }

    if (this.els.levelName) {
      this.els.levelName.textContent = `${state.levelId}/${state.totalRounds || 10} · ${state.levelName}`;
    }

    if (this.els.campaignProgress) {
      this.els.campaignProgress.textContent = `${state.campaignCompleted ?? 0}/${state.totalRounds || 10}`;
    }

    if (this.els.checkpointStatus) {
      if (state.checkpointsTotal > 0) {
        this.els.checkpointStatus.textContent = state.checkpointsActivated > 0
          ? `${state.checkpointsActivated}/${state.checkpointsTotal} SAVED`
          : `0/${state.checkpointsTotal}`;
      } else {
        this.els.checkpointStatus.textContent = 'START';
      }
    }

    if (this.els.timerValue) {
      const t = Math.max(0, Number(state.levelTime) || 0);
      const mins = Math.floor(t / 60);
      const secs = (t % 60).toFixed(1).padStart(4, '0');
      this.els.timerValue.textContent = `${String(mins).padStart(2, '0')}:${secs}`;
    }

    // Integrity / lives pips
    if (this.els.hearts) {
      const total = state.maxLives;
      const current = state.lives;
      if (this.els.hearts.childElementCount !== total) {
        this.els.hearts.innerHTML = '';
        for (let i = 0; i < total; i++) {
          const pip = this.doc.createElement('span');
          pip.className = 'heart-pip';
          this.els.hearts.appendChild(pip);
        }
      }
      Array.from(this.els.hearts.children).forEach((pip, idx) => {
        pip.classList.toggle('lost', idx >= current);
      });
    }

    // Stability meter
    const pct = Math.round(state.stability);
    if (this.els.stabilityText) {
      this.els.stabilityText.textContent = state.harmonicLocked ? `${pct}% · HARMONIC` : `${pct}%`;
    }
    if (this.els.stabilityFill) {
      this.els.stabilityFill.style.width = `${pct}%`;
      if (pct >= 70) {
        this.els.stabilityFill.style.background = 'linear-gradient(90deg, #2fb6b8, #5ce1e6)';
      } else if (pct >= 40) {
        this.els.stabilityFill.style.background = 'linear-gradient(90deg, #ff6a00, #ffaa2b)';
      } else {
        this.els.stabilityFill.style.background = 'linear-gradient(90deg, #a81c14, #ff3b30)';
      }
    }

    // Activation counter & stabilized node summary
    if (this.els.activationCount) {
      this.els.activationCount.textContent = String(state.activationCount);
    }
    if (this.els.nodesCount) {
      this.els.nodesCount.textContent = `${state.activeGyros ?? 0}/${state.totalGyros ?? 0}`;
    }
    if (this.els.relicsCount) {
      this.els.relicsCount.textContent = `${state.relicsCollected ?? 0}/${state.relicsTotal ?? 0}`;
    }
    if (this.els.reversalBadge) {
      if (state.hasConveyors) {
        const mod = state.activationCount % 3;
        const remaining = mod === 0 ? 3 : 3 - mod;
        this.els.reversalBadge.classList.remove('hidden');
        if (state.activationCount > 0 && mod === 0) {
          this.els.reversalBadge.textContent = '3/3 REVERSED!';
          this.els.reversalBadge.classList.add('imminent');
        } else if (remaining === 1) {
          this.els.reversalBadge.textContent = '2/3 NEXT: REV!';
          this.els.reversalBadge.classList.add('imminent');
        } else {
          this.els.reversalBadge.textContent = `Rev in ${remaining}`;
          this.els.reversalBadge.classList.remove('imminent');
        }
      } else {
        this.els.reversalBadge.classList.add('hidden');
      }
    }

    // Conveyor direction indicator
    if (this.els.conveyorPill && this.els.conveyorDir) {
      this.els.conveyorPill.classList.toggle('hidden', !state.hasConveyors);
      if (state.hasConveyors) {
        this.els.conveyorDir.textContent = state.conveyorSummary;
      }
    }

    // Hazard Warning Indicator
    if (this.els.warningPill && this.els.warningText) {
      if (state.hazardWarning) {
        this.els.warningText.textContent = state.hazardWarning;
        this.els.warningPill.classList.remove('hidden');
      } else {
        this.els.warningPill.classList.add('hidden');
      }
    }

    // Round Introduction Card
    if (this.els.roundIntro) {
      this.els.roundIntro.classList.toggle('hidden', !state.showIntro);
      if (state.showIntro) {
        this.els.roundIntro.style.borderColor = state.accentColor || '#cd7f32';
        if (this.els.introNum) this.els.introNum.textContent = `ROUND ${state.levelId} / ${state.totalRounds || 10}`;
        if (this.els.introDiff) this.els.introDiff.textContent = state.difficulty || 'Easy';
        if (this.els.introTitle) this.els.introTitle.textContent = (state.levelName || '').toUpperCase();
        if (this.els.introQuote) this.els.introQuote.textContent = state.introQuote || state.subtitle || '';
      }
    }

    // Tutorial banner
    if (this.els.tutorialBanner && this.els.tutorialText) {
      if (state.tutorialText) {
        this.els.tutorialText.textContent = state.tutorialText;
        this.els.tutorialBanner.classList.remove('hidden');
      } else {
        this.els.tutorialBanner.classList.add('hidden');
      }
    }

    if (this.els.keyHints) {
      const showHints = state.levelId === 1 || state.levelId === 4;
      this.els.keyHints.classList.toggle('hidden', !showHints);
    }

    if (this.els.muteBtn) {
      this.els.muteBtn.textContent = state.muted ? '🔇' : '🔊';
    }
  }
}
