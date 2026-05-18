const app = {
    state: {
        nickname: '',
        difficulty: 'beginner',
        currentQuestion: 1,
        score: 0,
        currentBinary: '',
        decimalAnswer: 0,
        hexAnswer: '',
        inputPhase: 'decimal',
        rankings: {
            beginner: [],
            intermediate: [],
            advanced: []
        },
        maxQuestions: 10,
        tempId: null
    },

    init() {
        this.loadRankings();
        this.cacheDOM();
        this.bindEvents();
        this.showScreen('start-screen');
    },

    cacheDOM() {
        this.screens = document.querySelectorAll('.screen');
        
        // Start Screen
        this.nicknameInput = document.getElementById('nickname');
        this.difficultyRadios = document.querySelectorAll('input[name="difficulty"]');
        this.startBtn = document.getElementById('start-btn');

        // Game Screen
        this.currentDifficultySpan = document.getElementById('current-difficulty');
        this.questionCountSpan = document.getElementById('question-count');
        this.currentScoreSpan = document.getElementById('current-score');
        this.gameRankingList = document.getElementById('game-ranking-list');
        this.binaryDisplay = document.getElementById('binary-display');
        this.decimalInput = document.getElementById('decimal-input');
        this.hexInput = document.getElementById('hex-input');
        this.decimalGroup = document.getElementById('decimal-group');
        this.hexGroup = document.getElementById('hex-group');
        this.submitBtn = document.getElementById('submit-answer-btn');
        this.effectContainer = document.getElementById('effect-container');

        // Result Screen
        this.finalScoreDisplay = document.getElementById('final-score-display');
        this.retryBtn = document.getElementById('retry-btn');
    },

    bindEvents() {
        this.startBtn.addEventListener('click', () => this.startGame());
        this.submitBtn.addEventListener('click', () => this.submitAnswer());
        this.retryBtn.addEventListener('click', () => this.showScreen('start-screen'));
        
        const handleEnter = (e) => {
            if (e.key === 'Enter') this.submitAnswer();
        };
        this.hexInput.addEventListener('keypress', handleEnter);
        this.decimalInput.addEventListener('keypress', handleEnter);
    },

    loadRankings() {
        try {
            const stored = localStorage.getItem('binaryGameRankings');
            if (stored) {
                this.state.rankings = JSON.parse(stored);
                if (!this.state.rankings.beginner) this.state.rankings.beginner = [];
                if (!this.state.rankings.intermediate) this.state.rankings.intermediate = [];
                if (!this.state.rankings.advanced) this.state.rankings.advanced = [];
            }
        } catch (e) {
            console.error('Failed to load rankings', e);
        }
    },

    saveRankings() {
        localStorage.setItem('binaryGameRankings', JSON.stringify(this.state.rankings));
    },

    showScreen(screenId) {
        this.screens.forEach(s => s.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
        if (screenId === 'result-screen') {
            this.showResults();
        }
    },

    startGame() {
        const name = this.nicknameInput.value.trim();
        if (!name) {
            alert('ニックネームを入力してください。');
            this.nicknameInput.focus();
            return;
        }

        const difficultyRadio = Array.from(this.difficultyRadios).find(r => r.checked);
        const difficulty = difficultyRadio ? difficultyRadio.value : 'beginner';

        this.state.nickname = name;
        this.state.difficulty = difficulty;
        this.state.currentQuestion = 1;
        this.state.score = 0;
        this.state.tempId = Date.now().toString() + Math.random().toString();

        this.currentDifficultySpan.textContent = this.getDifficultyName(difficulty);
        this.currentScoreSpan.textContent = '0';
        
        // Register initial score 0
        this.updateRanking(0);
        
        this.generateQuestion();
        this.updateGameRankingView();
        
        this.showScreen('game-screen');
    },

    getDifficultyName(diff) {
        return { 'beginner': '初級', 'intermediate': '中級', 'advanced': '上級' }[diff];
    },

    generateQuestion() {
        let bits = 4;
        if (this.state.difficulty === 'intermediate') bits = 6;
        if (this.state.difficulty === 'advanced') bits = 8;

        const maxVal = Math.pow(2, bits) - 1;
        const num = Math.floor(Math.random() * (maxVal + 1));
        
        // Pad binary string according to bits
        let binStr = num.toString(2);
        binStr = binStr.padStart(bits, '0');

        // Add a space in the middle for 6 and 8 bits for readability
        if (bits === 8) {
            binStr = binStr.slice(0, 4) + ' ' + binStr.slice(4);
        } else if (bits === 6) {
            binStr = binStr.slice(0, 3) + ' ' + binStr.slice(3);
        }
        
        this.state.currentBinary = binStr;
        this.state.decimalAnswer = num;
        this.state.hexAnswer = num.toString(16).toUpperCase();

        this.binaryDisplay.textContent = this.state.currentBinary;
        this.questionCountSpan.textContent = this.state.currentQuestion;
        
        this.state.inputPhase = 'decimal';
        this.decimalGroup.style.display = 'block';
        this.hexGroup.style.display = 'none';
        this.decimalInput.disabled = false;
        
        this.decimalInput.value = '';
        this.hexInput.value = '';
        this.submitBtn.textContent = 'NEXT (Enter)';
        this.decimalInput.focus();
    },

    submitAnswer() {
        if (this.state.inputPhase === 'decimal') {
            const decValStr = this.decimalInput.value.trim();
            if (decValStr === '') {
                alert('10進数を入力してください。');
                return;
            }
            this.state.inputPhase = 'hex';
            this.decimalInput.disabled = true;
            this.hexGroup.style.display = 'block';
            this.submitBtn.textContent = 'SUBMIT';
            this.hexInput.focus();
            return;
        }

        const decValStr = this.decimalInput.value.trim();
        const hexValStr = this.hexInput.value.trim().toUpperCase();

        if (hexValStr === '') {
            alert('16進数を入力してください。');
            return;
        }

        const decVal = parseInt(decValStr, 10);
        
        let correct = 0;
        if (decVal === this.state.decimalAnswer) correct++;
        if (hexValStr === this.state.hexAnswer) correct++;

        if (correct > 0) {
            const oldRank = this.getCurrentRank();
            this.state.score += correct;
            this.currentScoreSpan.textContent = this.state.score;
            
            this.updateRanking(this.state.score);
            const newRank = this.getCurrentRank();
            
            if (newRank < oldRank && newRank <= 3) {
                this.showOvertakeEffect(newRank);
            }
        } else {
            this.updateRanking(this.state.score);
        }

        this.updateGameRankingView();

        if (this.state.currentQuestion < this.state.maxQuestions) {
            this.state.currentQuestion++;
            this.generateQuestion();
        } else {
            this.showScreen('result-screen');
        }
    },

    getCurrentRank() {
        const list = this.state.rankings[this.state.difficulty];
        const index = list.findIndex(item => item.id === this.state.tempId);
        return index !== -1 ? index + 1 : 999;
    },

    updateRanking(score) {
        const diff = this.state.difficulty;
        let list = this.state.rankings[diff];
        
        list = list.filter(item => item.id !== this.state.tempId);
        
        list.push({
            id: this.state.tempId,
            name: this.state.nickname,
            score: score,
            timestamp: Date.now()
        });

        // Sort descending by score, then descending by timestamp
        list.sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }
            return b.timestamp - a.timestamp;
        });

        this.state.rankings[diff] = list.slice(0, 100);
        this.saveRankings();
    },

    updateGameRankingView() {
        const list = this.state.rankings[this.state.difficulty].slice(0, 3);
        
        if (list.length === 0) {
            this.gameRankingList.innerHTML = '<li>データなし</li>';
            return;
        }

        this.gameRankingList.innerHTML = list.map((item, index) => {
            const isMe = item.id === this.state.tempId;
            const style = isMe ? 'color: var(--accent-cyan); font-weight: 800;' : '';
            const indicator = isMe ? ' (You)' : '';
            return `<li style="${style}">
                <span>${index + 1}. ${this.escapeHTML(item.name)}${indicator}</span>
                <span>${item.score} pt</span>
            </li>`;
        }).join('');
    },

    showOvertakeEffect(newRank) {
        const effect = document.createElement('div');
        effect.className = 'overtake-effect';
        effect.textContent = `RANK UP to TOP ${newRank} !`;
        this.effectContainer.appendChild(effect);
        
        setTimeout(() => {
            if (effect.parentNode) {
                effect.parentNode.removeChild(effect);
            }
        }, 1000);
    },

    showResults() {
        this.finalScoreDisplay.textContent = this.state.score;
        
        const renderList = (diffId, elementId) => {
            const list = this.state.rankings[diffId].slice(0, 3);
            const el = document.getElementById(elementId);
            
            if (list.length === 0) {
                el.innerHTML = '<li><span style="color: var(--text-muted)">ランキングデータがありません</span></li>';
                return;
            }
            
            el.innerHTML = list.map((item, index) => {
                const isMe = item.id === this.state.tempId;
                const style = isMe ? 'color: var(--accent-cyan); font-weight: 800;' : '';
                return `<li style="${style}">
                    <span>${index + 1}. ${this.escapeHTML(item.name)}</span>
                    <span>${item.score} pt</span>
                </li>`;
            }).join('');
        };

        renderList('beginner', 'result-ranking-beginner');
        renderList('intermediate', 'result-ranking-intermediate');
        renderList('advanced', 'result-ranking-advanced');
    },

    escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag])
        );
    }
};

document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
