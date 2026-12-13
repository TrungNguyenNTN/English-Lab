/* ========================================
   ENGLISH LAB - GRAMMAR MODULE
   Features: lessons, randomized quizzes,
   incorrect-answer review and saved progress.
======================================== */

const GRAMMAR_DATA_URL = "../data/grammar.json";
const GRAMMAR_PROGRESS_KEY = "english-lab-grammar-progress-v1";

const topicListElement = document.querySelector("#grammar-topic-list");
const lessonContentElement = document.querySelector("#grammar-lesson-content");
const quizAreaElement = document.querySelector("#grammar-quiz-area");
const practiceDescriptionElement = document.querySelector("#practice-description");
const liveStatusElement = document.querySelector("#grammar-live-status");

let grammarTopics = [];
let activeTopicId = null;
let activeQuizTopicId = null;
let activeQuiz = [];
let activeQuestionIndex = 0;
let currentScore = 0;
let currentQuizMode = "practice";
let answeredCurrentQuestion = false;
let progress = loadProgress();

function createEmptyProgress() {
    return {
        completedTopics: [],
        quizResults: {},
        incorrectAnswers: {},
        stats: {
            totalAnswered: 0,
            correctAnswers: 0,
            practiceSessions: 0,
            reviewSessions: 0
        }
    };
}

function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function loadProgress() {
    try {
        const saved = localStorage.getItem(GRAMMAR_PROGRESS_KEY);
        if (!saved) return createEmptyProgress();

        const parsed = JSON.parse(saved);
        if (!isPlainObject(parsed)) return createEmptyProgress();

        // Backward-compatible migration: keep existing V1 results and add
        // the new review queue and aggregate statistics.
        const oldStats = isPlainObject(parsed.stats) ? parsed.stats : {};

        return {
            completedTopics: Array.isArray(parsed.completedTopics)
                ? [...new Set(parsed.completedTopics.filter((id) => typeof id === "string"))]
                : [],
            quizResults: isPlainObject(parsed.quizResults) ? parsed.quizResults : {},
            incorrectAnswers: isPlainObject(parsed.incorrectAnswers)
                ? parsed.incorrectAnswers
                : {},
            stats: {
                totalAnswered: Math.max(0, Number(oldStats.totalAnswered) || 0),
                correctAnswers: Math.max(0, Number(oldStats.correctAnswers) || 0),
                practiceSessions: Math.max(0, Number(oldStats.practiceSessions) || 0),
                reviewSessions: Math.max(0, Number(oldStats.reviewSessions) || 0)
            }
        };
    } catch (error) {
        console.warn("Could not read grammar progress:", error);
        return createEmptyProgress();
    }
}

function saveProgress() {
    try {
        localStorage.setItem(GRAMMAR_PROGRESS_KEY, JSON.stringify(progress));
    } catch (error) {
        console.warn("Could not save grammar progress:", error);
        announce("Your browser could not save progress. Check its storage settings.");
    }
    updateProgressSummary();
}

function announce(message) {
    if (liveStatusElement) liveStatusElement.textContent = message;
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

function shuffleArray(items) {
    const shuffled = [...items];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
    }

    return shuffled;
}

function getActiveTopic() {
    return grammarTopics.find((topic) => topic.id === activeTopicId) ?? null;
}

function getTopicMistakes(topicId) {
    const topicMistakes = progress.incorrectAnswers[topicId];
    if (!isPlainObject(topicMistakes)) return [];

    return Object.values(topicMistakes).filter((item) =>
        isPlainObject(item) &&
        typeof item.question === "string" &&
        Array.isArray(item.options) &&
        Number.isInteger(Number(item.answer))
    );
}

function getTotalMistakeCount() {
    return Object.keys(progress.incorrectAnswers).reduce((total, topicId) => {
        return total + getTopicMistakes(topicId).length;
    }, 0);
}

function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element) element.textContent = String(value);
}

function updateProgressSummary() {
    const validTopicIds = new Set(grammarTopics.map((topic) => topic.id));
    const completedCount = progress.completedTopics.filter((id) => validTopicIds.has(id)).length;
    const totalCount = grammarTopics.length;
    const percent = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
    const quizEntries = Object.values(progress.quizResults).filter(isPlainObject);
    const quizAttempts = quizEntries.reduce((total, result) => total + Math.max(0, Number(result.attempts) || 0), 0);
    const bestScore = quizEntries.length
        ? Math.max(...quizEntries.map((result) => Number(result.bestScore) || 0))
        : null;

    setText("#grammar-completed-count", completedCount);
    setText("#grammar-total-count", totalCount);
    setText("#grammar-quiz-count", quizAttempts);
    setText("#grammar-best-score", bestScore === null ? "—" : `${bestScore}%`);
    setText("#grammar-review-count", getTotalMistakeCount());
    setText("#grammar-question-count", progress.stats.totalAnswered);

    const progressFill = document.querySelector("#grammar-progress-fill");
    if (progressFill) progressFill.style.width = `${percent}%`;

    const progressTrack = document.querySelector("#grammar-progress-track");
    if (progressTrack) progressTrack.setAttribute("aria-valuenow", String(percent));

    setText(
        "#grammar-progress-message",
        completedCount === totalCount && totalCount > 0
            ? "Great work! You have completed both grammar lessons."
            : "Small steps make grammar easier."
    );
}

function renderTopicNavigation() {
    if (!topicListElement) return;

    topicListElement.innerHTML = grammarTopics.map((topic) => {
        const isActive = topic.id === activeTopicId;
        const isCompleted = progress.completedTopics.includes(topic.id);
        return `
            <button
                class="grammar-topic-button ${isActive ? "is-active" : ""}"
                type="button"
                data-topic-id="${escapeHTML(topic.id)}"
                aria-pressed="${isActive}"
            >
                <span class="grammar-topic-button__number">${escapeHTML(topic.number)}</span>
                <span class="grammar-topic-button__copy">
                    <strong>${escapeHTML(topic.title)}</strong>
                    <small>${escapeHTML(topic.translation)}</small>
                </span>
                <span class="grammar-topic-button__status" aria-label="${isCompleted ? "Completed" : "Not completed"}">${isCompleted ? "✓" : "›"}</span>
            </button>
        `;
    }).join("");

    setText("#grammar-topic-count", String(grammarTopics.length).padStart(2, "0"));
}

function renderSection(section) {
    const items = section.items.map((item) => {
        if (section.type === "formula" || section.type === "comparison") {
            return `
                <div class="grammar-rule-row">
                    <div class="grammar-rule-row__top">
                        <strong>${escapeHTML(item.label)}</strong>
                        <code>${escapeHTML(item.formula)}</code>
                    </div>
                    <p>${escapeHTML(item.note)}</p>
                </div>
            `;
        }

        return `
            <div class="grammar-info-row">
                <strong>${escapeHTML(item.label)}</strong>
                <p>${escapeHTML(item.note)}</p>
            </div>
        `;
    }).join("");

    return `
        <section class="grammar-content-section">
            <div class="grammar-content-section__heading">
                <span class="grammar-section-marker" aria-hidden="true"></span>
                <div>
                    <h3>${escapeHTML(section.title)}</h3>
                    <p>${escapeHTML(section.description)}</p>
                </div>
            </div>
            <div class="grammar-rule-list ${section.type === "formula" || section.type === "comparison" ? "grammar-rule-list--formula" : ""}">
                ${items}
            </div>
        </section>
    `;
}

function renderExamples(examples) {
    if (!examples?.length) return "";
    return `
        <section class="grammar-examples">
            <div class="grammar-examples__heading">
                <span class="grammar-eyebrow">EXAMPLES</span>
                <h3>See the patterns in context</h3>
            </div>
            <div class="grammar-example-grid">
                ${examples.map((example) => `
                    <article class="grammar-example-card">
                        <span>${escapeHTML(example.label)}</span>
                        <strong>${escapeHTML(example.sentence)}</strong>
                        <p>${escapeHTML(example.note)}</p>
                    </article>
                `).join("")}
            </div>
        </section>
    `;
}

function renderLesson() {
    const topic = getActiveTopic();
    if (!topic || !lessonContentElement) return;

    const isCompleted = progress.completedTopics.includes(topic.id);
    const quizResult = progress.quizResults[topic.id];

    lessonContentElement.innerHTML = `
        <div class="grammar-lesson-header">
            <div>
                <span class="grammar-eyebrow">LESSON ${escapeHTML(topic.number)} · ${escapeHTML(topic.level)}</span>
                <h2>${escapeHTML(topic.title)}</h2>
                <p class="grammar-lesson-translation">${escapeHTML(topic.translation)}</p>
                <p class="grammar-lesson-summary">${escapeHTML(topic.summary)}</p>
            </div>
            <span class="grammar-completion-badge ${isCompleted ? "is-complete" : ""}">
                ${isCompleted ? "✓ Completed" : "In progress"}
            </span>
        </div>

        <div class="grammar-lesson-body">
            ${topic.sections.map(renderSection).join("")}
            ${renderExamples(topic.examples)}
        </div>

        <div class="grammar-lesson-footer">
            <p>${quizResult ? `Last quiz: ${quizResult.lastScore}% · Best: ${quizResult.bestScore}%` : "Complete the lesson and try the practice questions."}</p>
            <button
                class="grammar-button ${isCompleted ? "grammar-button--soft" : "grammar-button--primary"}"
                id="mark-lesson-complete"
                type="button"
                ${isCompleted ? "disabled" : ""}
            >
                ${isCompleted ? "Lesson completed ✓" : "Mark lesson as completed"}
            </button>
        </div>
    `;

    const completionButton = document.querySelector("#mark-lesson-complete");
    completionButton?.addEventListener("click", () => {
        if (!progress.completedTopics.includes(topic.id)) {
            progress.completedTopics.push(topic.id);
            saveProgress();
            renderTopicNavigation();
            renderLesson();
            announce(`${topic.title} marked as completed.`);
        }
    });

    if (practiceDescriptionElement) {
        practiceDescriptionElement.textContent = `Answer ${topic.quiz.length} questions about ${topic.title}. Questions and answer choices can be shuffled.`;
    }
    renderQuizStart();
}

function renderQuizStart() {
    const topic = getActiveTopic();
    if (!topic || !quizAreaElement) return;

    const mistakeCount = getTopicMistakes(topic.id).length;

    quizAreaElement.innerHTML = `
        <div class="grammar-quiz-start">
            <div class="grammar-quiz-start__icon" aria-hidden="true">✎</div>
            <div class="grammar-quiz-start__copy">
                <h3>Ready to practise?</h3>
                <p>There is no time limit. Questions and answer choices are shuffled by default.</p>
            </div>

            <label class="grammar-shuffle-control" for="grammar-shuffle-toggle">
                <input id="grammar-shuffle-toggle" type="checkbox" checked>
                <span>Shuffle questions and answers</span>
            </label>

            <div class="grammar-quiz-start__actions">
                <button class="grammar-button grammar-button--primary" id="start-grammar-quiz" type="button">
                    Start practice <span aria-hidden="true">→</span>
                </button>
                ${mistakeCount > 0 ? `
                    <button class="grammar-button grammar-button--review" id="review-grammar-mistakes" type="button">
                        Review mistakes <span class="grammar-review-badge">${mistakeCount}</span>
                    </button>
                ` : ""}
            </div>
        </div>
    `;

    document.querySelector("#start-grammar-quiz")?.addEventListener("click", () => startQuiz("practice"));
    document.querySelector("#review-grammar-mistakes")?.addEventListener("click", () => startQuiz("review"));
}

function createSessionQuestion(topic, question, shuffleAnswers) {
    const sourceOptions = [...question.options];
    const sourceAnswer = Number(question.answer);
    const optionItems = sourceOptions.map((text, originalIndex) => ({ text, originalIndex }));
    const orderedOptions = shuffleAnswers ? shuffleArray(optionItems) : optionItems;
    const questionId = question.id || `${topic.id}::${question.question}`;

    return {
        id: questionId,
        question: question.question,
        options: orderedOptions.map((item) => item.text),
        answer: orderedOptions.findIndex((item) => item.originalIndex === sourceAnswer),
        explanation: question.explanation,
        sourceOptions,
        sourceAnswer
    };
}

function startQuiz(mode = "practice") {
    const topic = getActiveTopic();
    if (!topic) return;

    const shuffleControl = document.querySelector("#grammar-shuffle-toggle");
    const shouldShuffle = shuffleControl ? shuffleControl.checked : true;

    let sourceQuestions;
    if (mode === "review") {
        sourceQuestions = getTopicMistakes(topic.id).map((mistake) => ({
            id: mistake.id,
            question: mistake.question,
            options: mistake.options,
            answer: Number(mistake.answer),
            explanation: mistake.explanation
        }));

        if (sourceQuestions.length === 0) {
            announce("There are no incorrect answers to review for this topic.");
            renderQuizStart();
            return;
        }
    } else {
        sourceQuestions = [...topic.quiz];
    }

    if (shouldShuffle) sourceQuestions = shuffleArray(sourceQuestions);

    activeQuiz = sourceQuestions.map((question) => createSessionQuestion(topic, question, shouldShuffle));
    activeQuizTopicId = topic.id;
    activeQuestionIndex = 0;
    currentScore = 0;
    currentQuizMode = mode;
    answeredCurrentQuestion = false;

    renderQuestion();
    announce(mode === "review"
        ? `Review started: ${activeQuiz.length} incorrect questions.`
        : `Practice started: ${topic.title}.`);
}

function renderQuestion() {
    const question = activeQuiz[activeQuestionIndex];
    if (!question || !quizAreaElement) return;

    answeredCurrentQuestion = false;
    const progressPercent = Math.round(((activeQuestionIndex + 1) / activeQuiz.length) * 100);
    const modeLabel = currentQuizMode === "review" ? "REVIEW MISTAKES" : "PRACTICE";

    quizAreaElement.innerHTML = `
        <div class="grammar-quiz">
            <div class="grammar-quiz__top">
                <span>${modeLabel} · QUESTION ${activeQuestionIndex + 1} OF ${activeQuiz.length}</span>
                <span>${currentScore} correct</span>
            </div>
            <div class="grammar-quiz__track" role="progressbar" aria-label="Question progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progressPercent}">
                <span style="width: ${progressPercent}%"></span>
            </div>
            <h3 class="grammar-quiz__question">${escapeHTML(question.question)}</h3>
            <div class="grammar-quiz__options" role="group" aria-label="Answer choices">
                ${question.options.map((option, index) => `
                    <button class="grammar-quiz-option" type="button" data-option-index="${index}">
                        <span class="grammar-quiz-option__letter">${String.fromCharCode(65 + index)}</span>
                        <span>${escapeHTML(option)}</span>
                    </button>
                `).join("")}
            </div>
            <div class="grammar-quiz-feedback" id="grammar-quiz-feedback" hidden></div>
            <div class="grammar-quiz__footer">
                <span>Take your time and choose the best answer.</span>
                <button class="grammar-button grammar-button--primary" id="next-grammar-question" type="button" disabled>
                    ${activeQuestionIndex === activeQuiz.length - 1 ? "See results" : "Next question"} →
                </button>
            </div>
        </div>
    `;

    quizAreaElement.querySelectorAll("[data-option-index]").forEach((button) => {
        button.addEventListener("click", () => chooseAnswer(Number(button.dataset.optionIndex)));
    });

    document.querySelector("#next-grammar-question")?.addEventListener("click", () => {
        if (!answeredCurrentQuestion) return;
        if (activeQuestionIndex < activeQuiz.length - 1) {
            activeQuestionIndex += 1;
            renderQuestion();
        } else {
            finishQuiz();
        }
    });
}

function storeIncorrectAnswer(topicId, question, selectedIndex) {
    if (!isPlainObject(progress.incorrectAnswers[topicId])) {
        progress.incorrectAnswers[topicId] = {};
    }

    const bucket = progress.incorrectAnswers[topicId];
    const existing = bucket[question.id];
    const now = new Date().toISOString();
    const selectedAnswer = question.options[selectedIndex];

    bucket[question.id] = {
        id: question.id,
        question: question.question,
        options: [...question.sourceOptions],
        answer: question.sourceAnswer,
        explanation: question.explanation,
        wrongCount: (Number(existing?.wrongCount) || 0) + 1,
        lastWrongAnswer: selectedAnswer,
        firstWrongAt: existing?.firstWrongAt || now,
        lastWrongAt: now
    };
}

function clearIncorrectAnswer(topicId, questionId) {
    const bucket = progress.incorrectAnswers[topicId];
    if (!isPlainObject(bucket) || !Object.prototype.hasOwnProperty.call(bucket, questionId)) return;

    delete bucket[questionId];
    if (Object.keys(bucket).length === 0) {
        delete progress.incorrectAnswers[topicId];
    }
}

function chooseAnswer(selectedIndex) {
    if (answeredCurrentQuestion) return;
    answeredCurrentQuestion = true;

    const question = activeQuiz[activeQuestionIndex];
    const topicId = activeQuizTopicId;
    const selectedAnswer = question.options[selectedIndex];
    const isCorrect = selectedIndex === question.answer;

    progress.stats.totalAnswered += 1;
    if (isCorrect) {
        currentScore += 1;
        progress.stats.correctAnswers += 1;
        clearIncorrectAnswer(topicId, question.id);
    } else {
        storeIncorrectAnswer(topicId, question, selectedIndex);
    }
    saveProgress();

    quizAreaElement.querySelectorAll("[data-option-index]").forEach((button) => {
        const optionIndex = Number(button.dataset.optionIndex);
        button.disabled = true;
        if (optionIndex === question.answer) button.classList.add("is-correct");
        else if (optionIndex === selectedIndex) button.classList.add("is-incorrect");
    });

    const feedback = document.querySelector("#grammar-quiz-feedback");
    if (feedback) {
        feedback.hidden = false;
        feedback.className = `grammar-quiz-feedback ${isCorrect ? "is-correct" : "is-incorrect"}`;
        feedback.innerHTML = `
            <strong>${isCorrect ? "Correct!" : "Not quite."}</strong>
            <p>${escapeHTML(question.explanation)}</p>
            ${!isCorrect ? `<p class="grammar-quiz-feedback__answer">Correct answer: <strong>${escapeHTML(question.options[question.answer])}</strong></p>` : ""}
        `;
    }

    const nextButton = document.querySelector("#next-grammar-question");
    if (nextButton) nextButton.disabled = false;

    announce(isCorrect
        ? "Correct answer. Progress saved."
        : `Incorrect answer recorded for review. Your choice: ${selectedAnswer}.`);
}

function finishQuiz() {
    const topic = grammarTopics.find((item) => item.id === activeQuizTopicId);
    if (!topic || activeQuiz.length === 0) return;

    const scorePercent = Math.round((currentScore / activeQuiz.length) * 100);

    if (currentQuizMode === "practice") {
        const previousResult = progress.quizResults[topic.id] ?? { bestScore: 0, attempts: 0 };

        progress.quizResults[topic.id] = {
            lastScore: scorePercent,
            bestScore: Math.max(Number(previousResult.bestScore) || 0, scorePercent),
            attempts: (Number(previousResult.attempts) || 0) + 1,
            lastCompletedAt: new Date().toISOString()
        };
        progress.stats.practiceSessions += 1;

        if (!progress.completedTopics.includes(topic.id)) {
            progress.completedTopics.push(topic.id);
        }
    } else {
        progress.stats.reviewSessions += 1;
    }

    saveProgress();
    renderTopicNavigation();
    renderLesson();

    const remainingMistakes = getTopicMistakes(topic.id).length;
    const isReview = currentQuizMode === "review";
    const resultHeading = isReview
        ? (remainingMistakes === 0 ? "All caught up!" : "Review session complete")
        : (scorePercent >= 80 ? "Excellent work!" : "Good effort! Keep practising.");
    const resultMessage = isReview
        ? `${currentScore} of ${activeQuiz.length} review questions correct. ${remainingMistakes} question${remainingMistakes === 1 ? "" : "s"} still need${remainingMistakes === 1 ? "s" : ""} review.`
        : `You answered ${currentScore} out of ${activeQuiz.length} questions correctly (${scorePercent}%).`;

    quizAreaElement.innerHTML = `
        <div class="grammar-quiz-result">
            <div class="grammar-quiz-result__icon" aria-hidden="true">${isReview && remainingMistakes === 0 ? "✓" : scorePercent >= 80 ? "✦" : "✓"}</div>
            <span class="grammar-eyebrow">${isReview ? "REVIEW COMPLETE" : "PRACTICE COMPLETE"}</span>
            <h3>${resultHeading}</h3>
            <strong class="grammar-quiz-result__score">${currentScore} / ${activeQuiz.length}</strong>
            <p>${resultMessage}</p>
            <div class="grammar-quiz-result__actions">
                ${isReview && remainingMistakes > 0 ? `<button class="grammar-button grammar-button--primary" id="retry-grammar-quiz" type="button">Review again <span aria-hidden="true">↻</span></button>` : ""}
                ${!isReview ? `<button class="grammar-button grammar-button--primary" id="retry-grammar-quiz" type="button">Try again <span aria-hidden="true">↻</span></button>` : ""}
                <button class="grammar-button" id="back-to-grammar-practice" type="button">Back to practice</button>
            </div>
        </div>
    `;

    document.querySelector("#retry-grammar-quiz")?.addEventListener("click", () => {
        startQuiz(isReview ? "review" : "practice");
    });
    document.querySelector("#back-to-grammar-practice")?.addEventListener("click", renderQuizStart);

    announce(isReview
        ? `Review complete. ${remainingMistakes} questions remain in your review list.`
        : `Practice complete. Score: ${scorePercent} percent.`);
}

function selectTopic(topicId) {
    if (!grammarTopics.some((topic) => topic.id === topicId)) return;
    activeTopicId = topicId;
    activeQuizTopicId = null;
    activeQuiz = [];
    renderTopicNavigation();
    renderLesson();
    announce(`${getActiveTopic().title} lesson selected.`);
}

function validateGrammarData(data) {
    if (!data || !Array.isArray(data.topics) || data.topics.length === 0) {
        throw new Error("Grammar data is empty or has an invalid format.");
    }

    data.topics.forEach((topic, topicIndex) => {
        if (!topic.id || !topic.title || !Array.isArray(topic.sections) || !Array.isArray(topic.quiz)) {
            throw new Error(`Grammar topic at position ${topicIndex + 1} is incomplete.`);
        }

        topic.quiz.forEach((question, questionIndex) => {
            if (
                typeof question.question !== "string" ||
                !Array.isArray(question.options) ||
                question.options.length < 2 ||
                !Number.isInteger(question.answer) ||
                question.answer < 0 ||
                question.answer >= question.options.length
            ) {
                throw new Error(`Invalid quiz question ${questionIndex + 1} in ${topic.title}.`);
            }
        });
    });
}

async function initializeGrammar() {
    try {
        const response = await fetch(GRAMMAR_DATA_URL);
        if (!response.ok) throw new Error(`Could not load grammar data (${response.status}).`);

        const data = await response.json();
        validateGrammarData(data);

        grammarTopics = data.topics;
        // Remove completion records for topics that are no longer in the data file.
        const validTopicIds = new Set(grammarTopics.map((topic) => topic.id));
        progress.completedTopics = progress.completedTopics.filter((id) => validTopicIds.has(id));
        activeTopicId = grammarTopics[0].id;

        topicListElement?.addEventListener("click", (event) => {
            const button = event.target.closest("[data-topic-id]");
            if (button) selectTopic(button.dataset.topicId);
        });

        renderTopicNavigation();
        renderLesson();
        updateProgressSummary();
        saveProgress();
    } catch (error) {
        console.error("Grammar initialization failed:", error);
        if (topicListElement) topicListElement.innerHTML = "<p class=\"grammar-error\">Could not load grammar topics.</p>";
        if (lessonContentElement) {
            lessonContentElement.innerHTML = `
                <div class="grammar-error-panel">
                    <h2>Unable to load the lesson</h2>
                    <p>${escapeHTML(error.message)}</p>
                    <p>Open the project using VS Code Live Server and check that <code>data/grammar.json</code> exists.</p>
                </div>
            `;
        }
    }
}

initializeGrammar();
