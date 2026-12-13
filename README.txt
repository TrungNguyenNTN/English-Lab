ENGLISH LAB - WORD RUSH SOUND UPDATE

This update adds lightweight synthesized sound effects to the existing Word Rush game.

FILES IN THIS UPDATE
- pages/game.html
- css/game.css
- js/game.js

INSTALLATION
1. Extract this ZIP into the root folder of your existing English-Lab project.
2. Allow Windows to merge the pages, css and js folders and replace the three matching Word Rush files.
3. Do not replace index.html, css/style.css, js/app.js, data/vocabulary.json, or any Vocabulary/Grammar files.
4. Run the project with VS Code Live Server.

SOUND DESIGN
- Soft alternating clock ticks play once per second during a round.
- During the final 10 seconds, the ticks become slightly brighter and louder.
- During the final 5 seconds, each tick gains a subtle second pulse for extra urgency.
- Correct answer: short, bright ascending two-note chime.
- Incorrect answer: gentle descending two-note tone; deliberately not a harsh buzzer.
- Every 5-answer combo: short ascending four-note sparkle.
- Round complete: brief descending finish cue.
- A Sound on / Sound off button is available above the game and remains usable during play.

TECHNICAL NOTES
- Sounds are synthesized locally with the Web Audio API. No external MP3 files, music downloads, or additional libraries are required.
- Browsers require audio to be activated by a user gesture. Starting the game (or enabling sound with the toggle) initializes/resumes the audio context.
- Sound is enabled by default. The player's preference is saved in localStorage under:
  english-lab-word-rush-sound-v1
- If the browser does not support Web Audio, the sound control is disabled and indicates that audio is unavailable.
- Game scoring, timing, vocabulary loading, and saved game statistics are otherwise unchanged.

TESTING PERFORMED
- JavaScript syntax check with Node.js.
- HTML ID uniqueness and JavaScript selector cross-check.
- CSS brace balance check.
- Simulated game-start, correct-answer, incorrect-answer, sound-toggle, preference persistence, and tick-interval cleanup flows.
- Actual sound quality and browser rendering should still be checked in the user's browser with Live Server.
