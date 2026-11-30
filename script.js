
        (function() {
            'use strict';

            // ── DOM refs ──
            const habitForm = document.getElementById('habitForm');
            const habitInput = document.getElementById('habitInput');
            const habitsGrid = document.getElementById('habitsGrid');
            const selectedHabitName = document.getElementById('selectedHabitName');
            const heatmapStats = document.getElementById('heatmapStats');
            const dayGrid = document.getElementById('dayGrid');
            const monthLabels = document.getElementById('monthLabels');
            const clearHabitBtn = document.getElementById('clearHabitBtn');
            const exportBtn = document.getElementById('exportBtn');
            const importBtn = document.getElementById('importBtn');
            const importInput = document.getElementById('importInput');

            // ── State ──
            let habits = [];
            let selectedHabitId = null;
            const STORAGE_KEY = 'habit_forge_data';

            // ── Load / Save ──
            function loadData() {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    try {
                        const data = JSON.parse(raw);
                        habits = sanitizeHabits(data.habits || []);
                        selectedHabitId = data.selectedHabitId || (habits.length > 0 ? habits[0].id : null);
                        habits.forEach(h => {
                            if (!h.dates) h.dates = {};
                            if (h.weeklyGoal === undefined) h.weeklyGoal = 0;
                        });
                    } catch (_) {
                        habits = [];
                        selectedHabitId = null;
                    }
                } else {
                    habits = [{
                        id: 'demo_' + Date.now(),
                        name: 'Read 20 pages',
                        dates: {},
                        weeklyGoal: 5,
                    }];
                    selectedHabitId = habits[0].id;
                    const today = getTodayStr();
                    habits[0].dates[today] = true;
                    const d = new Date();
                    for (let i = 1; i <= 4; i++) {
                        d.setDate(d.getDate() - 1);
                        const y = d.getFullYear();
                        const m = String(d.getMonth() + 1).padStart(2, '0');
                        const day = String(d.getDate()).padStart(2, '0');
                        habits[0].dates[y + '-' + m + '-' + day] = true;
                    }
                    saveData();
                }
                if (selectedHabitId && !habits.find(h => h.id === selectedHabitId)) {
                    selectedHabitId = habits.length > 0 ? habits[0].id : null;
                }
            }

           function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ habits, selectedHabitId }));
    } catch (err) {
        console.error('Could not save data:', err);
    }
}

            // ── Helpers ──
            function getTodayStr() {
                const d = new Date();
                return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate())
                    .padStart(2, '0');
            }

            function formatDateStr(year, month, day) {
                return year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
            }

            function getDateFromStr(str) {
                const parts = str.split('-').map(Number);
                return new Date(parts[0], parts[1] - 1, parts[2]);
            }

            function getHabitById(id) {
                return habits.find(h => h.id === id);
            }

            function getWeekRange() {
                const today = new Date();
                const dayOfWeek = today.getDay();
                const diffToMon = (dayOfWeek === 0) ? 6 : dayOfWeek - 1;
                const monday = new Date(today);
                monday.setDate(today.getDate() - diffToMon);
                monday.setHours(0, 0, 0, 0);
                return { start: monday };
            }

            function getMonthRange() {
                const today = new Date();
                const daysPassed = today.getDate();
                return { daysPassed };
            }

            function calculateWeeklyProgress(habit) {
                const { start } = getWeekRange();
                let done = 0;
                const current = new Date(start);
                const today = new Date();
                while (current <= today) {
                    const y = current.getFullYear();
                    const m = String(current.getMonth() + 1).padStart(2, '0');
                    const d = String(current.getDate()).padStart(2, '0');
                    const key = y + '-' + m + '-' + d;
                    if (habit.dates[key] === true) done++;
                    current.setDate(current.getDate() + 1);
                }
                return { done, goal: habit.weeklyGoal || 0 };
            }

            function calculateMonthlyPercentage(habit) {
                const { daysPassed } = getMonthRange();
                if (daysPassed === 0) return 0;
                const today = new Date();
                let completed = 0;
                for (let i = 1; i <= daysPassed; i++) {
                    const d = new Date(today.getFullYear(), today.getMonth(), i);
                    const y = d.getFullYear();
                    const m = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    const key = y + '-' + m + '-' + day;
                    if (habit.dates[key] === true) completed++;
                }
                return Math.round((completed / daysPassed) * 100);
            }

            function calculateStreak(habit) {
                const dates = Object.keys(habit.dates).filter(d => habit.dates[d] === true);
                if (dates.length === 0) return { current: 0, total: 0 };
                const total = dates.length;
                const today = getTodayStr();
                let streak = 0;
                let checkDate = new Date();
                if (!habit.dates[today]) {
                    checkDate.setDate(checkDate.getDate() - 1);
                }
                while (true) {
                    const y = checkDate.getFullYear();
                    const m = String(checkDate.getMonth() + 1).padStart(2, '0');
                    const d = String(checkDate.getDate()).padStart(2, '0');
                    const key = y + '-' + m + '-' + d;
                    if (habit.dates[key] === true) {
                        streak++;
                        checkDate.setDate(checkDate.getDate() - 1);
                    } else {
                        break;
                    }
                }
                return { current: streak, total: total };
            }

            function escapeHtml(str) {
                const div = document.createElement('div');
                div.textContent = str;
                return div.innerHTML;
            }

            // ── Render habits ──
            function renderHabits() {
                if (habits.length === 0) {
                    habitsGrid.innerHTML =
                        `<div class="empty-state" style="grid-column:1/-1;">No habits yet. Add one above!</div>`;
                    return;
                }

                let html = '';
                habits.forEach(habit => {
                    const streak = calculateStreak(habit);
                    const today = getTodayStr();
                    const isDoneToday = habit.dates[today] === true;
                    const active = habit.id === selectedHabitId ? 'active' : '';
                    const weekly = calculateWeeklyProgress(habit);
                    const monthlyPct = calculateMonthlyPercentage(habit);

                    html += `
                            <div class="habit-card ${active}" data-id="${habit.id}">
                                <div class="habit-top">
                                    <span class="habit-name">${escapeHtml(habit.name)}</span>
                                    <button class="habit-delete" data-id="${habit.id}" title="Delete">✕</button>
                                </div>
                                <div class="habit-stats">
                                    <span>🔥 <span class="streak">${streak.current}</span>d</span>
                                    <span>✅ <span class="total">${streak.total}</span> total</span>
                                    <span>📊 <span class="monthly">${monthlyPct}%</span> this month</span>
                                </div>
                                <div class="habit-goal">
                                    <label>
                                        🎯 Goal
                                        <input type="number" min="0" max="7" value="${habit.weeklyGoal || 0}" class="goal-input" data-id="${habit.id}" />
                                        /7 per week
                                    </label>
                                    <span class="weekly-progress">
                                        <span class="done">${weekly.done}</span>
                                        <span class="target">/${weekly.goal || '–'}</span> this week
                                    </span>
                                </div>
                                <div class="habit-toggle">
                                    <label>
                                        <input type="checkbox" data-id="${habit.id}" ${isDoneToday ? 'checked' : ''} />
                                        Done today
                                    </label>
                                </div>
                            </div>
                        `;
                });
                habitsGrid.innerHTML = html;

                // ── Event listeners ──
                document.querySelectorAll('.habit-card').forEach(card => {
                    card.addEventListener('click', function(e) {
                        if (e.target.closest('.habit-toggle') || e.target.closest('.habit-delete') || e
                            .target.closest('.habit-goal')) return;
                        const id = this.dataset.id;
                        selectHabit(id);
                    });
                });

                document.querySelectorAll('.habit-delete').forEach(btn => {
                    btn.addEventListener('click', function(e) {
                        e.stopPropagation();
                        const id = this.dataset.id;
                        deleteHabit(id);
                    });
                });

                document.querySelectorAll('.habit-toggle input[type="checkbox"]').forEach(cb => {
                    cb.addEventListener('change', function(e) {
                        e.stopPropagation();
                        const id = this.dataset.id;
                        const checked = this.checked;
                        toggleToday(id, checked);
                    });
                });

                document.querySelectorAll('.goal-input').forEach(input => {
                    input.addEventListener('change', function(e) {
                        e.stopPropagation();
                        const id = this.dataset.id;
                        const val = parseInt(this.value) || 0;
                        const clamped = Math.min(Math.max(val, 0), 7);
                        this.value = clamped;
                        const habit = getHabitById(id);
                        if (habit) {
                            habit.weeklyGoal = clamped;
                            saveData();
                            renderHabits();
                            if (id === selectedHabitId) renderHeatmap();
                        }
                    });
                    input.addEventListener('click', e => e.stopPropagation());
                    input.addEventListener('focus', function() { this.select(); });
                });
            }

            // ── Render heatmap ──
            function renderHeatmap() {
                const habit = getHabitById(selectedHabitId);
                if (!habit) {
                    selectedHabitName.textContent = 'No habit selected';
                    heatmapStats.textContent = '';
                    dayGrid.innerHTML = '';
                    monthLabels.innerHTML = '';
                    return;
                }

                selectedHabitName.textContent = habit.name;
                const streak = calculateStreak(habit);
                const monthlyPct = calculateMonthlyPercentage(habit);
                heatmapStats.textContent = `🔥 ${streak.current} · ✅ ${streak.total} · 📊 ${monthlyPct}% this month`;

                const today = new Date();
                const startDate = new Date(today);
                startDate.setDate(startDate.getDate() - 364);

                const dateArray = [];
                const current = new Date(startDate);
                while (current <= today) {
                    const y = current.getFullYear();
                    const m = current.getMonth();
                    const d = current.getDate();
                    dateArray.push({
                        year: y,
                        month: m,
                        day: d,
                        dateStr: formatDateStr(y, m, d),
                        isToday: (y === today.getFullYear() && m === today.getMonth() && d === today.getDate()),
                        done: habit.dates[formatDateStr(y, m, d)] === true,
                    });
                    current.setDate(current.getDate() + 1);
                }

                const weeks = [];
                let week = [];
                dateArray.forEach((item, index) => {
                    const dayOfWeek = new Date(item.year, item.month, item.day).getDay();
                    const startOfWeek = (dayOfWeek === 0) ? 6 : dayOfWeek - 1;
                    if (index === 0) {
                        for (let i = 0; i < startOfWeek; i++) week.push(null);
                    }
                    week.push(item);
                    if (week.length === 7 || index === dateArray.length - 1) {
                        while (week.length < 7) week.push(null);
                        weeks.push(week);
                        week = [];
                    }
                });

                const monthWeekMap = {};
                weeks.forEach((week, wi) => {
                    const firstItem = week.find(w => w !== null);
                    if (firstItem) {
                        const key = firstItem.year + '-' + firstItem.month;
                        if (!monthWeekMap[key]) {
                            monthWeekMap[key] = wi + 1;
                        }
                    }
                });
                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                let monthLabelsHtml = '';
                for (const key of Object.keys(monthWeekMap)) {
                    const parts = key.split('-');
                    const m = parseInt(parts[1]);
                    const label = monthNames[m];
                    const col = monthWeekMap[key];
                    monthLabelsHtml += `<span style="grid-column: ${col};">${label}</span>`;
                }
                monthLabels.innerHTML = monthLabelsHtml;

                let gridHtml = '';
                for (let row = 0; row < 7; row++) {
                    for (let col = 0; col < weeks.length; col++) {
                        const week = weeks[col];
                        const cell = week && week[row] ? week[row] : null;
                        if (cell) {
                          
                            // Use fixed level based on a simple hash to keep it consistent per day
                            // Actually, we want it based on frequency, but for simplicity, done=4, not=0.
                            // Let's just use 4 for done, 0 for not.
                            const finalLevel = cell.done ? 4 : 0;
                            const todayClass = cell.isToday ? 'today' : '';
                            gridHtml +=
                                `<div class="day-cell done-${finalLevel} ${todayClass}" data-date="${cell.dateStr}" style="grid-column: ${col+2}; grid-row: ${row+1};"></div>`;
                        } else {
                            gridHtml +=
                                `<div class="day-cell empty" style="grid-column: ${col+2}; grid-row: ${row+1};"></div>`;
                        }
                    }
                }
                dayGrid.style.gridTemplateRows = 'repeat(7, 1fr)';
                dayGrid.innerHTML = gridHtml;

                document.querySelectorAll('.day-cell:not(.empty)').forEach(cell => {
                    cell.addEventListener('click', function() {
                        const dateStr = this.dataset.date;
                        if (!dateStr) return;
                        toggleDay(selectedHabitId, dateStr);
                    });
                });
            }

            // ── Toggles ──
            function toggleToday(habitId, checked) {
                const habit = getHabitById(habitId);
                if (!habit) return;
                const today = getTodayStr();
                if (checked) habit.dates[today] = true;
                else delete habit.dates[today];
                saveData();
                renderHabits();
                if (habitId === selectedHabitId) renderHeatmap();
            }

            function toggleDay(habitId, dateStr) {
                const habit = getHabitById(habitId);
                if (!habit) return;
                const today = new Date();
                const date = getDateFromStr(dateStr);
                if (date > today) return;
                if (habit.dates[dateStr]) delete habit.dates[dateStr];
                else habit.dates[dateStr] = true;
                saveData();
                renderHabits();
                renderHeatmap();
            }

            function selectHabit(id) {
                if (selectedHabitId === id) return;
                selectedHabitId = id;
                saveData();
                renderHabits();
                renderHeatmap();
            }

            function deleteHabit(id) {
                if (!confirm('Delete this habit and all its data?')) return;
                habits = habits.filter(h => h.id !== id);
                if (selectedHabitId === id) {
                    selectedHabitId = habits.length > 0 ? habits[0].id : null;
                }
                saveData();
                renderHabits();
                renderHeatmap();
            }

            // ── Export / Import ──
            function exportData() {
                const data = {
                    habits: habits,
                    selectedHabitId: selectedHabitId,
                    exportedAt: new Date().toISOString(),
                };
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `habits_backup_${getTodayStr()}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            function importData(file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    try {
                        const data = JSON.parse(e.target.result);
                        if (!data.habits || !Array.isArray(data.habits)) {
                            alert('Invalid file format.');
                            return;
                        }
                        if (!confirm('This will replace ALL current habits. Continue?')) return;
                        habits = sanitizeHabits(data.habits);
                        selectedHabitId = data.selectedHabitId || (habits.length > 0 ? habits[0].id : null);
                        habits.forEach(h => {
                            if (!h.dates) h.dates = {};
                            if (h.weeklyGoal === undefined) h.weeklyGoal = 0;
                        });
                        saveData();
                        renderHabits();
                        renderHeatmap();
                        alert('Import successful!');
                    } catch (err) {
                        alert('Failed to import. Please check the file.');
                        console.error(err);
                    }
                };
                reader.readAsText(file);
            }

            // ── Event listeners ──
            clearHabitBtn.addEventListener('click', function() {
                if (!selectedHabitId) return;
                deleteHabit(selectedHabitId);
            });

            habitForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const name = habitInput.value.trim();
                if (!name) return;
                const newHabit = {
                    id: 'habit_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                    name: name,
                    dates: {},
                    weeklyGoal: 0,
                };
                habits.push(newHabit);
                selectedHabitId = newHabit.id;
                habitInput.value = '';
                saveData();
                renderHabits();
                renderHeatmap();
                habitInput.focus();
            });

            exportBtn.addEventListener('click', exportData);
            importBtn.addEventListener('click', function() { importInput.click(); });
            importInput.addEventListener('change', function(e) {
                if (this.files && this.files.length > 0) {
                    importData(this.files[0]);
                    this.value = '';
                }
            });

            // ── Init ──
            loadData();
            renderHabits();
            renderHeatmap();



            function sanitizeHabits(list) {
    return list
        .filter(h => h && typeof h.id === 'string' && typeof h.name === 'string')
        .map(h => {
            const dates = {};
            if (h.dates && typeof h.dates === 'object') {
                for (const [k, v] of Object.entries(h.dates)) {
                    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v === true) dates[k] = true;
                }
            }
            const goal = Number.isInteger(h.weeklyGoal) ? Math.min(Math.max(h.weeklyGoal, 0), 7) : 0;
            return {
                id: h.id.replace(/[^\w-]/g, ''),
                name: h.name.slice(0, 100),
                dates,
                weeklyGoal: goal,
            };
        });
}
        })();
