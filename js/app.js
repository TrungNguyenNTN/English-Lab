// Main JavaScript File
// ========================================
// Scroll Reveal Animation
// ========================================

const revealElements = document.querySelectorAll(
    ".section-heading, " +
    ".learning-grid .learning-card, " +
    ".about-heading, " +
    ".about-text, " +
    ".cta-content"
);

let cardIndex = 0;

// Add reveal classes
revealElements.forEach((element) => {
    element.classList.add("reveal");

    // Stagger animation for learning cards
    if (element.matches(".learning-grid .learning-card")) {
        element.style.transitionDelay = `${cardIndex * 100}ms`;
        cardIndex++;
    }
});

// Respect user's motion preferences
const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

// Browser compatibility
if (
    prefersReducedMotion ||
    !("IntersectionObserver" in window)
) {
    revealElements.forEach((element) => {
        element.classList.add("is-visible");
    });

} else {

    const observer = new IntersectionObserver(
        (entries, observer) => {

            entries.forEach((entry) => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("is-visible");

                    observer.unobserve(entry.target);
                }

            });

        },
        {
            threshold: 0.15
        }
    );

    revealElements.forEach((element) => {
        observer.observe(element);
    });
}


/* ========================================
   DARK MODE TOGGLE
======================================== */

const themeToggle = document.querySelector("#theme-toggle");

// Theme storage
const THEME_KEY = "english-lab-theme";

// Get saved theme or use system preference
function getInitialTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);

    if (savedTheme === "light" || savedTheme === "dark") {
        return savedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
}

// Apply theme
function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    const isDark = theme === "dark";

    themeToggle.querySelector("span").textContent =
        isDark ? "☀" : "☾";

    themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );

    themeToggle.setAttribute("aria-pressed", String(isDark));
}

// Initialize theme
applyTheme(getInitialTheme());

// Toggle theme
themeToggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.dataset.theme;

    const newTheme = currentTheme === "dark"
        ? "light"
        : "dark";

    applyTheme(newTheme);

    localStorage.setItem(THEME_KEY, newTheme);
});

