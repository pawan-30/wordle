class WordleGame {
    constructor() {
        this.maxGuesses = 6;
        this.wordLength = 5;
        this.currentRow = 0;
        this.currentTile = 0;
        this.gameOver = false;
        this.targetWord = '';
        this.keyboardState = {};
        
        this.loadStats();
        this.initGame();
        this.createBoard();
        this.createKeyboard();
        this.attachEventListeners();
    }
    
    loadStats() {
        const stats = localStorage.getItem('wordleStats');
        if (stats) {
            this.stats = JSON.parse(stats);
        } else {
            this.stats = { played: 0, won: 0, streak: 0 };
        }
        this.updateStatsDisplay();
    }
    
    saveStats() {
        localStorage.setItem('wordleStats', JSON.stringify(this.stats));
        this.updateStatsDisplay();
    }
    
    updateStatsDisplay() {
        document.getElementById('played').textContent = this.stats.played;
        document.getElementById('won').textContent = this.stats.won;
        document.getElementById('streak').textContent = this.stats.streak;
    }
    
    initGame() {
        this.targetWord = this.getNewWord();
        this.currentRow = 0;
        this.currentTile = 0;
        this.gameOver = false;
        this.keyboardState = {};
        console.log('Target word:', this.targetWord); // For testing
    }
    
    getNewWord() {
        // Get recently used words from localStorage
        let recentWords = JSON.parse(localStorage.getItem('recentWords') || '[]');
        
        // Filter out recently used words (last 100 games)
        const availableWords = WORDS.filter(word => !recentWords.includes(word));
        
        // If we've used most words, clear the history except last 50
        if (availableWords.length < 50) {
            recentWords = recentWords.slice(-50);
            localStorage.setItem('recentWords', JSON.stringify(recentWords));
        }
        
        // Pick a random word from available words
        const wordPool = availableWords.length > 0 ? availableWords : WORDS;
        const newWord = wordPool[Math.floor(Math.random() * wordPool.length)].toUpperCase();
        
        // Add to recent words
        recentWords.push(newWord.toLowerCase());
        if (recentWords.length > 100) {
            recentWords.shift();
        }
        localStorage.setItem('recentWords', JSON.stringify(recentWords));
        
        return newWord;
    }
    
    createBoard() {
        const board = document.getElementById('game-board');
        board.innerHTML = '';
        
        for (let i = 0; i < this.maxGuesses; i++) {
            const row = document.createElement('div');
            row.className = 'row';
            row.dataset.row = i;
            
            for (let j = 0; j < this.wordLength; j++) {
                const tile = document.createElement('div');
                tile.className = 'tile';
                tile.dataset.row = i;
                tile.dataset.col = j;
                row.appendChild(tile);
            }
            
            board.appendChild(row);
        }
    }
    
    createKeyboard() {
        const keyboard = document.getElementById('keyboard');
        keyboard.innerHTML = '';
        
        const rows = [
            ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
            ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
            ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK']
        ];
        
        rows.forEach(row => {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'keyboard-row';
            
            row.forEach(key => {
                const button = document.createElement('button');
                button.className = 'key';
                button.textContent = key;
                button.dataset.key = key;
                
                if (key === 'ENTER' || key === 'BACK') {
                    button.classList.add('wide');
                }
                
                button.addEventListener('click', () => this.handleKeyPress(key));
                rowDiv.appendChild(button);
            });
            
            keyboard.appendChild(rowDiv);
        });
    }
    
    attachEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (this.gameOver) return;
            
            const key = e.key.toUpperCase();
            
            if (key === 'ENTER') {
                this.handleKeyPress('ENTER');
            } else if (key === 'BACKSPACE') {
                this.handleKeyPress('BACK');
            } else if (/^[A-Z]$/.test(key)) {
                this.handleKeyPress(key);
            }
        });
        
        document.getElementById('new-game').addEventListener('click', () => {
            this.resetGame();
        });
    }
    
    handleKeyPress(key) {
        if (this.gameOver) return;
        
        if (key === 'ENTER') {
            this.submitGuess();
        } else if (key === 'BACK') {
            this.deleteLetter();
        } else if (this.currentTile < this.wordLength) {
            this.addLetter(key);
        }
    }
    
    addLetter(letter) {
        if (this.currentTile < this.wordLength) {
            const tile = document.querySelector(
                `.tile[data-row="${this.currentRow}"][data-col="${this.currentTile}"]`
            );
            tile.textContent = letter;
            tile.classList.add('filled');
            this.currentTile++;
        }
    }
    
    deleteLetter() {
        if (this.currentTile > 0) {
            this.currentTile--;
            const tile = document.querySelector(
                `.tile[data-row="${this.currentRow}"][data-col="${this.currentTile}"]`
            );
            tile.textContent = '';
            tile.classList.remove('filled');
        }
    }
    
    submitGuess() {
        if (this.currentTile !== this.wordLength) {
            this.showMessage('Not enough letters');
            return;
        }
        
        const guess = this.getCurrentGuess();
        
        if (!VALID_GUESSES.includes(guess.toLowerCase())) {
            this.showMessage('Not in word list');
            this.shakeRow();
            return;
        }
        
        this.checkGuess(guess);
    }
    
    getCurrentGuess() {
        let guess = '';
        for (let i = 0; i < this.wordLength; i++) {
            const tile = document.querySelector(
                `.tile[data-row="${this.currentRow}"][data-col="${i}"]`
            );
            guess += tile.textContent;
        }
        return guess;
    }
    
    checkGuess(guess) {
        const result = this.evaluateGuess(guess);
        
        result.forEach((status, i) => {
            setTimeout(() => {
                const tile = document.querySelector(
                    `.tile[data-row="${this.currentRow}"][data-col="${i}"]`
                );
                tile.classList.add('flip');
                
                setTimeout(() => {
                    tile.classList.add(status);
                    this.updateKeyboard(guess[i], status);
                }, 250);
            }, i * 300);
        });
        
        setTimeout(() => {
            if (guess === this.targetWord) {
                this.endGame(true);
            } else if (this.currentRow === this.maxGuesses - 1) {
                this.endGame(false);
            } else {
                this.currentRow++;
                this.currentTile = 0;
            }
        }, result.length * 300 + 500);
    }
    
    evaluateGuess(guess) {
        const result = Array(this.wordLength).fill('absent');
        const targetLetters = this.targetWord.split('');
        const guessLetters = guess.split('');
        
        // First pass: mark correct letters
        guessLetters.forEach((letter, i) => {
            if (letter === targetLetters[i]) {
                result[i] = 'correct';
                targetLetters[i] = null;
            }
        });
        
        // Second pass: mark present letters
        guessLetters.forEach((letter, i) => {
            if (result[i] === 'absent' && targetLetters.includes(letter)) {
                result[i] = 'present';
                targetLetters[targetLetters.indexOf(letter)] = null;
            }
        });
        
        return result;
    }
    
    updateKeyboard(letter, status) {
        const key = document.querySelector(`.key[data-key="${letter}"]`);
        if (!key) return;
        
        const currentStatus = this.keyboardState[letter];
        
        if (status === 'correct' || 
            (status === 'present' && currentStatus !== 'correct') ||
            (status === 'absent' && !currentStatus)) {
            this.keyboardState[letter] = status;
            key.classList.remove('correct', 'present', 'absent');
            key.classList.add(status);
        }
    }
    
    shakeRow() {
        const row = document.querySelector(`.row[data-row="${this.currentRow}"]`);
        row.style.animation = 'shake 0.5s';
        setTimeout(() => {
            row.style.animation = '';
        }, 500);
    }
    
    showMessage(text, type = '') {
        const message = document.getElementById('message');
        message.textContent = text;
        message.className = `message show ${type}`;
        
        setTimeout(() => {
            message.className = 'message';
        }, 2000);
    }
    
    endGame(won) {
        this.gameOver = true;
        this.stats.played++;
        
        if (won) {
            this.stats.won++;
            this.stats.streak++;
            this.showMessage(`Excellent! The word was ${this.targetWord}`, 'win');
        } else {
            this.stats.streak = 0;
            this.showMessage(`The word was ${this.targetWord}`, 'lose');
        }
        
        this.saveStats();
    }
    
    resetGame() {
        this.initGame();
        this.createBoard();
        this.createKeyboard();
        document.getElementById('message').className = 'message';
    }
}

// Add shake animation
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
`;
document.head.appendChild(style);

// Initialize game when page loads
window.addEventListener('DOMContentLoaded', () => {
    new WordleGame();
});
