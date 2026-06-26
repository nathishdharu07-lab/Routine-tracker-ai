// GLOBAL DATA STORAGE AND ROUTINE ECOSYSTEM DATA STORES
const DEFAULT_AVATAR = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='%238B5CF6'><circle cx='50' cy='35' r='20'/><path d='M50,60 C25,60 10,80 10,100 L90,100 C90,80 75,60 50,60 Z'/></svg>`;

const PRESET_ROUTINES = [
    { id: "STU-SUC", name: "Student Success", tasks: ["Review Lecture Material", "Study Session Blocks", "Active Recall Cards", "Organize Next Day Notes"] },
    { id: "EXM-PRP", name: "Exam Preparation", tasks: ["Mock Examination Drill", "Weak Focus Areas Targeting", "Formula & Concept Review"] },
    { id: "FIT-PRO", name: "Fitness Optimization", tasks: ["Pre-Workout Nutrition", "60 Mins Weight Training", "Cardio Flush", "Mobility Stretching"] },
    { id: "COD-DEEP", name: "Coding Mastery", tasks: ["Algorithm Engineering", "Feature Build Sprint", "Codebase Review & Refactor"] },
    { id: "PROD-MAX", name: "Productivity Engine", tasks: ["Morning Planning Sync", "3 Focus Pomodoros", "Email Inbox Zero Clearance"] }
];

let globalState = {
    user: { name: "Premium User", username: "prouser", email: "user@routineaipro.com", avatar: DEFAULT_AVATAR, level: 1, xp: 120, streak: 14 },
    routines: [...PRESET_ROUTINES],
    activeRoutineId: "PROD-MAX",
    routineProgress: {},
    missedTasks: ["Hydrate & Sunlight exposure", "Journaling Reflection"], // Mock missed tasks
    timer: { instance: null, seconds: 1500, running: false },
    currentDate: new Date()
};

let analyticsReminderTimer = null;
let analyticsBarChart = null;

// ==========================================================================
// 1. LIFECYCLE INITIALIZER & SPLASH ANIMATION CONTROLLER
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
    initSplashSequence();
    renderAuthFloatingCards();
    startSmartReminders();
});

function initSplashSequence() {
    const introTasks = ["Systems Booting", "Neural Pathways Synced", "Schedule Optimized", "Ecosystem Ready"];
    const container = document.getElementById("introChecklist");
    const canvas = document.getElementById("lineCanvas");
    const ctx = canvas.getContext("2d");

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    let points = [];

    introTasks.forEach((taskText, index) => {
        setTimeout(() => {
            let el = document.createElement("div");
            el.className = "intro-task";
            el.innerHTML = `<div class="intro-chk-box">✓</div><label>${taskText}</label>`;
            container.appendChild(el);

            setTimeout(() => {
                el.classList.add("completed");
                let rect = el.getBoundingClientRect();
                let parentRect = container.getBoundingClientRect();
                points.push({ x: 30, y: (rect.top - parentRect.top) + (rect.height / 2) });

                if (points.length > 1) {
                    ctx.strokeStyle = "#C026D3";
                    ctx.lineWidth = 2;
                    ctx.shadowBlur = 15;
                    ctx.shadowColor = "#C026D3";
                    ctx.beginPath();
                    ctx.moveTo(points[points.length-2].x, points[points.length-2].y);
                    ctx.lineTo(points[points.length-1].x, points[points.length-1].y);
                    ctx.stroke();
                }
            }, 300);
        }, index * 500);
    });

    setTimeout(() => {
        document.getElementById("intro-screen").style.opacity = 0;
        setTimeout(() => {
            document.getElementById("intro-screen").classList.add("hidden");
            document.getElementById("app-container").classList.remove("hidden");
            document.getElementById("bg3d").classList.remove("hidden"); // Activate 3D background
            showPage("auth-page");
        }, 800);
    }, 3200);
}

// ==========================================================================
// NOTIFICATIONS SYSTEM (SMART REMINDERS)
// ==========================================================================
const OPENAI_API_KEY = "YOUR_OPENAI_API_KEY_HERE";
const OPENAI_MODEL = "gpt-4o-mini";

function showNotification(message, icon = "🔔") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = "toast-notification";
    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = "fadeOut 0.4s ease forwards";
        setTimeout(() => toast.remove(), 400);
    }, 4500);
}

async function toggleAIChatWindow() {
    const windowEl = document.getElementById('aiChatWindow');
    windowEl.classList.toggle('hidden');
    if (!windowEl.classList.contains('hidden')) {
        document.getElementById('aiChatInput').focus();
    }
}

function appendAIChatMessage(message, sender = 'assistant') {
    const messages = document.getElementById('aiChatMessages');
    const bubble = document.createElement('div');
    bubble.className = `ai-message ${sender === 'user' ? 'ai-user-message' : 'ai-system-message'}`;
    bubble.innerText = message;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
}

async function sendAIMessage() {
    const input = document.getElementById('aiChatInput');
    const prompt = input.value.trim();
    if (!prompt) {
        return showNotification('Please enter a question for the AI.', '⚠️');
    }
    appendAIChatMessage(prompt, 'user');
    input.value = '';
    appendAIChatMessage('Thinking...', 'assistant');

    try {
        const response = await callOpenAI(prompt);
        const lastMessage = document.querySelector('#aiChatMessages .ai-system-message:last-child');
        if (lastMessage) {
            lastMessage.innerText = response;
        }
    } catch (error) {
        const lastMessage = document.querySelector('#aiChatMessages .ai-system-message:last-child');
        if (lastMessage) lastMessage.innerText = 'There was a problem contacting OpenAI.';
        showNotification('OpenAI request failed. Check your API key and network.', '⚠️');
        console.error(error);
    }
}

async function callOpenAI(prompt) {
    if (!OPENAI_API_KEY || OPENAI_API_KEY === 'YOUR_OPENAI_API_KEY_HERE') {
        throw new Error('OpenAI API key is not configured.');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
            model: OPENAI_MODEL,
            messages: [
                { role: 'system', content: 'You are a helpful productivity assistant for RoutineAI.' },
                { role: 'user', content: prompt }
            ],
            temperature: 0.8,
            max_tokens: 300
        })
    });

    if (!response.ok) {
        const result = await response.text();
        throw new Error(`OpenAI error: ${response.status} ${result}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || 'No response from OpenAI.';
}

function startSmartReminders() {
    const reminders = [
        "AI: Time to hydrate! Drink a glass of water.",
        "AI: Your posture check - sit up straight and relax your shoulders.",
        "AI: 2 hours left in your high-focus window. Keep pushing!",
        "AI: Great job maintaining your 14-day streak!"
    ];
    // Trigger a random notification every 2 minutes for realism
    setInterval(() => {
        const text = reminders[Math.floor(Math.random() * reminders.length)];
        showNotification(text, "🤖");
    }, 120000); 
}

// ==========================================================================
// 2. AUTHENTICATION MODULE SIMULATION
// ==========================================================================
function renderAuthFloatingCards() {
    const floatWrapper = document.getElementById("floatingCards");
    const phrases = ["🚀 Streak Active!", "💻 Coding Routine: 90%", "📚 Daily Goal Met", "🧘 Focus Optimized"];
    phrases.forEach((phrase) => {
        let card = document.createElement("div");
        card.className = "floating-card glass-card";
        card.innerText = phrase;
        card.style.top = Math.random() * 80 + 10 + "%";
        card.style.left = Math.random() * 80 + 10 + "%";
        card.style.animationDelay = Math.random() * 5 + "s";
        floatWrapper.appendChild(card);
    });
}

function switchAuthTab(type) {
    document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".auth-form").forEach(f => f.classList.add("hidden"));
    
    if (type === 'login') {
        document.getElementById("tabLogin").classList.add("active");
        document.getElementById("loginForm").classList.remove("hidden");
    } else {
        document.getElementById("tabRegister").classList.add("active");
        document.getElementById("registerForm").classList.remove("hidden");
    }
}

function handleAuth(event, type) {
    event.preventDefault();
    if (type === 'register') {
        globalState.user.name = document.getElementById("regName").value;
        globalState.user.username = document.getElementById("regUser").value;
    }
    syncProfileUIElements();
    showPage("workspace-page");
    initApplicationDashboard();
    showNotification("Successfully authenticated into Premium Workspace.", "✅");
}

function simulateGoogleLogin() {
    globalState.user.name = "Google User";
    globalState.user.username = "google_pro";
    syncProfileUIElements();
    showPage("workspace-page");
    initApplicationDashboard();
    showNotification("Google SSO Login Successful.", "✅");
}

// ==========================================================================
// 3. CORE ROUTING PLATFORM ARCHITECTURE
// ==========================================================================
function showPage(pageId) {
    document.querySelectorAll(".view-section").forEach(s => s.classList.add("hidden"));
    document.getElementById(pageId).classList.remove("hidden");
}

function switchView(navElement) {
    document.querySelectorAll(".nav-item").forEach(i => i.classList.remove("active"));
    navElement.classList.add("active");

    const targetView = navElement.getAttribute("data-target");
    document.querySelectorAll(".sub-view-panel").forEach(p => p.classList.add("hidden"));
    document.getElementById(targetView).classList.remove("hidden");

    document.getElementById("currentViewTitle").innerText = navElement.querySelector("label").innerText + " Workspace";

    if (targetView === "analytics-view") {
        setTimeout(renderAnalyticsSummary, 100);
    }
    if (targetView === "calendar-view") renderCalendar();
}

function toggleSidebar() { document.getElementById("sidebar").classList.toggle("collapsed"); }
function logout() { showPage("auth-page"); }

// ==========================================================================
// 4. INTERACTIVE CHECKLIST & DASHBOARD ENGINE
// ==========================================================================
function initApplicationDashboard() {
    populateRoutineDropdowns();
    loadSelectedRoutine();
    renderPresetRoutinesTab();
    renderMissedTasks();
}

function populateRoutineDropdowns() {
    const selector = document.getElementById("routineSelector");
    selector.innerHTML = "";
    globalState.routines.forEach(r => {
        let opt = document.createElement("option");
        opt.value = r.id;
        opt.innerText = r.name;
        if(r.id === globalState.activeRoutineId) opt.selected = true;
        selector.appendChild(opt);
    });
}

function loadSelectedRoutine() {
    globalState.activeRoutineId = document.getElementById("routineSelector").value;
    const routine = globalState.routines.find(r => r.id === globalState.activeRoutineId);
    const container = document.getElementById("dashboardChecklist");
    container.innerHTML = "";

    if (!globalState.routineProgress[globalState.activeRoutineId]) {
        globalState.routineProgress[globalState.activeRoutineId] = {};
    }

    routine.tasks.forEach((task, idx) => {
        const isChecked = globalState.routineProgress[globalState.activeRoutineId][idx] ? 'checked-done' : '';
        const isCheckedInput = globalState.routineProgress[globalState.activeRoutineId][idx] ? 'checked' : '';
        
        let row = document.createElement("div");
        row.className = `interactive-task-row ${isChecked}`;
        row.innerHTML = `
            <div class="task-meta-left">
                <input type="checkbox" ${isCheckedInput} onchange="toggleTaskState(${idx}, this)">
                <label>${task}</label>
            </div>
            <span class="gold-text" style="font-size:0.75rem;">+10 XP</span>
        `;
        container.appendChild(row);
    });
    calculateRoutineCompletionMetrics();
}

function toggleTaskState(taskIdx, checkbox) {
    const row = checkbox.closest(".interactive-task-row");
    if (checkbox.checked) {
        row.classList.add("checked-done");
        globalState.routineProgress[globalState.activeRoutineId][taskIdx] = true;
        awardXP(10);
    } else {
        row.classList.remove("checked-done");
        globalState.routineProgress[globalState.activeRoutineId][taskIdx] = false;
    }
    calculateRoutineCompletionMetrics();
}

function calculateRoutineCompletionMetrics() {
    const routine = globalState.routines.find(r => r.id === globalState.activeRoutineId);
    const progressMap = globalState.routineProgress[globalState.activeRoutineId] || {};
    let total = routine.tasks.length;
    let completed = Object.values(progressMap).filter(Boolean).length;
    
    let percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    document.getElementById("routineProgressFill").style.width = percent + "%";
    document.getElementById("dashProdScore").innerText = percent + "%";

    if(percent === 100) {
        showNotification("Routine 100% Complete! Phenomenal focus.", "🌟");
    }
}

function awardXP(amount) {
    globalState.user.xp += amount;
    if (globalState.user.xp >= globalState.user.level * 100) {
        globalState.user.xp -= globalState.user.level * 100;
        globalState.user.level++;
        showNotification(`Level Up! You've reached Level ${globalState.user.level}`, "✨");
    }
    document.getElementById("userLevel").innerText = globalState.user.level;
    document.getElementById("userXP").innerText = globalState.user.xp;
}

// MISSED TASKS RECOMMENDATIONS
function renderMissedTasks() {
    const list = document.getElementById("missedTasksList");
    list.innerHTML = "";
    if (globalState.missedTasks.length === 0) {
        list.innerHTML = "<p style='color:var(--text-secondary); font-size:0.85rem'>All clear! No missed tasks.</p>";
        return;
    }
    globalState.missedTasks.forEach((task, idx) => {
        let row = document.createElement("div");
        row.className = `interactive-task-row`;
        row.innerHTML = `
            <div class="task-meta-left">
                <input type="checkbox" onchange="resolveMissedTask(${idx}, this)">
                <label>${task} <span style="color:#A78BFA; font-size: 0.7rem;">(Yesterday)</span></label>
            </div>
            <button class="btn btn-sm" style="background:transparent; border: 1px solid rgba(255,255,255,0.1); color:white" onclick="rescheduleTask(${idx})">Reschedule</button>
        `;
        list.appendChild(row);
    });
}

function resolveMissedTask(idx, checkbox) {
    if(checkbox.checked) {
        globalState.missedTasks.splice(idx, 1);
        awardXP(5);
        renderMissedTasks();
        showNotification("Missed task cleared.", "✅");
    }
}

function rescheduleTask(idx) {
    const task = globalState.missedTasks[idx];
    globalState.routines.find(r => r.id === globalState.activeRoutineId).tasks.push(task);
    globalState.missedTasks.splice(idx, 1);
    loadSelectedRoutine();
    renderMissedTasks();
    showNotification("Task added to today's active routine.", "📅");
}


// POMODORO FOCUS TIMER
function toggleTimer() {
    let tState = globalState.timer;
    const btn = document.getElementById("timerBtn");
    
    if (tState.running) {
        clearInterval(tState.instance);
        tState.running = false;
        btn.innerText = "Start Focus";
        btn.className = "btn btn-sm btn-fuchsia";
    } else {
        tState.running = true;
        btn.innerText = "Pause Timer";
        btn.className = "btn btn-sm btn-danger";
        tState.instance = setInterval(() => {
            tState.seconds--;
            updateTimerDisplay();
            if (tState.seconds <= 0) {
                clearInterval(tState.instance);
                showNotification("Focus block completed! Enjoy a break.", "⏰");
                awardXP(50);
                tState.seconds = 1500;
                tState.running = false;
                btn.innerText = "Start Focus";
                btn.className = "btn btn-sm btn-fuchsia";
                updateTimerDisplay();
            }
        }, 1000);
    }
}

function updateTimerDisplay() {
    let m = Math.floor(globalState.timer.seconds / 60);
    let s = globalState.timer.seconds % 60;
    document.getElementById("timerClock").innerText = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// ==========================================================================
// 5. CALENDAR INTEGRATION
// ==========================================================================
function renderCalendar() {
    const grid = document.getElementById("calendarGrid");
    grid.innerHTML = "";
    
    const year = globalState.currentDate.getFullYear();
    const month = globalState.currentDate.getMonth();
    
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    document.getElementById("calendarMonthLabel").innerText = `${monthNames[month]} ${year}`;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Fill blank days
    for (let i = 0; i < firstDay; i++) {
        let empty = document.createElement("div");
        empty.className = "cal-day inactive";
        grid.appendChild(empty);
    }

    const today = new Date();
    // Fill actual days
    for (let i = 1; i <= daysInMonth; i++) {
        let dayDiv = document.createElement("div");
        dayDiv.className = "cal-day";
        
        let isToday = (i === today.getDate() && month === today.getMonth() && year === today.getFullYear());
        if (isToday) dayDiv.classList.add("today");
        
        // Mocking completion metrics per day
        let mockCompletion = Math.floor(Math.random() * 40) + 60; // 60-100%
        let metricHTML = i < today.getDate() || (i === today.getDate() && isToday) ? `<span class="day-metric">${mockCompletion}%</span>` : '';

        dayDiv.innerHTML = `<strong>${i}</strong>${metricHTML}`;
        dayDiv.onclick = () => showNotification(`Viewing schedule for ${monthNames[month]} ${i}.`, "📅");
        grid.appendChild(dayDiv);
    }
}

function changeMonth(dir) {
    globalState.currentDate.setMonth(globalState.currentDate.getMonth() + dir);
    renderCalendar();
}

// ==========================================================================
// 6. ROUTINES & CUSTOM ENGINE
// ==========================================================================
function renderPresetRoutinesTab() {
    const grid = document.getElementById("presetRoutinesGrid");
    grid.innerHTML = "";
    globalState.routines.forEach(r => {
        let card = document.createElement("div");
        card.className = "glass-card routine-template-card";
        card.innerHTML = `
            <div>
                <h4>${r.name}</h4>
                <div class="routine-tags-box">
                    ${r.tasks.map(t => `<span class="rt-tag">${t}</span>`).join('')}
                </div>
            </div>
            <div class="card-actions-footer">
                <button class="btn btn-sm btn-fuchsia" style="flex:1" onclick="activatePresetRoutine('${r.id}')">Activate Setup</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

function activatePresetRoutine(id) {
    document.getElementById("routineSelector").value = id;
    switchView(document.querySelector('[data-target="dashboard-view"]'));
    loadSelectedRoutine();
    showNotification("Routine Activated Successfully.", "🚀");
}

function openCustomRoutineModal() { document.getElementById("customRoutineModal").classList.remove("hidden"); }
function closeCustomRoutineModal() { document.getElementById("customRoutineModal").classList.add("hidden"); }

function submitCustomRoutine() {
    const name = document.getElementById("customRoutineName").value;
    const tasksRaw = document.getElementById("customRoutineTasks").value;
    if(!name || !tasksRaw) return alert("Please fill standard fields");

    const newId = "CST-" + Date.now();
    const taskArr = tasksRaw.split(",").map(t => t.trim()).filter(Boolean);
    if (taskArr.length === 0) return alert("Please enter at least one task.");

    globalState.routines.push({ id: newId, name: name, tasks: taskArr });
    globalState.activeRoutineId = newId;
    populateRoutineDropdowns();
    renderPresetRoutinesTab();
    loadSelectedRoutine();
    closeCustomRoutineModal();
    document.getElementById("customRoutineName").value = "";
    document.getElementById("customRoutineTasks").value = "";
    showNotification("Custom routine added and loaded into your dashboard.", "💾");
}

// ==========================================================================
// 7. USER FRIENDLY ANALYTICS ENGINE
// ==========================================================================
function renderAnalyticsSummary() {
    const completionPercent = 82;
    const dailyScore = 92;
    const quotes = [
        "Small wins build unstoppable routines. Stay focused, stay fierce.",
        "Progress is progress, even if today only looks like 1% better.",
        "Consistency beats perfection. Show up, finish strong.",
        "Your future self will thank you for the goal you completed today."
    ];
    const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];

    document.getElementById('dailyScoreValue').innerText = `${dailyScore}%`;
    document.getElementById('goalCompletionPercentage').innerText = `${completionPercent}% Completed`;
    document.getElementById('analyticsMotivationQuote').innerText = `“${randomQuote}”`;

    const ctx = document.getElementById('weeklyBarChart').getContext('2d');
    const labels = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Today'];
    const values = [62, 100, 80, 75, 70, 72, 88];

    if (analyticsBarChart) {
        analyticsBarChart.data.labels = labels;
        analyticsBarChart.data.datasets[0].data = values;
        analyticsBarChart.update();
        return;
    }

    analyticsBarChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Productivity Index',
                data: values,
                backgroundColor: labels.map(label => label === 'Today' ? 'rgba(192, 38, 211, 0.95)' : 'rgba(139, 92, 246, 0.75)'),
                borderRadius: 12,
                borderSkipped: false,
                maxBarThickness: 38
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#fff',
                    bodyColor: '#fff'
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#c7d2fe', font: { size: 12 } }
                },
                y: {
                    beginAtZero: true,
                    max: 110,
                    grid: { color: 'rgba(255,255,255,0.08)' },
                    ticks: { color: '#c7d2fe', font: { size: 12 }, stepSize: 20 }
                }
            }
        }
    });
}

function scheduleAnalyticsReminder() {
    const timeInput = document.getElementById('analyticsReminderTime').value;
    const messageInput = document.getElementById('analyticsReminderMessage').value.trim() || 'Stay focused and finish strong!';
    const statusEl = document.getElementById('analyticsReminderStatus');

    if (!timeInput) {
        showNotification('Please select a reminder time.', '⚠️');
        return;
    }

    const [hour, minute] = timeInput.split(':').map(Number);
    const now = new Date();
    const reminderTime = new Date(now);
    reminderTime.setHours(hour, minute, 0, 0);

    if (reminderTime <= now) {
        reminderTime.setDate(reminderTime.getDate() + 1);
    }

    const delay = reminderTime - now;
    if (analyticsReminderTimer) clearTimeout(analyticsReminderTimer);

    analyticsReminderTimer = setTimeout(() => {
        showNotification(messageInput, '⏰');
        statusEl.innerText = 'Reminder sent!';
        analyticsReminderTimer = null;
    }, delay);

    const formattedTime = reminderTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    statusEl.innerText = `Reminder scheduled for ${formattedTime}.`;
    showNotification(`Reminder set for ${formattedTime}.`, '✅');
}

function exportPDFReport() {
    showNotification('Report export is a premium simulation. Your data is ready in app preview.', '📄');
}

function triggerEODOptimization() {
    const result = document.getElementById('smartScheduleResult');
    result.innerHTML = '<p>AI has optimized your schedule. Focus tomorrow\'s first session on the highest priority task.</p>';
    result.classList.remove('hidden');
    showNotification('End-of-day optimization completed.', '⚙️');
}

function triggerProfileView() {
    const profileNav = document.querySelector('[data-target="profile-view"]');
    if (profileNav) switchView(profileNav);
}

function handleAvatarUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        globalState.user.avatar = reader.result;
        document.getElementById('profileMainAvatar').src = reader.result;
        document.getElementById('headerAvatar').src = reader.result;
        showNotification('Avatar updated successfully.', '🖼️');
    };
    reader.readAsDataURL(file);
}

function triggerAvatarRemoval() {
    globalState.user.avatar = DEFAULT_AVATAR;
    document.getElementById('profileMainAvatar').src = DEFAULT_AVATAR;
    document.getElementById('headerAvatar').src = DEFAULT_AVATAR;
    showNotification('Avatar removed.', '🗑️');
}

function saveProfileSettings(event) {
    event.preventDefault();
    globalState.user.name = document.getElementById('settingName').value || globalState.user.name;
    globalState.user.username = document.getElementById('settingUser').value || globalState.user.username;
    globalState.user.email = document.getElementById('settingEmail').value || globalState.user.email;
    syncProfileUIElements();
    showNotification('Profile settings saved.', '💾');
}

function syncProfileUIElements() {
    document.getElementById('headerUsername').innerText = globalState.user.username;
    document.getElementById('profDisplayName').innerText = globalState.user.name;
    document.getElementById('profUsername').innerText = `@${globalState.user.username}`;
    document.getElementById('headerAvatar').src = globalState.user.avatar;
    document.getElementById('profileMainAvatar').src = globalState.user.avatar;
    document.getElementById('userLevel').innerText = globalState.user.level;
    document.getElementById('userXP').innerText = globalState.user.xp;
}
