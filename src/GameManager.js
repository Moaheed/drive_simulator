export class GameManager {
    constructor() {
        this.score = 0;
        this.distanceDriven = 0;
        this.highestScore = parseInt(localStorage.getItem('highestScore') || '0');
        this.beatHighScore = false;

        this.scoreElement = document.getElementById('score-value');
        this.speedElement = document.getElementById('speed-value');
        this.highScoreMenuEl = document.getElementById('hs-menu-value');

        this.mainMenu = document.getElementById('main-menu');
        this.highScoreCeremony = document.getElementById('hs-ceremony');
        this.offRoadWarning = document.getElementById('offroad-warning');
        this.minionPopup = document.getElementById('minion-crash-overlay');
        this.minionPenaltyText = document.getElementById('minion-penalty-text');

        this.isCrashed = false;
        this.offRoadCooldown = 0;   // frames until next offroad penalty
        this.minionPopupTimer = 0;  // frames until popup hides
    }

    /** Called once per frame */
    tick() {
        if (this.offRoadCooldown > 0) this.offRoadCooldown--;
        if (this.minionPopupTimer > 0) {
            this.minionPopupTimer--;
            if (this.minionPopupTimer === 0) {
                this.minionPopup.style.display = 'none';
            }
        }
    }

    updateScore(speed) {
        if (this.isCrashed) return;
        this.distanceDriven += Math.abs(speed);
        this.score = Math.floor(this.distanceDriven / 10);
        this.scoreElement.innerText = this.score;

        // Check for new high score during run
        if (this.score > this.highestScore && !this.beatHighScore) {
            this.beatHighScore = true;
            this._triggerHighScoreCeremony();
        }
    }

    /** Penalty for hitting a minion — doubles every 1000 pts */
    triggerMinionCrash() {
        const bracket = Math.floor(this.score / 1000); // 0,1,2,3,...
        const penalty = (bracket + 1) * 200;           // 200,400,600,...

        this._applyPenalty(penalty);

        if (this.minionPenaltyText) {
            this.minionPenaltyText.innerText = `-${penalty} points!`;
        }
        this.minionPopup.style.display = 'block';
        this.minionPopupTimer = 120; // ~2 s at 60fps
    }

    /** Penalty for driving off-road (once per second) */
    triggerOffRoadPenalty() {
        if (this.offRoadCooldown > 0 || this.isCrashed) return;

        const bracket = Math.floor(this.score / 1000);
        const penalty = (bracket + 1) * 20; // 20, 40, 60, ...

        this._applyPenalty(penalty);

        // Flash warning
        if (this.offRoadWarning) {
            this.offRoadWarning.innerText = `OFF ROAD! -${penalty}`;
            this.offRoadWarning.style.opacity = '1';
            setTimeout(() => { this.offRoadWarning.style.opacity = '0'; }, 800);
        }

        this.offRoadCooldown = 60; // ~1 second at 60fps
    }

    /** Car crashed into NPC — show main menu after a short flash */
    triggerCrash() {
        if (this.isCrashed) return;
        this.isCrashed = true;

        // Save high score
        if (this.score > this.highestScore) {
            this.highestScore = this.score;
            localStorage.setItem('highestScore', this.highestScore);
        }

        // Flash screen red for 1 s then show menu
        document.body.classList.add('crash-flash');
        setTimeout(() => {
            document.body.classList.remove('crash-flash');
            this._showMainMenu(true);
        }, 1000);
    }

    /** Reset state for a new game */
    resetGame() {
        this.score = 0;
        this.distanceDriven = 0;
        this.beatHighScore = false;
        this.isCrashed = false;
        this.offRoadCooldown = 0;
        this.minionPopupTimer = 0;
        this.scoreElement.innerText = '0';
        this.speedElement.style.color = '#4cd137';
        this.minionPopup.style.display = 'none';
        this.highScoreCeremony.style.display = 'none';
    }

    updateSpeedElement(car) {
        if (this.isCrashed) {
            this.speedElement.style.color = 'red';
            this.speedElement.innerText = 'CRASH';
        } else {
            this.speedElement.style.color = '#4cd137';
            const displaySpeed = Math.round(Math.abs(car.speed) * 10);
            this.speedElement.innerText = displaySpeed;
        }
    }

    showStartMenu() {
        this._showMainMenu(false);
    }

    // ── Private ──────────────────────────────────────────────────────────────

    _applyPenalty(amount) {
        this.distanceDriven = Math.max(0, this.distanceDriven - amount * 10);
        this.score = Math.floor(this.distanceDriven / 10);
        this.scoreElement.innerText = this.score;
        // brief orange flash on score
        this.scoreElement.style.color = 'orange';
        setTimeout(() => { this.scoreElement.style.color = 'white'; }, 600);
    }

    _showMainMenu(isCrash) {
        const titleEl      = document.getElementById('menu-title');
        const btnEl        = document.getElementById('menu-btn');
        const hsEl         = document.getElementById('hs-menu-value');
        const scoreBlock   = document.getElementById('menu-score-block');
        const scoreValueEl = document.getElementById('menu-score-value');

        titleEl.innerText = isCrash ? '💥 CRASHED!' : '🚗 Drive Simulator';
        btnEl.innerText   = isCrash ? 'Try Again'   : 'Start Game';
        if (hsEl) hsEl.innerText = this.highestScore;

        if (isCrash) {
            // Show current score big, high score small
            if (scoreBlock)   scoreBlock.style.display = 'block';
            if (scoreValueEl) scoreValueEl.innerText   = this.score;
        } else {
            // First load — hide score block (no score yet)
            if (scoreBlock) scoreBlock.style.display = 'none';
        }

        this.mainMenu.style.display = 'flex';
    }

    _triggerHighScoreCeremony() {
        // Save the new high score immediately
        localStorage.setItem('highestScore', this.score);
        this.highestScore = this.score;

        this.highScoreCeremony.style.display = 'flex';
        setTimeout(() => {
            this.highScoreCeremony.style.display = 'none';
        }, 4000);
    }
}
