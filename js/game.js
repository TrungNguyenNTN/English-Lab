// ========================================
// ENGLISH LAB - WORD RUSH
// One 60-second vocabulary reaction game.
// ========================================

(() => {
    "use strict";

    const DATA_URL = "../data/vocabulary.json";
    const CUSTOM_VOCABULARY_KEY = "english-lab-vocabulary-custom-v1";
    const GAME_PROGRESS_KEY = "english-lab-word-rush-v1";
    const SOUND_PREFERENCE_KEY = "english-lab-word-rush-sound-v1";
    const ROUND_DURATION_MS = 60_000;
    const ANSWER_ADVANCE_MS = 650;
    const BASE_POINTS = 10;
    const COMBO_EVERY = 5;
    const COMBO_BONUS = 5;

    const elements = {
        topicSelect: document.querySelector("#game-topic"),
        availableWords: document.querySelector("#available-words"),
        startButton: document.querySelector("#start-game"),
        setupPanel: document.querySelector("#game-setup"),
        playingPanel: document.querySelector("#game-playing"),
        resultPanel: document.querySelector("#game-result"),
        loadError: document.querySelector("#game-load-error"),
        personalBest: document.querySelector("#personal-best"),
        gamesPlayed: document.querySelector("#games-played"),
        personalBestStreak: document.querySelector("#personal-best-streak"),
        timeLeft: document.querySelector("#time-left"),
        timerCard: document.querySelector("#timer-card"),
        timerFill: document.querySelector("#timer-fill"),
        currentScore: document.querySelector("#current-score"),
        currentStreak: document.querySelector("#current-streak"),
        questionTopic: document.querySelector("#question-topic"),
        questionWord: document.querySelector("#question-word"),
        questionType: document.querySelector("#question-type"),
        answerOptions: document.querySelector("#answer-options"),
        answerFeedback: document.querySelector("#answer-feedback"),
        roundProgress: document.querySelector("#round-progress"),
        quitButton: document.querySelector("#quit-game"),
        resultIcon: document.querySelector("#result-icon"),
        resultTitle: document.querySelector("#result-title"),
        resultDescription: document.querySelector("#result-description"),
        resultScore: document.querySelector("#result-score"),
        resultCorrect: document.querySelector("#result-correct"),
        resultAccuracy: document.querySelector("#result-accuracy"),
        resultBestStreak: document.querySelector("#result-best-streak"),
        resultAverageTime: document.querySelector("#result-average-time"),
        missedSection: document.querySelector("#missed-words-section"),
        missedList: document.querySelector("#missed-words-list"),
        playAgainButton: document.querySelector("#play-again"),
        changeTopicButton: document.querySelector("#change-topic"),
        soundToggle: document.querySelector("#sound-toggle"),
        soundToggleIcon: document.querySelector("#sound-toggle-icon"),
        soundToggleLabel: document.querySelector("#sound-toggle-label")
    };

    let baseWords = [];
    let baseCategories = [];
    let customData = { categories: [], words: [] };
    let allWords = [];
    let selectedWords = [];
    let questionQueue = [];
    let queueIndex = 0;
    let currentQuestion = null;
    let currentOptions = [];
    let isAnswerLocked = false;
    let intervalId = null;
    let advanceTimeoutId = null;
    let roundEndsAt = 0;
    let roundStartedAt = 0;
    let lastQuestionShownAt = 0;
    let gameActive = false;

    // Audio is synthesized with the Web Audio API; no external audio files are required.
    let audioContext = null;
    let soundEnabled = loadSoundPreference();
    let tickIntervalId = null;
    let tickCount = 0;

    let session = createEmptySession();
    let gameProgress = loadGameProgress();

    function createEmptySession() {
        return {
            score: 0,
            answered: 0,
            correct: 0,
            wrong: 0,
            streak: 0,
            bestStreak: 0,
            responseTimeTotal: 0,
            responseTimeCount: 0,
            missedWords: new Map(),
            questionNumber: 0,
            endedEarly: false
        };
    }

    function safeReadLocalStorage(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (error) {
            console.warn(`Could not read ${key}:`, error);
            return fallback;
        }
    }

    function safeWriteLocalStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error(`Could not save ${key}:`, error);
            return false;
        }
    }

    function loadSoundPreference() {
        const saved = safeReadLocalStorage(SOUND_PREFERENCE_KEY, null);
        return saved && typeof saved.enabled === "boolean" ? saved.enabled : true;
    }

    function updateSoundToggle() {
        if (!elements.soundToggle) return;

        const audioSupported = Boolean(window.AudioContext || window.webkitAudioContext);
        if (!audioSupported) {
            elements.soundToggle.disabled = true;
            if (elements.soundToggleIcon) elements.soundToggleIcon.textContent = "🔈";
            if (elements.soundToggleLabel) elements.soundToggleLabel.textContent = "Audio unavailable";
            elements.soundToggle.setAttribute("aria-label", "Game audio is not supported by this browser");
            elements.soundToggle.setAttribute("aria-pressed", "false");
            elements.soundToggle.title = "This browser does not support Web Audio";
            elements.soundToggle.classList.add("is-muted");
            return;
        }

        elements.soundToggle.disabled = false;
        const icon = soundEnabled ? "🔊" : "🔇";
        const label = soundEnabled ? "Sound on" : "Sound off";
        const action = soundEnabled ? "Mute game sounds" : "Enable game sounds";

        if (elements.soundToggleIcon) elements.soundToggleIcon.textContent = icon;
        if (elements.soundToggleLabel) elements.soundToggleLabel.textContent = label;
        elements.soundToggle.setAttribute("aria-label", action);
        elements.soundToggle.setAttribute("aria-pressed", String(soundEnabled));
        elements.soundToggle.title = soundEnabled ? "Turn game sounds off" : "Turn game sounds on";
        elements.soundToggle.classList.toggle("is-muted", !soundEnabled);
    }

    function getAudioContext() {
        if (!soundEnabled) return null;

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;

        try {
            if (!audioContext) audioContext = new AudioContextClass();
            if (audioContext.state === "suspended") {
                audioContext.resume().catch((error) => {
                    console.warn("Word Rush audio could not resume:", error);
                });
            }
            return audioContext;
        } catch (error) {
            console.warn("Word Rush audio is unavailable:", error);
            return null;
        }
    }

    function playTone(frequency, options = {}) {
        if (!soundEnabled) return;
        const context = getAudioContext();
        if (!context) return;

        const {
            delay = 0,
            duration = 0.09,
            volume = 0.045,
            type = "sine"
        } = options;

        const startAt = context.currentTime + delay;
        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        const boostedVolume = Math.min(volume * 1.8, 0.12);
        gain.gain.linearRampToValueAtTime(
            boostedVolume,
            startAt + 0.008
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(startAt);
        oscillator.stop(startAt + duration + 0.02);
    }

    function playStartCue() {
        playTone(587.33, { duration: 0.10, volume: 0.045 });
        playTone(783.99, { delay: 0.10, duration: 0.13, volume: 0.05 });
    }

    function playTick() {
        if (!gameActive || !soundEnabled) return;

        const remaining = Math.max(0, roundEndsAt - Date.now());
        const urgent = remaining <= 10_000;
        const veryUrgent = remaining <= 5_000;
        const frequency = tickCount % 2 === 0 ? 1180 : 920;
        tickCount += 1;

        // The final seconds become slightly brighter, without making the clock harsh.
        playTone(frequency + (urgent ? 100 : 0), {
            duration: 0.045,
            volume: veryUrgent ? 0.045 : urgent ? 0.036 : 0.024,
            type: "triangle"
        });

        if (veryUrgent) {
            playTone(frequency * 0.82, {
                delay: 0.13,
                duration: 0.035,
                volume: 0.024,
                type: "triangle"
            });
        }
    }

    function startTicking() {
        stopTicking();
        if (!soundEnabled || !gameActive) return;
        tickIntervalId = window.setInterval(playTick, 1_000);
    }

    function stopTicking() {
        if (tickIntervalId !== null) {
            clearInterval(tickIntervalId);
            tickIntervalId = null;
        }
    }

    function playCorrectCue() {
        playTone(659.25, { duration: 0.075, volume: 0.045 });
        playTone(880.00, { delay: 0.075, duration: 0.11, volume: 0.05 });
    }

    function playWrongCue() {
        // A soft descending pair gives clear feedback without a harsh buzzer.
        playTone(293.66, { duration: 0.10, volume: 0.043, type: "triangle" });
        playTone(220.00, { delay: 0.09, duration: 0.12, volume: 0.038, type: "triangle" });
    }

    function playComboCue() {
        [523.25, 659.25, 783.99, 1046.50].forEach((frequency, index) => {
            playTone(frequency, {
                delay: index * 0.065,
                duration: 0.12,
                volume: 0.043
            });
        });
    }

    function playFinishCue() {
        [783.99, 659.25, 523.25].forEach((frequency, index) => {
            playTone(frequency, {
                delay: index * 0.12,
                duration: 0.16,
                volume: 0.045
            });
        });
    }

    function setSoundEnabled(enabled) {
        soundEnabled = Boolean(enabled);
        safeWriteLocalStorage(SOUND_PREFERENCE_KEY, { enabled: soundEnabled });
        updateSoundToggle();

        if (!soundEnabled) {
            stopTicking();
            return;
        }

        // Creating/resuming AudioContext from this button click satisfies browser audio policies.
        getAudioContext();
        if (gameActive) startTicking();
    }

    function toggleSound() {
        setSoundEnabled(!soundEnabled);
    }

    function loadGameProgress() {
        const saved = safeReadLocalStorage(GAME_PROGRESS_KEY, {});
        return {
            gamesPlayed: Number.isFinite(saved.gamesPlayed) ? saved.gamesPlayed : 0,
            bestScore: Number.isFinite(saved.bestScore) ? saved.bestScore : 0,
            bestStreak: Number.isFinite(saved.bestStreak) ? saved.bestStreak : 0,
            totalScore: Number.isFinite(saved.totalScore) ? saved.totalScore : 0,
            totalCorrect: Number.isFinite(saved.totalCorrect) ? saved.totalCorrect : 0,
            totalAnswered: Number.isFinite(saved.totalAnswered) ? saved.totalAnswered : 0,
            lastScore: Number.isFinite(saved.lastScore) ? saved.lastScore : 0,
            lastPlayedAt: Number.isFinite(saved.lastPlayedAt) ? saved.lastPlayedAt : null
        };
    }

    function renderPersonalStats() {
        elements.personalBest.textContent = String(gameProgress.bestScore);
        elements.gamesPlayed.textContent = String(gameProgress.gamesPlayed);
        elements.personalBestStreak.textContent = String(gameProgress.bestStreak);
    }

    function normalizeText(value) {
        return String(value ?? "")
            .normalize("NFC")
            .trim()
            .toLocaleLowerCase("vi-VN")
            .replace(/\s+/g, " ");
    }

    function shuffle(items) {
        const copy = [...items];
        for (let index = copy.length - 1; index > 0; index -= 1) {
            const randomIndex = Math.floor(Math.random() * (index + 1));
            [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
        }
        return copy;
    }

    function setError(message) {
        elements.loadError.textContent = message;
        elements.loadError.hidden = false;
    }

    function hideError() {
        elements.loadError.textContent = "";
        elements.loadError.hidden = true;
    }

    function buildCollections(data) {
        if (!data || !Array.isArray(data.words) || !Array.isArray(data.categories)) {
            throw new Error("The vocabulary.json file does not have the expected categories and words arrays.");
        }

        baseCategories = data.categories
            .filter((category) => category && typeof category.id === "string" && typeof category.name === "string")
            .map((category) => ({ id: category.id, name: category.name }));

        baseWords = data.words
            .filter((word) => word && typeof word.id === "string" && typeof word.term === "string" && typeof word.meaning === "string" && typeof word.category === "string")
            .map((word) => ({ ...word, isCustom: false }));

        const savedCustom = safeReadLocalStorage(CUSTOM_VOCABULARY_KEY, {});
        customData = {
            categories: Array.isArray(savedCustom.categories) ? savedCustom.categories.filter((category) => category && typeof category.id === "string" && typeof category.name === "string") : [],
            words: Array.isArray(savedCustom.words) ? savedCustom.words.filter((word) => word && typeof word.id === "string" && typeof word.term === "string" && typeof word.meaning === "string" && typeof word.category === "string") : []
        };

        const baseIds = new Set(baseWords.map((word) => word.id));
        const customWords = customData.words
            .filter((word) => !baseIds.has(word.id))
            .map((word) => ({ ...word, isCustom: true }));

        allWords = [...baseWords, ...customWords];
        renderTopicOptions();
    }

    function renderTopicOptions() {
        const categories = [...baseCategories, ...customData.categories];
        const seen = new Set();
        const uniqueCategories = categories.filter((category) => {
            if (seen.has(category.id)) return false;
            seen.add(category.id);
            return true;
        });

        elements.topicSelect.innerHTML = "";
        const allOption = document.createElement("option");
        allOption.value = "all";
        allOption.textContent = "All topics";
        elements.topicSelect.append(allOption);

        uniqueCategories.forEach((category) => {
            const option = document.createElement("option");
            option.value = category.id;
            option.textContent = category.name;
            elements.topicSelect.append(option);
        });

        elements.topicSelect.disabled = false;
        updateAvailableWords();
    }

    function getWordsForSelectedTopic() {
        const topicId = elements.topicSelect.value || "all";
        return topicId === "all"
            ? [...allWords]
            : allWords.filter((word) => word.category === topicId);
    }

    function getDistinctMeaningCount(words) {
        return new Set(words.map((word) => normalizeText(word.meaning)).filter(Boolean)).size;
    }

    function updateAvailableWords() {
        const words = getWordsForSelectedTopic();
        const distinctMeanings = getDistinctMeaningCount(words);
        const ready = words.length >= 4 && distinctMeanings >= 4;

        elements.availableWords.textContent = `${words.length} words available · ${distinctMeanings} different meanings`;
        elements.startButton.disabled = !ready;

        if (words.length < 4 || distinctMeanings < 4) {
            elements.availableWords.textContent += " · Add at least 4 words with different meanings to play.";
        }
    }

    function getCategoryName(categoryId) {
        const category = [...baseCategories, ...customData.categories].find((item) => item.id === categoryId);
        return category ? category.name : "Vocabulary";
    }

    function prepareQuestion() {
        if (!selectedWords.length) return null;
        if (queueIndex >= questionQueue.length) {
            const previousId = questionQueue.length ? questionQueue[questionQueue.length - 1].id : null;
            questionQueue = shuffle(selectedWords);
            if (questionQueue.length > 1 && questionQueue[0].id === previousId) {
                [questionQueue[0], questionQueue[1]] = [questionQueue[1], questionQueue[0]];
            }
            queueIndex = 0;
        }

        const target = questionQueue[queueIndex];
        queueIndex += 1;

        const targetMeaning = normalizeText(target.meaning);
        const distinctDistractors = [];
        const seenMeanings = new Set([targetMeaning]);

        for (const candidate of shuffle(selectedWords)) {
            const candidateMeaning = normalizeText(candidate.meaning);
            if (!candidateMeaning || seenMeanings.has(candidateMeaning)) continue;
            seenMeanings.add(candidateMeaning);
            distinctDistractors.push(candidate.meaning);
            if (distinctDistractors.length === 3) break;
        }

        if (distinctDistractors.length < 3) return null;

        const options = shuffle([
            { meaning: target.meaning, isCorrect: true },
            ...distinctDistractors.map((meaning) => ({ meaning, isCorrect: false }))
        ]);

        return { word: target, options };
    }

    function renderQuestion() {
        const next = prepareQuestion();
        if (!next) {
            finishGame(false, "There are not enough distinct meanings in this collection to continue.");
            return;
        }

        currentQuestion = next.word;
        currentOptions = next.options;
        isAnswerLocked = false;
        lastQuestionShownAt = performance.now();

        elements.questionTopic.textContent = getCategoryName(currentQuestion.category);
        elements.questionWord.textContent = currentQuestion.term;
        elements.questionType.textContent = currentQuestion.type || "word or phrase";
        elements.answerFeedback.textContent = "";
        elements.answerFeedback.className = "game-feedback";
        elements.roundProgress.textContent = `Question ${session.questionNumber + 1}`;

        const buttons = [...elements.answerOptions.querySelectorAll(".game-answer-option")];
        buttons.forEach((button, index) => {
            button.disabled = false;
            button.classList.remove("is-correct", "is-wrong");
            button.querySelector(".game-answer-text").textContent = currentOptions[index].meaning;
            button.setAttribute("aria-label", `Option ${index + 1}: ${currentOptions[index].meaning}`);
        });

        session.questionNumber += 1;
    }

    function updateHud() {
        elements.currentScore.textContent = String(session.score);
        elements.currentStreak.textContent = String(session.streak);
    }

    function startTimer() {
        clearInterval(intervalId);
        roundEndsAt = Date.now() + ROUND_DURATION_MS;
        roundStartedAt = Date.now();
        updateTimer();
        intervalId = window.setInterval(updateTimer, 100);
    }

    function updateTimer() {
        if (!gameActive) return;
        const remaining = Math.max(0, roundEndsAt - Date.now());
        const seconds = Math.ceil(remaining / 1000);
        const ratio = remaining / ROUND_DURATION_MS;

        elements.timeLeft.textContent = String(seconds);
        elements.timerFill.style.width = `${Math.max(0, ratio * 100)}%`;
        elements.timerFill.classList.toggle("is-urgent", remaining <= 10_000);
        elements.timerCard.classList.toggle("is-urgent", remaining <= 10_000);

        if (remaining <= 0) finishGame(false);
    }

    function startGame() {
        hideError();
        selectedWords = getWordsForSelectedTopic();

        if (selectedWords.length < 4 || getDistinctMeaningCount(selectedWords) < 4) {
            updateAvailableWords();
            setError("This collection needs at least four words with different meanings before you can play.");
            return;
        }

        clearInterval(intervalId);
        clearTimeout(advanceTimeoutId);

        session = createEmptySession();
        questionQueue = shuffle(selectedWords);
        queueIndex = 0;
        gameActive = true;
        tickCount = 0;

        if (soundEnabled) {
            getAudioContext();
            playStartCue();
            startTicking();
        } else {
            stopTicking();
        }

        elements.setupPanel.hidden = true;
        elements.resultPanel.hidden = true;
        elements.playingPanel.hidden = false;
        elements.timerFill.style.width = "100%";
        elements.timerFill.classList.remove("is-urgent");
        elements.timerCard.classList.remove("is-urgent");
        updateHud();
        renderQuestion();
        startTimer();
    }

    function chooseAnswer(optionIndex) {
        if (!gameActive || isAnswerLocked || !currentQuestion) return;
        if (Date.now() >= roundEndsAt) {
            finishGame(false);
            return;
        }
        const option = currentOptions[optionIndex];
        if (!option) return;

        isAnswerLocked = true;
        const responseMs = Math.max(0, performance.now() - lastQuestionShownAt);
        session.answered += 1;
        session.responseTimeTotal += responseMs;
        session.responseTimeCount += 1;

        const buttons = [...elements.answerOptions.querySelectorAll(".game-answer-option")];
        buttons.forEach((button, index) => {
            button.disabled = true;
            if (currentOptions[index].isCorrect) button.classList.add("is-correct");
            if (index === optionIndex && !option.isCorrect) button.classList.add("is-wrong");
        });

        if (option.isCorrect) {
            session.correct += 1;
            session.streak += 1;
            session.bestStreak = Math.max(session.bestStreak, session.streak);
            session.score += BASE_POINTS;

            let feedback = `Correct! +${BASE_POINTS} points.`;
            const reachedCombo = session.streak % COMBO_EVERY === 0;
            if (reachedCombo) {
                session.score += COMBO_BONUS;
                feedback += ` ${session.streak} combo! +${COMBO_BONUS} bonus.`;
                playComboCue();
            } else {
                playCorrectCue();
            }
            elements.answerFeedback.textContent = feedback;
            elements.answerFeedback.className = "game-feedback is-correct";
        } else {
            session.wrong += 1;
            session.streak = 0;
            session.missedWords.set(currentQuestion.id, currentQuestion);
            elements.answerFeedback.textContent = `Not quite. “${currentQuestion.term}” means: ${currentQuestion.meaning}.`;
            elements.answerFeedback.className = "game-feedback is-wrong";
            playWrongCue();
        }

        updateHud();

        advanceTimeoutId = window.setTimeout(() => {
            if (!gameActive) return;
            if (Date.now() >= roundEndsAt) {
                finishGame(false);
            } else {
                renderQuestion();
            }
        }, ANSWER_ADVANCE_MS);
    }

    function saveSession() {
        gameProgress.gamesPlayed += 1;
        gameProgress.bestScore = Math.max(gameProgress.bestScore, session.score);
        gameProgress.bestStreak = Math.max(gameProgress.bestStreak, session.bestStreak);
        gameProgress.totalScore += session.score;
        gameProgress.totalCorrect += session.correct;
        gameProgress.totalAnswered += session.answered;
        gameProgress.lastScore = session.score;
        gameProgress.lastPlayedAt = Date.now();

        safeWriteLocalStorage(GAME_PROGRESS_KEY, gameProgress);
        renderPersonalStats();
    }

    function renderResults(endedEarly, message = "") {
        const accuracy = session.answered ? Math.round((session.correct / session.answered) * 100) : 0;
        const averageSeconds = session.responseTimeCount
            ? (session.responseTimeTotal / session.responseTimeCount / 1000).toFixed(1)
            : null;

        elements.resultScore.textContent = String(session.score);
        elements.resultCorrect.textContent = String(session.correct);
        elements.resultAccuracy.textContent = `${accuracy}%`;
        elements.resultBestStreak.textContent = String(session.bestStreak);
        elements.resultAverageTime.textContent = averageSeconds ? `${averageSeconds}s` : "—";
        elements.resultTitle.textContent = session.score >= 150 ? "Fantastic run!" : session.score >= 80 ? "Nice work!" : "Good practice!";
        elements.resultIcon.textContent = session.score >= 150 ? "🏆" : session.score >= 80 ? "⚡" : "🏁";
        elements.resultDescription.textContent = message || (endedEarly
            ? "You ended the round early. Your result has been saved."
            : "Time is up! Every round helps strengthen your vocabulary recall.");

        elements.missedList.innerHTML = "";
        const missedWords = [...session.missedWords.values()];
        elements.missedSection.hidden = missedWords.length === 0;
        missedWords.slice(0, 12).forEach((word) => {
            const item = document.createElement("li");
            const term = document.createElement("strong");
            const meaning = document.createElement("span");
            term.textContent = word.term;
            meaning.textContent = ` — ${word.meaning}`;
            item.append(term, meaning);
            elements.missedList.append(item);
        });
    }

    function finishGame(endedEarly = false, message = "") {
        if (!gameActive) return;
        gameActive = false;
        session.endedEarly = endedEarly;
        clearInterval(intervalId);
        clearTimeout(advanceTimeoutId);
        stopTicking();
        if (!endedEarly && !message) playFinishCue();

        saveSession();
        renderResults(endedEarly, message);

        elements.playingPanel.hidden = true;
        elements.setupPanel.hidden = true;
        elements.resultPanel.hidden = false;
    }

    function quitGame() {
        if (!gameActive) return;
        const shouldEnd = window.confirm("End this Word Rush round and save your current score?");
        if (shouldEnd) finishGame(true);
    }

    function returnToSetup() {
        clearInterval(intervalId);
        clearTimeout(advanceTimeoutId);
        stopTicking();
        gameActive = false;
        elements.playingPanel.hidden = true;
        elements.resultPanel.hidden = true;
        elements.setupPanel.hidden = false;
        updateAvailableWords();
    }

    function onKeyboardAnswer(event) {
        if (!gameActive || isAnswerLocked || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.target && ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
        if (/^[1-4]$/.test(event.key)) {
            event.preventDefault();
            chooseAnswer(Number(event.key) - 1);
        }
    }

    function bindEvents() {
        elements.topicSelect.addEventListener("change", updateAvailableWords);
        elements.startButton.addEventListener("click", startGame);
        elements.playAgainButton.addEventListener("click", startGame);
        elements.changeTopicButton.addEventListener("click", returnToSetup);
        elements.quitButton.addEventListener("click", quitGame);
        if (elements.soundToggle) {
            elements.soundToggle.addEventListener("click", toggleSound);
        }
        updateSoundToggle();
        elements.answerOptions.addEventListener("click", (event) => {
            const button = event.target.closest(".game-answer-option");
            if (!button || !elements.answerOptions.contains(button)) return;
            chooseAnswer(Number(button.dataset.option));
        });
        document.addEventListener("keydown", onKeyboardAnswer);
        window.addEventListener("pagehide", () => {
            clearInterval(intervalId);
            clearTimeout(advanceTimeoutId);
            stopTicking();
        });
    }

    async function initialize() {
        bindEvents();
        renderPersonalStats();

        try {
            const response = await fetch(DATA_URL, { cache: "no-cache" });
            if (!response.ok) {
                throw new Error(`Could not load vocabulary.json (HTTP ${response.status}).`);
            }
            const data = await response.json();
            buildCollections(data);
            updateAvailableWords();
        } catch (error) {
            console.error("Word Rush could not load vocabulary:", error);
            elements.topicSelect.disabled = true;
            elements.startButton.disabled = true;
            setError("Could not load vocabulary. Make sure data/vocabulary.json exists and you opened the project with Live Server.");
            elements.availableWords.textContent = "Vocabulary data unavailable.";
        }
    }

    initialize();
})();
