document.addEventListener('DOMContentLoaded', () => {
    // Game state variables
    let cards = [];
    let hasFlippedCard = false;
    let lockBoard = false;
    let firstCard, secondCard;
    let moves = 0;
    let matches = 0;
    let totalPairs = 8;
    let currentLevel = 'medium';
    let pairById = new Map();

    // DOM Elements
    const gameBoard = document.getElementById('game-board');
    const movesDisplay = document.getElementById('moves');
    const matchesDisplay = document.getElementById('matches');
    const restartBtn = document.getElementById('restart-btn');
    const victoryScreen = document.getElementById('victory-screen');
    const playAgainBtn = document.getElementById('play-again-btn');
    const finalMovesDisplay = document.getElementById('final-moves');
    const difficultySelect = document.getElementById('difficulty');
    const matchedList = document.getElementById('matched-list');

    // Vocabulary data (English Term and Chinese Meaning pairs)
    const allVocabularyPairs = [
        { id: 1, term: "Parallel Lines", meaning: "平行线" },
        { id: 2, term: "Transversal", meaning: "截线" },
        { id: 3, term: "Alternate Interior Angles", meaning: "内错角" },
        { id: 4, term: "Corresponding Angles", meaning: "同位角" },
        { id: 5, term: "Vertical Angles", meaning: "对顶角" },
        { id: 6, term: "Equilateral Triangle", meaning: "等边三角形" },
        { id: 7, term: "Isosceles Triangle", meaning: "等腰三角形" },
        { id: 8, term: "Right Triangle", meaning: "直角三角形" },
        { id: 9, term: "Acute Triangle", meaning: "锐角三角形" },
        { id: 10, term: "Obtuse Triangle", meaning: "钝角三角形" },
        { id: 11, term: "Supplementary Angles", meaning: "互补角 (180°)" },
        { id: 12, term: "Complementary Angles", meaning: "互余角 (90°)" }
    ];

    // Get pairs based on difficulty level
    function getPairsForLevel(level) {
        let count;
        switch (level) {
            case 'easy': count = 6; break;
            case 'medium': count = 8; break;
            case 'hard': count = 12; break;
            default: count = 8;
        }
        totalPairs = count;
        
        // Return a random selection of pairs for the current level
        const shuffledPairs = [...allVocabularyPairs].sort(() => 0.5 - Math.random());
        return shuffledPairs.slice(0, count);
    }

    // Initialize Game
    function initGame() {
        // Reset state
        hasFlippedCard = false;
        lockBoard = false;
        firstCard = null;
        secondCard = null;
        moves = 0;
        matches = 0;
        
        currentLevel = difficultySelect.value;
        const currentPairs = getPairsForLevel(currentLevel);
        pairById = new Map(currentPairs.map(pair => [String(pair.id), pair]));
        
        updateStats();
        
        // Hide victory screen
        victoryScreen.classList.add('hidden');

        matchedList.innerHTML = '';
        
        // Clear board and set level class for CSS
        gameBoard.innerHTML = '';
        gameBoard.className = `grid level-${currentLevel}`;

        // Generate cards array
        cards = [];
        currentPairs.forEach(pair => {
            // Add English Term card
            cards.push({
                id: pair.id,
                text: pair.term,
                type: 'term'
            });
            // Add Chinese Meaning card
            cards.push({
                id: pair.id,
                text: pair.meaning,
                type: 'meaning'
            });
        });

        // Shuffle cards
        shuffleCards(cards);

        // Render cards
        cards.forEach((card, index) => {
            const cardElement = document.createElement('div');
            cardElement.classList.add('card');
            cardElement.dataset.id = card.id;
            cardElement.dataset.index = index;
            cardElement.dataset.type = card.type;
            cardElement.dataset.text = card.text;

            const frontClass = card.type === 'meaning' ? 'card-front definition' : 'card-front term';

            cardElement.innerHTML = `
                <div class="card-face card-back"></div>
                <div class="card-face ${frontClass}">
                    <span>${card.text}</span>
                </div>
            `;

            cardElement.addEventListener('click', flipCard);
            gameBoard.appendChild(cardElement);

            requestAnimationFrame(() => {
                fitTextToCard(cardElement);
            });
        });

        requestAnimationFrame(() => {
            fitAllCards();
        });
    }

    function fitTextToCard(cardElement) {
        const face = cardElement.querySelector('.card-front');
        const span = face ? face.querySelector('span') : null;
        if (!face || !span) return;

        span.style.fontSize = '';
        span.style.transform = '';
        span.style.transformOrigin = '';
        span.style.whiteSpace = 'nowrap';
        span.style.display = 'inline-block';
        span.style.maxWidth = '100%';

        const computed = window.getComputedStyle(span);
        let fontSize = parseFloat(computed.fontSize) || 16;
        const minFontSize = 8;

        const availableWidth = Math.max(0, face.clientWidth - 18);
        const availableHeight = Math.max(0, face.clientHeight - 18);

        while (fontSize > minFontSize && (span.scrollWidth > availableWidth || span.scrollHeight > availableHeight)) {
            fontSize -= 1;
            span.style.fontSize = `${fontSize}px`;
        }

        if (span.scrollWidth > availableWidth && availableWidth > 0) {
            const scaleX = Math.max(0.6, Math.min(1, availableWidth / span.scrollWidth));
            span.style.transformOrigin = 'center';
            span.style.transform = `scaleX(${scaleX})`;
        }
    }

    function fitAllCards() {
        const allCards = gameBoard.querySelectorAll('.card');
        allCards.forEach(cardEl => fitTextToCard(cardEl));
    }

    function addMatchedPair(pairId) {
        const pair = pairById.get(String(pairId));
        if (!pair) return;

        const item = document.createElement('div');
        item.className = 'matched-item';
        item.innerHTML = `
            <span class="en">${pair.term}</span>
            <span class="zh">${pair.meaning}</span>
        `;

        matchedList.appendChild(item);
        pairById.delete(String(pairId));
    }

    // Fisher-Yates Shuffle
    function shuffleCards(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    // Flip Card Logic
    function flipCard() {
        if (lockBoard) return;
        if (this === firstCard) return; // Prevent double-clicking the same card

        this.classList.add('flipped');

        if (!hasFlippedCard) {
            // First click
            hasFlippedCard = true;
            firstCard = this;
            return;
        }

        // Second click
        secondCard = this;
        moves++;
        updateStats();
        
        checkForMatch();
    }

    // Check Match
    function checkForMatch() {
        let isMatch = firstCard.dataset.id === secondCard.dataset.id;

        if (isMatch) {
            disableCards();
        } else {
            unflipCards();
        }
    }

    // Cards Match
    function disableCards() {
        // Remove click listeners and mark as matched
        firstCard.removeEventListener('click', flipCard);
        secondCard.removeEventListener('click', flipCard);
        
        const card1 = firstCard;
        const card2 = secondCard;
        const pairId = card1.dataset.id;
        
        // Reset immediately to allow continuous play
        resetBoard();
        
        // Add a small delay before styling them as matched for better UX
        setTimeout(() => {
            card1.classList.add('matched');
            card2.classList.add('matched');

            addMatchedPair(pairId);
            
            matches++;
            updateStats();
            
            checkVictory();
            setTimeout(() => {
                card1.remove();
                card2.remove();
            }, 520);
        }, 500);
    }

    // Cards Don't Match
    function unflipCards() {
        lockBoard = true;
        const card1 = firstCard;
        const card2 = secondCard;

        setTimeout(() => {
            card1.classList.remove('flipped');
            card2.classList.remove('flipped');

            resetBoard();
        }, 1200); // 1.2s delay to read the text
    }

    // Reset Turn Variables
    function resetBoard() {
        [hasFlippedCard, lockBoard] = [false, false];
        [firstCard, secondCard] = [null, null];
    }

    // Update UI Stats
    function updateStats() {
        movesDisplay.textContent = `Moves: ${moves}`;
        matchesDisplay.textContent = `Matches: ${matches} / ${totalPairs}`;
    }

    // Check if player won
    function checkVictory() {
        if (matches === totalPairs) {
            setTimeout(() => {
                finalMovesDisplay.textContent = moves;
                victoryScreen.classList.remove('hidden');
            }, 800);
        }
    }

    // Event Listeners
    restartBtn.addEventListener('click', initGame);
    playAgainBtn.addEventListener('click', initGame);
    difficultySelect.addEventListener('change', initGame);
    window.addEventListener('resize', () => {
        requestAnimationFrame(() => fitAllCards());
    });

    // Start Game on load
    initGame();
});
