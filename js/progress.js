/* ========================================
   ENGLISH LAB - MY PROGRESS
   Reads existing module data from localStorage.
   No account, backend, or new progress format.
======================================== */

(() => {
    "use strict";

    const STORAGE_KEYS = {
        theme: "english-lab-theme",
        vocabularyLearned: "english-lab-vocabulary-learned-v1",
        vocabularyCustom: "english-lab-vocabulary-custom-v1",
        vocabularySrs: "english-lab-vocabulary-srs-v1",
        grammar: "english-lab-grammar-progress-v1",
        wordRush: "english-lab-word-rush-v1"
    };

    const elements = {
        themeToggle: document.querySelector("#theme-toggle"),
        refreshButton: document.querySelector("#refresh-progress"),
        status: document.querySelector("#progress-status"),
        overviewVocab: document.querySelector("#overview-vocab"),
        overviewVocabHint: document.querySelector("#overview-vocab-hint"),
        overviewGrammar: document.querySelector("#overview-grammar"),
        overviewGrammarHint: document.querySelector("#overview-grammar-hint"),
        overviewGames: document.querySelector("#overview-games"),
        overviewGamesHint: document.querySelector("#overview-games-hint"),
        overviewBestScore: document.querySelector("#overview-best-score"),
        vocabLearned: document.querySelector("#vocab-learned"),
        vocabTotal: document.querySelector("#vocab-total"),
        vocabPercent: document.querySelector("#vocab-percent"),
        vocabProgressTrack: document.querySelector("#vocab-progress-track"),
        vocabProgressFill: document.querySelector("#vocab-progress-fill"),
        vocabDue: document.querySelector("#vocab-due"),
        vocabUpcoming: document.querySelector("#vocab-upcoming"),
        vocabNew: document.querySelector("#vocab-new"),
        vocabTopics: document.querySelector("#vocab-topic-list"),
        grammarCompleted: document.querySelector("#grammar-completed"),
        grammarTotalTopics: document.querySelector("#grammar-total-topics"),
        grammarPercent: document.querySelector("#grammar-percent"),
        grammarProgressTrack: document.querySelector("#grammar-progress-track"),
        grammarProgressFill: document.querySelector("#grammar-progress-fill"),
        grammarSessions: document.querySelector("#grammar-sessions"),
        grammarAccuracy: document.querySelector("#grammar-accuracy"),
        grammarReviewCount: document.querySelector("#grammar-review-count"),
        grammarTopics: document.querySelector("#grammar-topic-list"),
        gameBestScore: document.querySelector("#game-best-score"),
        gamePlayed: document.querySelector("#game-played"),
        gameBestCombo: document.querySelector("#game-best-combo"),
        gameAccuracy: document.querySelector("#game-accuracy"),
        gameTotalScore: document.querySelector("#game-total-score"),
        gameLastPlayed: document.querySelector("#game-last-played"),
        recentActivity: document.querySelector("#recent-activity-list")
    };

    let vocabularyData = null;
    let grammarData = null;

    function safeRead(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (error) {
            console.warn(`Could not read ${key}:`, error);
            return fallback;
        }
    }

    function isObject(value) {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }

    function asNonNegativeNumber(value) {
        const number = Number(value);
        return Number.isFinite(number) && number > 0 ? number : 0;
    }

    function formatNumber(value) {
        return new Intl.NumberFormat("en-US").format(asNonNegativeNumber(value));
    }

    function formatPercent(value) {
        return `${Math.max(0, Math.min(100, Math.round(value)))}%`;
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    function setText(element, value) {
        if (element) element.textContent = String(value);
    }

    function setProgressBar(track, fill, percent) {
        const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
        if (fill) fill.style.width = `${safePercent}%`;
        if (track) track.setAttribute("aria-valuenow", String(safePercent));
    }

    function parseTimestamp(value) {
        if (typeof value === "number" && Number.isFinite(value)) return value;
        if (typeof value === "string") {
            const parsed = Date.parse(value);
            return Number.isFinite(parsed) ? parsed : null;
        }
        return null;
    }

    function formatDate(timestamp, includeTime = true) {
        if (!Number.isFinite(timestamp)) return "Date unavailable";
        const date = new Date(timestamp);
        if (Number.isNaN(date.getTime())) return "Date unavailable";
        return new Intl.DateTimeFormat(undefined, includeTime
            ? { dateStyle: "medium", timeStyle: "short" }
            : { dateStyle: "medium" }
        ).format(date);
    }

    function formatRelativeDate(timestamp) {
        if (!Number.isFinite(timestamp)) return "Date unavailable";
        const difference = Date.now() - timestamp;
        if (difference < 60_000 && difference >= 0) return "Just now";
        if (difference < 60 * 60_000 && difference >= 0) return `${Math.max(1, Math.floor(difference / 60_000))} min ago`;
        if (difference < 24 * 60 * 60_000 && difference >= 0) return `${Math.max(1, Math.floor(difference / 3_600_000))} hr ago`;
        if (difference < 7 * 24 * 60 * 60_000 && difference >= 0) return `${Math.max(1, Math.floor(difference / 86_400_000))} days ago`;
        return formatDate(timestamp, false);
    }

    function applyTheme(theme) {
        const safeTheme = theme === "dark" ? "dark" : "light";
        document.documentElement.dataset.theme = safeTheme;
        const isDark = safeTheme === "dark";
        if (elements.themeToggle) {
            const icon = elements.themeToggle.querySelector("span");
            if (icon) icon.textContent = isDark ? "☀" : "☾";
            elements.themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
            elements.themeToggle.setAttribute("aria-pressed", String(isDark));
        }
    }

    function initializeTheme() {
        // The homepage stores this preference as a plain string, not JSON.
        let savedTheme = null;
        try {
            savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
        } catch (error) {
            console.warn("Could not read theme preference:", error);
        }

        const prefersDark = typeof window.matchMedia === "function"
            && window.matchMedia("(prefers-color-scheme: dark)").matches;
        const preferred = prefersDark ? "dark" : "light";
        applyTheme(savedTheme === "dark" || savedTheme === "light" ? savedTheme : preferred);

        elements.themeToggle?.addEventListener("click", () => {
            const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
            applyTheme(nextTheme);
            try {
                // Keep the same plain-string format used by app.js.
                localStorage.setItem(STORAGE_KEYS.theme, nextTheme);
            } catch (error) {
                console.warn("Could not save theme preference:", error);
            }
        });
    }

    async function loadStaticData() {
        const [vocabularyResult, grammarResult] = await Promise.allSettled([
            fetch("../data/vocabulary.json").then((response) => {
                if (!response.ok) throw new Error(`Vocabulary data returned ${response.status}`);
                return response.json();
            }),
            fetch("../data/grammar.json").then((response) => {
                if (!response.ok) throw new Error(`Grammar data returned ${response.status}`);
                return response.json();
            })
        ]);

        vocabularyData = vocabularyResult.status === "fulfilled" && isObject(vocabularyResult.value)
            ? vocabularyResult.value
            : null;
        grammarData = grammarResult.status === "fulfilled" && isObject(grammarResult.value)
            ? grammarResult.value
            : null;

        if (!vocabularyData) console.warn("Vocabulary source data is unavailable.", vocabularyResult.reason);
        if (!grammarData) console.warn("Grammar source data is unavailable.", grammarResult.reason);
    }

    function getVocabularyStats() {
        const baseWords = Array.isArray(vocabularyData?.words) ? vocabularyData.words : [];
        const baseCategories = Array.isArray(vocabularyData?.categories) ? vocabularyData.categories : [];
        const customData = safeRead(STORAGE_KEYS.vocabularyCustom, {});
        const customWords = Array.isArray(customData?.words) ? customData.words.filter(isObject) : [];
        const customCategories = Array.isArray(customData?.categories) ? customData.categories.filter(isObject) : [];
        const learnedRaw = safeRead(STORAGE_KEYS.vocabularyLearned, []);
        const learnedIds = new Set(Array.isArray(learnedRaw) ? learnedRaw.filter((id) => typeof id === "string") : []);
        const schedule = safeRead(STORAGE_KEYS.vocabularySrs, {});
        const reviewSchedule = isObject(schedule) ? schedule : {};

        const wordMap = new Map();
        [...baseWords, ...customWords].forEach((word) => {
            if (isObject(word) && typeof word.id === "string") wordMap.set(word.id, word);
        });
        const words = [...wordMap.values()];
        const wordIds = new Set(words.map((word) => word.id));
        const learnedCount = [...learnedIds].filter((id) => wordIds.has(id)).length;
        const now = Date.now();
        let dueCount = 0;
        let upcomingCount = 0;
        let newCount = 0;

        words.forEach((word) => {
            const record = reviewSchedule[word.id];
            if (!isObject(record) || !Number.isFinite(Number(record.dueAt))) {
                newCount += 1;
            } else if (Number(record.dueAt) <= now) {
                dueCount += 1;
            } else {
                upcomingCount += 1;
            }
        });

        const categories = new Map();
        [...baseCategories, ...customCategories].forEach((category) => {
            if (isObject(category) && typeof category.id === "string") {
                categories.set(category.id, { id: category.id, name: String(category.name || category.id) });
            }
        });
        const topicStats = [...categories.values()].map((category) => {
            const topicWords = words.filter((word) => word.category === category.id);
            const topicLearned = topicWords.filter((word) => learnedIds.has(word.id)).length;
            return {
                ...category,
                total: topicWords.length,
                learned: topicLearned,
                percent: topicWords.length ? Math.round(topicLearned / topicWords.length * 100) : 0
            };
        }).filter((category) => category.total > 0);

        const reviewEvents = words.flatMap((word) => {
            const record = reviewSchedule[word.id];
            const timestamp = parseTimestamp(record?.lastReviewedAt);
            if (!timestamp) return [];
            return [{
                type: "vocabulary",
                timestamp,
                title: `Reviewed “${word.term || word.id}”`,
                detail: word.meaning || "Vocabulary review",
                icon: "📖"
            }];
        });

        return {
            total: words.length,
            learned: learnedCount,
            percent: words.length ? Math.round(learnedCount / words.length * 100) : 0,
            due: dueCount,
            upcoming: upcomingCount,
            newWords: newCount,
            topics: topicStats,
            reviewEvents,
            available: Boolean(vocabularyData)
        };
    }

    function getGrammarStats() {
        const topics = Array.isArray(grammarData?.topics) ? grammarData.topics : [];
        const saved = safeRead(STORAGE_KEYS.grammar, {});
        const progress = isObject(saved) ? saved : {};
        const stats = isObject(progress.stats) ? progress.stats : {};
        const validTopicIds = new Set(topics.filter(isObject).map((topic) => topic.id).filter((id) => typeof id === "string"));
        const completed = Array.isArray(progress.completedTopics)
            ? [...new Set(progress.completedTopics.filter((id) => validTopicIds.has(id)))].length
            : 0;
        const quizResults = isObject(progress.quizResults) ? progress.quizResults : {};
        const mistakesByTopic = isObject(progress.incorrectAnswers) ? progress.incorrectAnswers : {};
        const totalAnswered = asNonNegativeNumber(stats.totalAnswered);
        const correctAnswers = Math.min(totalAnswered, asNonNegativeNumber(stats.correctAnswers));
        const accuracy = totalAnswered ? Math.round(correctAnswers / totalAnswered * 100) : 0;
        const practiceSessions = asNonNegativeNumber(stats.practiceSessions) || Object.values(quizResults)
            .filter(isObject)
            .reduce((sum, result) => sum + asNonNegativeNumber(result.attempts), 0);
        const reviewSessions = asNonNegativeNumber(stats.reviewSessions);
        const reviewCount = Object.entries(mistakesByTopic)
            .filter(([topicId]) => validTopicIds.has(topicId))
            .reduce((sum, [, bucket]) => sum + (isObject(bucket) ? Object.keys(bucket).length : 0), 0);

        const topicStats = topics.filter(isObject).map((topic) => {
            const result = isObject(quizResults[topic.id]) ? quizResults[topic.id] : {};
            const mistakeBucket = isObject(mistakesByTopic[topic.id]) ? mistakesByTopic[topic.id] : {};
            const attempts = asNonNegativeNumber(result.attempts);
            const bestScore = Math.max(0, Math.min(100, asNonNegativeNumber(result.bestScore)));
            return {
                id: topic.id,
                title: topic.title || topic.id,
                completed: Array.isArray(progress.completedTopics) && progress.completedTopics.includes(topic.id),
                attempts,
                bestScore,
                mistakes: Object.keys(mistakeBucket).length,
                lastCompletedAt: parseTimestamp(result.lastCompletedAt)
            };
        });

        const activityEvents = topicStats.flatMap((topic) => topic.lastCompletedAt
            ? [{
                type: "grammar",
                timestamp: topic.lastCompletedAt,
                title: `Practiced ${topic.title}`,
                detail: `${topic.bestScore}% best score · ${topic.attempts} attempt${topic.attempts === 1 ? "" : "s"}`,
                icon: "✍️"
            }]
            : []);

        return {
            totalTopics: topics.length,
            completed,
            percent: topics.length ? Math.round(completed / topics.length * 100) : 0,
            practiceSessions,
            reviewSessions,
            totalAnswered,
            correctAnswers,
            accuracy,
            reviewCount,
            topics: topicStats,
            activityEvents,
            available: Boolean(grammarData)
        };
    }

    function getGameStats() {
        const saved = safeRead(STORAGE_KEYS.wordRush, {});
        const game = isObject(saved) ? saved : {};
        const gamesPlayed = asNonNegativeNumber(game.gamesPlayed);
        const totalAnswered = asNonNegativeNumber(game.totalAnswered);
        const totalCorrect = Math.min(totalAnswered, asNonNegativeNumber(game.totalCorrect));
        const lastPlayedAt = parseTimestamp(game.lastPlayedAt);
        const accuracy = totalAnswered ? Math.round(totalCorrect / totalAnswered * 100) : 0;

        return {
            gamesPlayed,
            bestScore: asNonNegativeNumber(game.bestScore),
            bestStreak: asNonNegativeNumber(game.bestStreak),
            totalScore: asNonNegativeNumber(game.totalScore),
            totalCorrect,
            totalAnswered,
            accuracy,
            lastScore: asNonNegativeNumber(game.lastScore),
            lastPlayedAt,
            activityEvents: lastPlayedAt ? [{
                type: "game",
                timestamp: lastPlayedAt,
                title: "Played Word Rush",
                detail: `Last round: ${formatNumber(game.lastScore)} points`,
                icon: "⚡"
            }] : []
        };
    }

    function renderVocabulary(stats) {
        setText(elements.overviewVocab, `${formatNumber(stats.learned)} / ${formatNumber(stats.total)}`);
        setText(elements.overviewVocabHint, stats.available ? `${stats.percent}% of your collection marked learned` : "Vocabulary data unavailable");
        setText(elements.vocabLearned, formatNumber(stats.learned));
        setText(elements.vocabTotal, formatNumber(stats.total));
        setText(elements.vocabPercent, formatPercent(stats.percent));
        setProgressBar(elements.vocabProgressTrack, elements.vocabProgressFill, stats.percent);
        setText(elements.vocabDue, formatNumber(stats.due));
        setText(elements.vocabUpcoming, formatNumber(stats.upcoming));
        setText(elements.vocabNew, formatNumber(stats.newWords));

        if (!elements.vocabTopics) return;
        if (!stats.topics.length) {
            elements.vocabTopics.innerHTML = '<p class="empty-inline">No vocabulary topics found. Add a topic in Vocabulary to get started.</p>';
            return;
        }

        elements.vocabTopics.innerHTML = stats.topics.map((topic) => `
            <div class="topic-progress-row">
                <div class="topic-progress-row__main">
                    <span class="topic-progress-row__name">${escapeHTML(topic.name)}</span>
                    <span class="topic-progress-row__meta">${formatNumber(topic.learned)} of ${formatNumber(topic.total)} words marked learned</span>
                </div>
                <span class="topic-progress-row__value">${formatPercent(topic.percent)}</span>
            </div>
        `).join("");
    }

    function renderGrammar(stats) {
        setText(elements.overviewGrammar, `${formatNumber(stats.completed)} / ${formatNumber(stats.totalTopics)}`);
        setText(elements.overviewGrammarHint, stats.available ? `${stats.percent}% of topics completed` : "Grammar data unavailable");
        setText(elements.grammarCompleted, formatNumber(stats.completed));
        setText(elements.grammarTotalTopics, formatNumber(stats.totalTopics));
        setText(elements.grammarPercent, formatPercent(stats.percent));
        setProgressBar(elements.grammarProgressTrack, elements.grammarProgressFill, stats.percent);
        setText(elements.grammarSessions, formatNumber(stats.practiceSessions));
        setText(elements.grammarAccuracy, stats.totalAnswered ? formatPercent(stats.accuracy) : "—");
        setText(elements.grammarReviewCount, formatNumber(stats.reviewCount));

        if (!elements.grammarTopics) return;
        if (!stats.topics.length) {
            elements.grammarTopics.innerHTML = '<p class="empty-inline">Grammar lesson data is not available.</p>';
            return;
        }

        elements.grammarTopics.innerHTML = stats.topics.map((topic) => {
            const status = topic.completed ? "Completed" : topic.attempts ? "In progress" : "Not started";
            const detail = topic.attempts
                ? `${topic.attempts} practice attempt${topic.attempts === 1 ? "" : "s"} · ${topic.mistakes} to review`
                : `${status} · ${topic.mistakes} to review`;
            const value = topic.attempts ? `${topic.bestScore}% best` : status;
            return `
                <div class="topic-progress-row">
                    <div class="topic-progress-row__main">
                        <span class="topic-progress-row__name">${escapeHTML(topic.title)}</span>
                        <span class="topic-progress-row__meta">${escapeHTML(detail)}</span>
                    </div>
                    <span class="topic-progress-row__value">${escapeHTML(value)}</span>
                </div>
            `;
        }).join("");
    }

    function renderGame(stats) {
        setText(elements.overviewGames, formatNumber(stats.gamesPlayed));
        setText(elements.overviewGamesHint, stats.gamesPlayed ? "Word Rush rounds completed" : "No rounds played yet");
        setText(elements.overviewBestScore, formatNumber(stats.bestScore));
        setText(elements.gameBestScore, formatNumber(stats.bestScore));
        setText(elements.gamePlayed, formatNumber(stats.gamesPlayed));
        setText(elements.gameBestCombo, formatNumber(stats.bestStreak));
        setText(elements.gameAccuracy, stats.totalAnswered ? formatPercent(stats.accuracy) : "—");
        setText(elements.gameTotalScore, formatNumber(stats.totalScore));
        setText(elements.gameLastPlayed, stats.lastPlayedAt
            ? `Last played ${formatDate(stats.lastPlayedAt)}`
            : "No Word Rush games recorded yet.");
    }

    function renderRecentActivity(vocabularyStats, grammarStats, gameStats) {
        const events = [
            ...vocabularyStats.reviewEvents,
            ...grammarStats.activityEvents,
            ...gameStats.activityEvents
        ]
            .filter((event) => Number.isFinite(event.timestamp))
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 7);

        if (!elements.recentActivity) return;
        if (!events.length) {
            elements.recentActivity.innerHTML = `
                <div class="activity-empty">
                    <span aria-hidden="true">🌱</span>
                    <p>Your learning activity will appear here once you start studying.</p>
                </div>
            `;
            return;
        }

        elements.recentActivity.innerHTML = events.map((event) => `
            <article class="activity-item">
                <span class="activity-item__icon" aria-hidden="true">${event.icon}</span>
                <div class="activity-item__copy">
                    <span class="activity-item__title">${escapeHTML(event.title)}</span>
                    <span class="activity-item__detail">${escapeHTML(event.detail)}</span>
                </div>
                <time class="activity-item__date" datetime="${new Date(event.timestamp).toISOString()}">${escapeHTML(formatRelativeDate(event.timestamp))}</time>
            </article>
        `).join("");
    }

    async function refreshDashboard() {
        if (elements.refreshButton) elements.refreshButton.disabled = true;
        try {
            if (!vocabularyData || !grammarData) await loadStaticData();
            const vocabularyStats = getVocabularyStats();
            const grammarStats = getGrammarStats();
            const gameStats = getGameStats();

            renderVocabulary(vocabularyStats);
            renderGrammar(grammarStats);
            renderGame(gameStats);
            renderRecentActivity(vocabularyStats, grammarStats, gameStats);

            const unavailable = [
                !vocabularyStats.available ? "Vocabulary" : null,
                !grammarStats.available ? "Grammar" : null
            ].filter(Boolean);

            setText(elements.status, unavailable.length
                ? `${unavailable.join(" and ")} data could not be loaded. Other saved progress is still shown where available.`
                : "Progress updated from the data saved in this browser.");
        } catch (error) {
            console.error("Could not render My Progress:", error);
            setText(elements.status, "Something went wrong while reading progress. Your saved learning data has not been changed.");
        } finally {
            if (elements.refreshButton) elements.refreshButton.disabled = false;
        }
    }

    function initialize() {
        initializeTheme();
        elements.refreshButton?.addEventListener("click", refreshDashboard);
        window.addEventListener("storage", (event) => {
            if (Object.values(STORAGE_KEYS).includes(event.key)) refreshDashboard();
        });
        window.addEventListener("focus", refreshDashboard);
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") refreshDashboard();
        });
        refreshDashboard();
    }

    initialize();
})();
