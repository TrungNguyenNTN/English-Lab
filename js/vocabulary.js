// ========================================
// ENGLISH LAB - VOCABULARY MODULE
// ========================================

const VOCABULARY_DATA_URL = "../data/vocabulary.json";
const VOCABULARY_STORAGE_KEY = "english-lab-vocabulary-learned-v1";
const VOCABULARY_CUSTOM_KEY = "english-lab-vocabulary-custom-v1";
const VOCABULARY_SRS_KEY = "english-lab-vocabulary-srs-v1";

const vocabGrid = document.querySelector("#vocab-grid");
const searchInput = document.querySelector("#vocab-search");
const categoryFilters = document.querySelector("#category-filters");
const resultsCount = document.querySelector("#results-count");
const emptyState = document.querySelector("#empty-state");
const clearSearchButton = document.querySelector("#clear-search");
const reviewToggle = document.querySelector("#review-toggle");
const randomWordButton = document.querySelector("#random-word");
const resetFiltersButton = document.querySelector("#reset-filters");
const addTopicButton = document.querySelector("#add-topic-button");
const addWordButton = document.querySelector("#add-word-button");
const pronunciationAccent = document.querySelector("#pronunciation-accent");
const liveStatus = document.querySelector("#vocab-live-status");

const studyDueCount = document.querySelector("#study-due-count");
const studyDueDescription = document.querySelector("#study-due-description");
const dueButtonCount = document.querySelector("#due-button-count");
const startDueStudyButton = document.querySelector("#start-due-study");
const startAllStudyButton = document.querySelector("#start-all-study");
const studyModeSelect = document.querySelector("#study-mode");
const studyDialog = document.querySelector("#study-dialog");
const studySessionTitle = document.querySelector("#study-session-title");
const studySessionSubtitle = document.querySelector("#study-session-subtitle");
const studySessionCount = document.querySelector("#study-session-count");
const studySessionModeLabel = document.querySelector("#study-session-mode-label");
const studySessionProgress = document.querySelector("#study-session-progress");
const studySessionProgressFill = document.querySelector("#study-session-progress-fill");
const studyQuestionPanel = document.querySelector("#study-question-panel");
const studyPromptLabel = document.querySelector("#study-prompt-label");
const studyPrompt = document.querySelector("#study-prompt");
const studyPromptMeta = document.querySelector("#study-prompt-meta");
const studyListenButton = document.querySelector("#study-listen-button");
const studyOptions = document.querySelector("#study-options");
const studyAnswerPanel = document.querySelector("#study-answer-panel");
const studyAnswerLabel = document.querySelector("#study-answer-label");
const studyAnswerText = document.querySelector("#study-answer-text");
const studyRevealButton = document.querySelector("#study-reveal-button");
const studyRatingPanel = document.querySelector("#study-rating-panel");
const studyCompletePanel = document.querySelector("#study-complete");
const studyCompleteSummary = document.querySelector("#study-complete-summary");

const learnedCountElement = document.querySelector("#learned-count");
const totalCountElement = document.querySelector("#total-count");
const progressFill = document.querySelector("#progress-fill");
const progressTrack = document.querySelector("#progress-track");
const progressMessage = document.querySelector("#progress-message");

const topicDialog = document.querySelector("#topic-dialog");
const topicForm = document.querySelector("#topic-form");
const topicNameInput = document.querySelector("#topic-name");
const topicFormError = document.querySelector("#topic-form-error");

const wordDialog = document.querySelector("#word-dialog");
const wordForm = document.querySelector("#word-form");
const wordDialogTitle = document.querySelector("#word-dialog-title");
const wordIdInput = document.querySelector("#word-id");
const wordTermInput = document.querySelector("#word-term");
const wordTypeInput = document.querySelector("#word-type");
const wordCategoryInput = document.querySelector("#word-category");
const wordMeaningInput = document.querySelector("#word-meaning");
const wordPronunciationInput = document.querySelector("#word-pronunciation");
const wordFormError = document.querySelector("#word-form-error");
const saveWordButton = document.querySelector("#save-word-button");

let baseVocabulary = [];
let baseCategories = [];
let vocabulary = [];
let categories = [];
let activeCategory = "all";
let searchTerm = "";
let reviewUnlearnedOnly = false;
let learnedWordIds = loadLearnedWords();
let customData = loadCustomData();
let reviewSchedule = loadReviewSchedule();
let studySession = null;

function loadLearnedWords() {
    try {
        const saved = localStorage.getItem(VOCABULARY_STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : [];
        return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []);
    } catch (error) {
        console.warn("Could not read vocabulary progress:", error);
        return new Set();
    }
}

function saveLearnedWords() {
    try {
        localStorage.setItem(VOCABULARY_STORAGE_KEY, JSON.stringify([...learnedWordIds]));
    } catch (error) {
        console.error("Could not save vocabulary progress:", error);
        setLiveStatus("Progress could not be saved in this browser.");
    }
}

function loadCustomData() {
    try {
        const saved = localStorage.getItem(VOCABULARY_CUSTOM_KEY);
        const parsed = saved ? JSON.parse(saved) : {};

        return {
            categories: Array.isArray(parsed.categories) ? parsed.categories : [],
            words: Array.isArray(parsed.words) ? parsed.words : []
        };
    } catch (error) {
        console.warn("Could not read your custom vocabulary:", error);
        return { categories: [], words: [] };
    }
}

function saveCustomData() {
    try {
        localStorage.setItem(VOCABULARY_CUSTOM_KEY, JSON.stringify(customData));
        return true;
    } catch (error) {
        console.error("Could not save custom vocabulary:", error);
        setLiveStatus("Your changes could not be saved. Check browser storage settings.");
        return false;
    }
}


function loadReviewSchedule() {
    try {
        const saved = localStorage.getItem(VOCABULARY_SRS_KEY);
        const parsed = saved ? JSON.parse(saved) : {};
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

        return Object.fromEntries(
            Object.entries(parsed).filter(([, record]) =>
                record && Number.isFinite(record.dueAt) &&
                Number.isFinite(record.repetitions) &&
                Number.isFinite(record.intervalDays) &&
                Number.isFinite(record.easeFactor)
            )
        );
    } catch (error) {
        console.warn("Could not read spaced-review schedule:", error);
        return {};
    }
}

function saveReviewSchedule() {
    try {
        localStorage.setItem(VOCABULARY_SRS_KEY, JSON.stringify(reviewSchedule));
        return true;
    } catch (error) {
        console.error("Could not save spaced-review schedule:", error);
        setLiveStatus("Your review schedule could not be saved in this browser.");
        return false;
    }
}

function getReviewRecord(wordId) {
    return reviewSchedule[wordId] || null;
}

function isWordDue(word, now = Date.now()) {
    const record = getReviewRecord(word.id);
    return !record || record.dueAt <= now;
}

function getWordsForCurrentTopic() {
    return activeCategory === "all"
        ? [...vocabulary]
        : vocabulary.filter((word) => word.category === activeCategory);
}

function getDueWords(words = getWordsForCurrentTopic()) {
    const now = Date.now();
    return words.filter((word) => isWordDue(word, now));
}

function getReviewStatus(word) {
    const record = getReviewRecord(word.id);
    if (!record) return "New · ready to study";

    const remaining = record.dueAt - Date.now();
    if (remaining <= 0) return "Due for review";
    if (remaining < 60 * 60 * 1000) {
        const minutes = Math.max(1, Math.ceil(remaining / (60 * 1000)));
        return `Due in ${minutes} min`;
    }
    if (remaining < 24 * 60 * 60 * 1000) {
        const hours = Math.max(1, Math.ceil(remaining / (60 * 60 * 1000)));
        return `Due in ${hours} hr`;
    }
    const days = Math.max(1, Math.ceil(remaining / (24 * 60 * 60 * 1000)));
    return `Due in ${days} day${days === 1 ? "" : "s"}`;
}

function renderStudySummary() {
    const topicWords = getWordsForCurrentTopic();
    const dueCount = getDueWords(topicWords).length;
    const isAllTopics = activeCategory === "all";

    studyDueCount.textContent = String(dueCount);
    studyDueDescription.textContent = isAllTopics
        ? "words are ready for review across your collection."
        : `words are ready for review in “${getCategoryName(activeCategory)}”.`;
    dueButtonCount.textContent = `(${dueCount})`;
    startDueStudyButton.disabled = dueCount === 0;
    startDueStudyButton.title = dueCount === 0
        ? "There are no words due in this topic. Try practicing all words."
        : "Start a spaced-review session with words that are due.";
}

function scheduleWordReview(wordId, rating) {
    const now = Date.now();
    const previous = getReviewRecord(wordId) || {
        repetitions: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        lapses: 0
    };

    let repetitions = previous.repetitions;
    let intervalDays = previous.intervalDays;
    let easeFactor = previous.easeFactor;
    let dueAt;
    let lapses = previous.lapses || 0;

    if (rating === "again") {
        repetitions = 0;
        intervalDays = 0;
        easeFactor = Math.max(1.3, easeFactor - 0.2);
        lapses += 1;
        dueAt = now + 10 * 60 * 1000;
    } else if (rating === "hard") {
        intervalDays = repetitions === 0
            ? 1
            : Math.max(1, Math.ceil(intervalDays * 1.2));
        repetitions += 1;
        easeFactor = Math.max(1.3, easeFactor - 0.15);
        dueAt = now + intervalDays * 24 * 60 * 60 * 1000;
    } else if (rating === "good") {
        if (repetitions === 0) intervalDays = 1;
        else if (repetitions === 1) intervalDays = 6;
        else intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
        repetitions += 1;
        dueAt = now + intervalDays * 24 * 60 * 60 * 1000;
    } else if (rating === "easy") {
        if (repetitions === 0) intervalDays = 4;
        else if (repetitions === 1) intervalDays = 7;
        else intervalDays = Math.max(1, Math.round(intervalDays * easeFactor * 1.3));
        repetitions += 1;
        easeFactor = Math.min(3.0, easeFactor + 0.15);
        dueAt = now + intervalDays * 24 * 60 * 60 * 1000;
    } else {
        return false;
    }

    const previousRecord = reviewSchedule[wordId] ? { ...reviewSchedule[wordId] } : null;

    reviewSchedule[wordId] = {
        repetitions,
        intervalDays,
        easeFactor: Number(easeFactor.toFixed(2)),
        lapses,
        dueAt,
        lastReviewedAt: now,
        lastRating: rating
    };

    if (saveReviewSchedule()) return true;

    // Roll back the in-memory change if browser storage is unavailable or full.
    if (previousRecord) reviewSchedule[wordId] = previousRecord;
    else delete reviewSchedule[wordId];
    return false;
}

function setLiveStatus(message) {
    liveStatus.textContent = message;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };
        return entities[character];
    });
}

function makeId(prefix, label) {
    const slug = String(label)
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 36) || "item";

    const randomPart = Math.random().toString(36).slice(2, 8);
    return `${prefix}-${slug}-${Date.now()}-${randomPart}`;
}

function rebuildCollections() {
    const validCustomCategories = customData.categories.filter((category) =>
        category && typeof category.id === "string" && typeof category.name === "string"
    );
    const validCustomWords = customData.words.filter((word) =>
        word && typeof word.id === "string" && typeof word.term === "string" &&
        typeof word.meaning === "string" && typeof word.category === "string"
    );

    customData.categories = validCustomCategories;
    customData.words = validCustomWords;

    categories = [...baseCategories, ...customData.categories];

    const customWordIds = new Set(customData.words.map((word) => word.id));
    vocabulary = [
        ...baseVocabulary.map((word) => ({ ...word, isCustom: false })),
        ...customData.words.map((word) => ({ ...word, isCustom: customWordIds.has(word.id) }))
    ];
}

function getCategoryName(categoryId) {
    const category = categories.find((item) => item.id === categoryId);
    return category ? category.name : "Vocabulary";
}

function getFilteredWords() {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase();

    return vocabulary.filter((word) => {
        const matchesCategory = activeCategory === "all" || word.category === activeCategory;
        const searchableText = [word.term, word.meaning, word.type, word.pronunciation || ""]
            .join(" ")
            .toLocaleLowerCase();
        const matchesSearch = !normalizedSearch || searchableText.includes(normalizedSearch);
        const matchesReview = !reviewUnlearnedOnly || !learnedWordIds.has(word.id);

        return matchesCategory && matchesSearch && matchesReview;
    });
}

function renderCategories() {
    const categoryButtons = [
        { id: "all", name: "All words" },
        ...categories
    ];

    categoryFilters.innerHTML = categoryButtons.map((category) => {
        const isActive = category.id === activeCategory;
        const isCustom = category.id !== "all" && customData.categories.some((item) => item.id === category.id);

        return `
            <button
                class="vocab-category-button${isActive ? " is-active" : ""}${isCustom ? " is-custom" : ""}"
                type="button"
                data-category="${escapeHTML(category.id)}"
                aria-pressed="${isActive}"
                title="${isCustom ? "Your custom topic" : category.name}"
            >
                ${escapeHTML(category.name)}${isCustom ? " <span aria-hidden=\"true\">·</span>" : ""}
            </button>
        `;
    }).join("");
}

function renderWordCategoryOptions(selectedCategory = "") {
    wordCategoryInput.innerHTML = categories.map((category) => `
        <option value="${escapeHTML(category.id)}" ${category.id === selectedCategory ? "selected" : ""}>
            ${escapeHTML(category.name)}
        </option>
    `).join("");
}

function renderProgress() {
    const total = vocabulary.length;
    const learned = vocabulary.filter((word) => learnedWordIds.has(word.id)).length;
    const percentage = total === 0 ? 0 : Math.round((learned / total) * 100);

    learnedCountElement.textContent = String(learned);
    totalCountElement.textContent = String(total);
    progressFill.style.width = `${percentage}%`;
    progressTrack.setAttribute("aria-valuenow", String(percentage));

    if (learned === 0) {
        progressMessage.textContent = "Every new word is a step forward.";
    } else if (learned === total) {
        progressMessage.textContent = "Excellent! You have learned every item in this collection.";
    } else {
        progressMessage.textContent = `You have learned ${percentage}% of this collection. Keep going!`;
    }
}

function createWordCard(word, index) {
    const isLearned = learnedWordIds.has(word.id);
    const safeId = escapeHTML(word.id);
    const safeTerm = escapeHTML(word.term);
    const safeType = escapeHTML(word.type);
    const safeMeaning = escapeHTML(word.meaning);
    const safeCategory = escapeHTML(getCategoryName(word.category));
    const pronunciation = word.pronunciation
        ? `<span class="vocab-card__pronunciation">${escapeHTML(word.pronunciation)}</span>`
        : `<span class="vocab-card__pronunciation vocab-card__pronunciation--hint">Use the speaker to listen</span>`;

    const customManagement = word.isCustom ? `
        <div class="vocab-card__manage">
            <button class="vocab-card__text-action" type="button" data-action="edit-word">Edit</button>
            <button class="vocab-card__text-action vocab-card__text-action--danger" type="button" data-action="delete-word">Delete</button>
        </div>
    ` : "";

    return `
        <article class="vocab-card${isLearned ? " is-learned" : ""}" data-word-id="${safeId}">
            <button
                class="vocab-card__flip"
                type="button"
                data-action="flip"
                aria-expanded="false"
                aria-label="Reveal meaning of ${safeTerm}"
            >
                <span class="vocab-card__inner">
                    <span class="vocab-card__face vocab-card__front">
                        <span class="vocab-card__topline">
                            <span class="vocab-type">${safeType}</span>
                            <span class="vocab-card__number">${String(index + 1).padStart(2, "0")}</span>
                        </span>
                        <span class="vocab-card__term">${safeTerm}</span>
                        ${pronunciation}
                        <span class="vocab-card__hint">Tap to reveal meaning <span aria-hidden="true">↗</span></span>
                    </span>
                    <span class="vocab-card__face vocab-card__back">
                        <span class="vocab-card__back-label">MEANING</span>
                        <span class="vocab-card__meaning">${safeMeaning}</span>
                        ${word.pronunciation ? `<span class="vocab-card__pronunciation">${escapeHTML(word.pronunciation)}</span>` : ""}
                        <span class="vocab-card__hint">Tap to see the word again <span aria-hidden="true">↻</span></span>
                    </span>
                </span>
            </button>

            <div class="vocab-card__footer">
                <span class="vocab-card__category">${safeCategory}</span>
                <div class="vocab-card__controls">
                    <button
                        class="vocab-speak-button"
                        type="button"
                        data-action="speak"
                        aria-label="Listen to ${safeTerm}"
                        title="Listen to pronunciation"
                    >
                        <span aria-hidden="true">🔊</span>
                    </button>
                    <button
                        class="vocab-learned-button"
                        type="button"
                        data-action="toggle-learned"
                        aria-pressed="${isLearned}"
                        aria-label="${isLearned ? "Mark" : "Mark"} ${safeTerm} ${isLearned ? "as not learned" : "as learned"}"
                    >
                        <span aria-hidden="true">${isLearned ? "✓" : "+"}</span>
                        ${isLearned ? "Learned" : "Mark learned"}
                    </button>
                </div>
            </div>
            <div class="vocab-card__review-status${isWordDue(word) ? " is-due" : ""}">
                <span aria-hidden="true">${isWordDue(word) ? "↻" : "◷"}</span>
                ${escapeHTML(getReviewStatus(word))}
            </div>
            ${customManagement}
        </article>
    `;
}

function renderVocabulary() {
    const filteredWords = getFilteredWords();

    resultsCount.textContent = `Showing ${filteredWords.length} of ${vocabulary.length} items`;
    clearSearchButton.hidden = searchTerm.length === 0;
    reviewToggle.classList.toggle("is-active", reviewUnlearnedOnly);
    reviewToggle.setAttribute("aria-pressed", String(reviewUnlearnedOnly));

    vocabGrid.innerHTML = filteredWords
        .map((word, index) => createWordCard(word, index))
        .join("");

    emptyState.hidden = filteredWords.length !== 0;
    vocabGrid.hidden = filteredWords.length === 0;

    renderProgress();
    renderStudySummary();
}

function updateView() {
    renderCategories();
    renderVocabulary();
}

function showDialog(dialog) {
    if (typeof dialog.showModal === "function") {
        dialog.showModal();
    } else {
        dialog.setAttribute("open", "");
    }
}

function closeDialog(dialog) {
    if (typeof dialog.close === "function") {
        dialog.close();
    } else {
        dialog.removeAttribute("open");
    }
}

function openTopicDialog() {
    topicForm.reset();
    topicFormError.textContent = "";
    showDialog(topicDialog);
    topicNameInput.focus();
}

function openWordDialog(categoryId = activeCategory, word = null) {
    wordForm.reset();
    wordFormError.textContent = "";
    wordIdInput.value = word ? word.id : "";
    wordDialogTitle.textContent = word ? "Edit your word" : "Add a new word";
    saveWordButton.textContent = word ? "Save changes" : "Save word";

    const selectedCategory = categoryId !== "all" ? categoryId : (categories[0]?.id || "");
    renderWordCategoryOptions(word ? word.category : selectedCategory);

    if (word) {
        wordTermInput.value = word.term;
        wordTypeInput.value = word.type;
        wordMeaningInput.value = word.meaning;
        wordPronunciationInput.value = word.pronunciation || "";
    }

    showDialog(wordDialog);
    wordTermInput.focus();
}

function addTopic(name) {
    const normalizedName = name.trim();

    if (!normalizedName) {
        topicFormError.textContent = "Enter a topic name.";
        return;
    }

    const duplicate = categories.some((category) =>
        category.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase()
    );

    if (duplicate) {
        topicFormError.textContent = "A topic with this name already exists.";
        return;
    }

    const newCategory = {
        id: makeId("custom-topic", normalizedName),
        name: normalizedName
    };

    customData.categories.push(newCategory);

    if (!saveCustomData()) {
        customData.categories.pop();
        return;
    }

    rebuildCollections();
    activeCategory = newCategory.id;
    searchTerm = "";
    searchInput.value = "";
    reviewUnlearnedOnly = false;
    updateView();
    closeDialog(topicDialog);
    setLiveStatus(`Topic “${normalizedName}” created. Add your first word to it.`);
    openWordDialog(newCategory.id);
}

function saveWord(formData) {
    const term = formData.get("term").trim();
    const type = formData.get("type").trim();
    const meaning = formData.get("meaning").trim();
    const pronunciation = formData.get("pronunciation").trim();
    const category = formData.get("category");
    const editingId = wordIdInput.value;

    if (!term || !meaning || !type || !categories.some((item) => item.id === category)) {
        wordFormError.textContent = "Complete the word, part of speech, meaning and topic fields.";
        return;
    }

    const duplicate = vocabulary.some((word) =>
        word.id !== editingId &&
        word.term.toLocaleLowerCase() === term.toLocaleLowerCase() &&
        word.category === category
    );

    if (duplicate) {
        wordFormError.textContent = "This word already exists in the selected topic.";
        return;
    }

    let rollback;

    if (editingId) {
        const existingWord = customData.words.find((word) => word.id === editingId);
        if (!existingWord) {
            wordFormError.textContent = "This custom word could not be found.";
            return;
        }

        rollback = { ...existingWord };
        Object.assign(existingWord, { term, type, meaning, pronunciation, category });
    } else {
        const newWord = {
            id: makeId("custom-word", term),
            term,
            type,
            meaning,
            pronunciation,
            category
        };
        customData.words.push(newWord);
        rollback = newWord.id;
    }

    if (!saveCustomData()) {
        if (editingId) {
            const existingWord = customData.words.find((word) => word.id === editingId);
            if (existingWord) Object.assign(existingWord, rollback);
        } else {
            customData.words = customData.words.filter((word) => word.id !== rollback);
        }
        return;
    }

    rebuildCollections();
    activeCategory = category;
    searchTerm = "";
    searchInput.value = "";
    reviewUnlearnedOnly = false;
    updateView();
    closeDialog(wordDialog);
    setLiveStatus(editingId ? `“${term}” updated.` : `“${term}” added to your vocabulary.`);
}

function speakWord(word) {
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        setLiveStatus("Speech playback is not available in this browser. Try a recent version of Chrome or Edge.");
        return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(word.term);
    const language = pronunciationAccent.value || "en-US";
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find((voice) => voice.lang.toLowerCase() === language.toLowerCase())
        || voices.find((voice) => voice.lang.toLowerCase().startsWith(language.slice(0, 2).toLowerCase()));

    utterance.lang = language;
    utterance.rate = 0.88;
    if (matchingVoice) utterance.voice = matchingVoice;

    utterance.onstart = () => setLiveStatus(`Playing pronunciation: ${word.term}`);
    utterance.onend = () => setLiveStatus(`Finished: ${word.term}`);
    utterance.onerror = () => setLiveStatus("The browser could not play this pronunciation. Check that an English voice is available.");

    window.speechSynthesis.speak(utterance);
}

function deleteCustomWord(wordId) {
    const word = customData.words.find((item) => item.id === wordId);
    if (!word) return;

    const confirmed = window.confirm(`Delete “${word.term}” from your custom vocabulary?`);
    if (!confirmed) return;

    const previousWords = [...customData.words];
    customData.words = customData.words.filter((item) => item.id !== wordId);

    if (!saveCustomData()) {
        customData.words = previousWords;
        return;
    }

    learnedWordIds.delete(wordId);
    saveLearnedWords();
    delete reviewSchedule[wordId];
    saveReviewSchedule();
    rebuildCollections();
    updateView();
    setLiveStatus(`“${word.term}” deleted from your vocabulary.`);
}



// ========================================
// SPACED REVIEW + STUDY MODES
// ========================================

const STUDY_MODE_NAMES = {
    flashcards: "Flashcards · English to Vietnamese",
    reverse: "Reverse recall · Vietnamese to English",
    quiz: "Multiple choice",
    listening: "Listening quiz"
};

function shuffleArray(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
    }
    return result;
}

function getStudyChoices(correctWord) {
    const alternatives = vocabulary.filter((word) =>
        word.id !== correctWord.id &&
        word.term.toLocaleLowerCase() !== correctWord.term.toLocaleLowerCase()
    );
    const distractors = shuffleArray(alternatives).slice(0, 3);
    return shuffleArray([correctWord, ...distractors]);
}

function setStudyAnswer(label, text) {
    studyAnswerLabel.textContent = label;
    studyAnswerText.textContent = text;
    studyAnswerPanel.hidden = false;
    studyRatingPanel.hidden = false;
    studyRevealButton.hidden = true;
}

function updateStudyProgress() {
    if (!studySession) return;
    const total = studySession.queue.length;
    const current = Math.min(studySession.index + 1, total);
    const percentage = total ? Math.round((studySession.index / total) * 100) : 0;

    studySessionCount.textContent = `${current} / ${total}`;
    studySessionProgress.setAttribute("aria-valuenow", String(percentage));
    studySessionProgressFill.style.width = `${percentage}%`;
}

function renderStudyCard() {
    if (!studySession) return;

    if (studySession.index >= studySession.queue.length) {
        completeStudySession();
        return;
    }

    const wordId = studySession.queue[studySession.index];
    const word = vocabulary.find((item) => item.id === wordId);
    if (!word) {
        studySession.index += 1;
        renderStudyCard();
        return;
    }

    studySession.currentWordId = word.id;
    studySession.currentWasCorrect = null;
    updateStudyProgress();

    const mode = studySession.mode;
    studySessionModeLabel.textContent = STUDY_MODE_NAMES[mode];
    studyPromptMeta.textContent = "";
    studyOptions.innerHTML = "";
    studyOptions.hidden = true;
    studyAnswerPanel.hidden = true;
    studyRatingPanel.hidden = true;
    studyRevealButton.hidden = true;
    studyListenButton.hidden = true;

    if (mode === "flashcards") {
        studyPromptLabel.textContent = "ENGLISH WORD";
        studyPrompt.textContent = word.term;
        studyPromptMeta.textContent = `${word.type || "Vocabulary"}${word.pronunciation ? ` · ${word.pronunciation}` : ""}`;
        studyRevealButton.textContent = "Reveal Vietnamese meaning";
        studyRevealButton.hidden = false;
    } else if (mode === "reverse") {
        studyPromptLabel.textContent = "VIETNAMESE MEANING";
        studyPrompt.textContent = word.meaning;
        studyPromptMeta.textContent = "Try to remember the English word before revealing it.";
        studyRevealButton.textContent = "Reveal English word";
        studyRevealButton.hidden = false;
    } else if (mode === "quiz") {
        studyPromptLabel.textContent = "CHOOSE THE ENGLISH WORD";
        studyPrompt.textContent = word.meaning;
        studyPromptMeta.textContent = "Select the word that matches this meaning.";
        renderStudyOptions(word);
    } else if (mode === "listening") {
        studyPromptLabel.textContent = "LISTEN AND CHOOSE";
        studyPrompt.textContent = "Which English word or phrase did you hear?";
        studyPromptMeta.textContent = "Press Listen again, then choose the matching answer.";
        studyListenButton.hidden = false;
        renderStudyOptions(word);
    }

    studySessionSubtitle.textContent = `${studySession.queue.length} ${studySession.scope === "due" ? "due word(s)" : "selected word(s)"} in this session.`;
}

function renderStudyOptions(correctWord) {
    const choices = getStudyChoices(correctWord);
    studyOptions.innerHTML = choices.map((choice) => `
        <button class="study-option" type="button" data-choice-word-id="${escapeHTML(choice.id)}">
            ${escapeHTML(choice.term)}
        </button>
    `).join("");
    studyOptions.hidden = false;
}

function startStudySession(scope) {
    const mode = studyModeSelect.value;
    const sourceWords = scope === "due"
        ? getDueWords(getWordsForCurrentTopic())
        : [...vocabulary];

    if (sourceWords.length === 0) {
        setLiveStatus(scope === "due"
            ? "There are no words due in this topic. Try Practice all words."
            : "Add some vocabulary before starting a study session.");
        return;
    }

    const orderedWords = scope === "due"
        ? [...sourceWords].sort((first, second) => {
            const firstDue = getReviewRecord(first.id)?.dueAt || 0;
            const secondDue = getReviewRecord(second.id)?.dueAt || 0;
            return firstDue - secondDue;
        })
        : shuffleArray(sourceWords);

    studySession = {
        mode,
        scope,
        queue: orderedWords.map((word) => word.id),
        index: 0,
        reviewed: 0,
        remembered: 0,
        currentWordId: null,
        currentWasCorrect: null
    };

    studySessionTitle.textContent = mode === "flashcards"
        ? "Review your vocabulary"
        : "Practice your recall";
    studyQuestionPanel.hidden = false;
    studyCompletePanel.hidden = true;
    showDialog(studyDialog);
    renderStudyCard();
}

function revealStudyAnswer() {
    if (!studySession) return;
    const word = vocabulary.find((item) => item.id === studySession.currentWordId);
    if (!word) return;

    if (studySession.mode === "flashcards") {
        setStudyAnswer("VIETNAMESE MEANING", word.meaning);
    } else if (studySession.mode === "reverse") {
        setStudyAnswer("ENGLISH WORD", word.term);
    }
}

function chooseStudyOption(event) {
    const button = event.target.closest("[data-choice-word-id]");
    if (!button || !studySession || button.disabled) return;

    const word = vocabulary.find((item) => item.id === studySession.currentWordId);
    if (!word) return;

    const selectedId = button.dataset.choiceWordId;
    const isCorrect = selectedId === word.id;
    studySession.currentWasCorrect = isCorrect;

    studyOptions.querySelectorAll(".study-option").forEach((option) => {
        option.disabled = true;
        if (option.dataset.choiceWordId === word.id) {
            option.classList.add("is-correct");
        } else if (option === button && !isCorrect) {
            option.classList.add("is-wrong");
        } else {
            option.classList.add("is-muted");
        }
    });

    setStudyAnswer(
        isCorrect ? "CORRECT" : "NOT QUITE · CORRECT ANSWER",
        `${word.term} — ${word.meaning}`
    );
    setLiveStatus(isCorrect ? "Correct answer." : `The correct answer is ${word.term}.`);
}

function rateCurrentStudyWord(rating) {
    if (!studySession || !studySession.currentWordId) return;

    const saved = scheduleWordReview(studySession.currentWordId, rating);
    if (!saved) return;

    studySession.reviewed += 1;
    if (rating === "good" || rating === "easy") {
        studySession.remembered += 1;
    }

    studySession.index += 1;
    renderStudyCard();
    renderVocabulary();
}

function completeStudySession() {
    if (!studySession) return;

    const reviewed = studySession.reviewed;
    const remembered = studySession.remembered;
    const needingPractice = reviewed - remembered;

    studyQuestionPanel.hidden = true;
    studyCompletePanel.hidden = false;
    studySessionTitle.textContent = "Well done!";
    studySessionSubtitle.textContent = "You have reached the end of this session.";
    studySessionCount.textContent = `${reviewed} / ${reviewed}`;
    studySessionProgress.setAttribute("aria-valuenow", "100");
    studySessionProgressFill.style.width = "100%";
    studyCompleteSummary.textContent = `You reviewed ${reviewed} word${reviewed === 1 ? "" : "s"}. You marked ${remembered} as Good or Easy${needingPractice ? `, and ${needingPractice} for more practice` : ""}. Your next review times have been saved.`;

    setLiveStatus(`Study session complete. ${reviewed} word(s) reviewed.`);
    renderStudySummary();
}


async function initializeVocabulary() {
    try {
        const response = await fetch(VOCABULARY_DATA_URL);

        if (!response.ok) {
            throw new Error(`Could not load vocabulary data (${response.status}).`);
        }

        const data = await response.json();

        if (!Array.isArray(data.words) || !Array.isArray(data.categories)) {
            throw new Error("The vocabulary JSON has an invalid structure.");
        }

        baseVocabulary = data.words;
        baseCategories = data.categories;
        rebuildCollections();
        renderCategories();
        renderVocabulary();
    } catch (error) {
        console.error(error);
        resultsCount.textContent = "Vocabulary could not be loaded.";
        vocabGrid.innerHTML = `
            <div class="vocab-error">
                <h3>Unable to load vocabulary</h3>
                <p>Check that <code>data/vocabulary.json</code> exists and that the page is running through Live Server.</p>
            </div>
        `;
    }
}

// Search
searchInput.addEventListener("input", () => {
    searchTerm = searchInput.value;
    renderVocabulary();
});

// Topic filters
categoryFilters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;

    activeCategory = button.dataset.category;
    renderCategories();
    renderVocabulary();
});

// Vocabulary card actions
vocabGrid.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;

    const card = actionButton.closest("[data-word-id]");
    if (!card) return;

    const wordId = card.dataset.wordId;
    const action = actionButton.dataset.action;
    const word = vocabulary.find((item) => item.id === wordId);
    if (!word) return;

    if (action === "flip") {
        const isFlipped = card.classList.toggle("is-flipped");
        actionButton.setAttribute("aria-expanded", String(isFlipped));
    }

    if (action === "speak") {
        speakWord(word);
    }

    if (action === "toggle-learned") {
        if (learnedWordIds.has(wordId)) {
            learnedWordIds.delete(wordId);
        } else {
            learnedWordIds.add(wordId);
        }

        saveLearnedWords();
        renderVocabulary();
    }

    if (action === "edit-word" && word.isCustom) {
        openWordDialog(word.category, word);
    }

    if (action === "delete-word" && word.isCustom) {
        deleteCustomWord(wordId);
    }
});

// Search and review controls
clearSearchButton.addEventListener("click", () => {
    searchInput.value = "";
    searchTerm = "";
    searchInput.focus();
    renderVocabulary();
});

reviewToggle.addEventListener("click", () => {
    reviewUnlearnedOnly = !reviewUnlearnedOnly;
    renderVocabulary();
});

randomWordButton.addEventListener("click", () => {
    const candidates = getFilteredWords();
    if (candidates.length === 0) return;

    const randomWord = candidates[Math.floor(Math.random() * candidates.length)];
    const card = [...vocabGrid.querySelectorAll("[data-word-id]")]
        .find((item) => item.dataset.wordId === randomWord.id);

    if (!card) return;

    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("is-highlighted");

    const flipButton = card.querySelector('[data-action="flip"]');
    if (!card.classList.contains("is-flipped")) {
        card.classList.add("is-flipped");
        flipButton.setAttribute("aria-expanded", "true");
    }

    window.setTimeout(() => card.classList.remove("is-highlighted"), 1500);
});

resetFiltersButton.addEventListener("click", () => {
    activeCategory = "all";
    searchTerm = "";
    reviewUnlearnedOnly = false;
    searchInput.value = "";
    updateView();
});

// Create topics and words
addTopicButton.addEventListener("click", openTopicDialog);
addWordButton.addEventListener("click", () => openWordDialog());

topicForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addTopic(topicNameInput.value);
});

wordForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveWord(new FormData(wordForm));
});

// Close dialogs from their close/cancel buttons
document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => {
        const dialog = document.getElementById(button.dataset.closeDialog);
        if (dialog) closeDialog(dialog);
    });
});

// Close a dialog when the user clicks its backdrop
[topicDialog, wordDialog, studyDialog].forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) closeDialog(dialog);
    });
});

// Stop speech when leaving the page
window.addEventListener("pagehide", () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
});


// Study session controls
startDueStudyButton.addEventListener("click", () => startStudySession("due"));
startAllStudyButton.addEventListener("click", () => startStudySession("all"));
studyRevealButton.addEventListener("click", revealStudyAnswer);
studyOptions.addEventListener("click", chooseStudyOption);
studyListenButton.addEventListener("click", () => {
    if (!studySession) return;
    const word = vocabulary.find((item) => item.id === studySession.currentWordId);
    if (word) speakWord(word);
});
studyRatingPanel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-rating]");
    if (button) rateCurrentStudyWord(button.dataset.rating);
});

initializeVocabulary();
