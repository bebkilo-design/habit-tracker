#  Habit Forge

A habit tracker designed to help you build consistency. The goal here was to build something that gives you the same satisfying feeling as GitHub's contribution graph, but for your daily habits.

🔗 **[Check out the Live Demo Here](https://bebkilo-design.github.io/habit-tracker/)**
  ![budget czar's Dashboard](habits.png)
### What it does
*   **GitHub-Style Heatmap:** An interactive 12-month grid where you can click any day to log or undo a habit completion.
*   **Streak Tracking:** The hardest part of this project was writing the date logic. It accurately calculates your current daily streaks, total completions, and monthly percentages.
*   **Weekly Goals:** Set a target for how many times a week you want to do a habit and track your progress.
*   **Backup & Restore:** You can export your data as a JSON file and import it later. I added strict validation to make sure importing bad data won't break the app.
*   **Shared Design:** Uses the same dark-mode glassmorphism UI as my other apps.

### Built With
*   Vanilla JavaScript (ES6+)
*   HTML5 & CSS3
*   JSON (for data import/export)
*   LocalStorage API

### Running it locally
Clone the repo and open `index.html` in your browser.
