const taskListEl = document.getElementById("taskList");
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const selectedDateTitle = document.getElementById("selectedDateTitle");

const prevDayBtn = document.getElementById("prevDayBtn");
const nextDayBtn = document.getElementById("nextDayBtn");
const todayBtn = document.getElementById("todayBtn");

const darkModeToggle = document.getElementById("darkModeToggle");
const notificationsToggle = document.getElementById("notificationsToggle");
const notificationTime = document.getElementById("notificationTime");
const notificationRange = document.getElementById("notificationRange");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const notifyTypeCheckboxes = document.querySelectorAll(".notifyType");

let selectedDate = new Date();

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatReadableDate(date) {
  return date.toLocaleDateString("es-ES", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

function getTasks() {
  return JSON.parse(localStorage.getItem("agendaTasks")) || {};
}

function saveTasks(tasks) {
  localStorage.setItem("agendaTasks", JSON.stringify(tasks));
}

function getSettings() {
  return JSON.parse(localStorage.getItem("agendaSettings")) || {
    darkMode: false,
    notificationsEnabled: false,
    notificationTime: "09:30",
    notificationRange: 3,
    notifyTypes: ["pending"]
  };
}

function saveSettings(settings) {
  localStorage.setItem("agendaSettings", JSON.stringify(settings));
}

function renderDate() {
  selectedDateTitle.textContent = formatReadableDate(selectedDate);
}

function renderTasks() {
  const tasks = getTasks();
  const dateKey = formatDateKey(selectedDate);
  const dayTasks = tasks[dateKey] || [];

  taskListEl.innerHTML = "";

  if (dayTasks.length === 0) {
    taskListEl.innerHTML = `<li class="empty-message">No hay tareas para este día.</li>`;
    return;
  }

  dayTasks.forEach((task, index) => {
    const li = document.createElement("li");
    li.className = "task-item";

    li.innerHTML = `
      <div class="task-left">
        <input type="checkbox" ${task.completed ? "checked" : ""} data-index="${index}" class="toggle-task" />
        <span class="task-text ${task.completed ? "completed" : ""}">${task.text}</span>
      </div>
      <div class="task-actions">
        <button class="complete-btn" data-index="${index}">
          ${task.completed ? "Desmarcar" : "Completar"}
        </button>
        <button class="delete-btn" data-index="${index}">Eliminar</button>
      </div>
    `;

    taskListEl.appendChild(li);
  });

  bindTaskEvents();
}

function bindTaskEvents() {
  document.querySelectorAll(".toggle-task").forEach((checkbox) => {
    checkbox.addEventListener("change", (e) => {
      toggleTask(parseInt(e.target.dataset.index, 10));
    });
  });

  document.querySelectorAll(".complete-btn").forEach((button) => {
    button.addEventListener("click", (e) => {
      toggleTask(parseInt(e.target.dataset.index, 10));
    });
  });

  document.querySelectorAll(".delete-btn").forEach((button) => {
    button.addEventListener("click", (e) => {
      deleteTask(parseInt(e.target.dataset.index, 10));
    });
  });
}

function addTask(text) {
  const tasks = getTasks();
  const dateKey = formatDateKey(selectedDate);

  if (!tasks[dateKey]) {
    tasks[dateKey] = [];
  }

  tasks[dateKey].push({
    text,
    completed: false,
    createdAt: new Date().toISOString()
  });

  saveTasks(tasks);
  renderTasks();
}

function toggleTask(index) {
  const tasks = getTasks();
  const dateKey = formatDateKey(selectedDate);

  if (!tasks[dateKey] || !tasks[dateKey][index]) return;

  tasks[dateKey][index].completed = !tasks[dateKey][index].completed;
  saveTasks(tasks);
  renderTasks();
}

function deleteTask(index) {
  const tasks = getTasks();
  const dateKey = formatDateKey(selectedDate);

  if (!tasks[dateKey]) return;

  tasks[dateKey].splice(index, 1);
  saveTasks(tasks);
  renderTasks();
}

function changeDay(offset) {
  const newDate = new Date(selectedDate);
  newDate.setDate(newDate.getDate() + offset);
  selectedDate = newDate;
  renderDate();
  renderTasks();
}

function loadSettingsIntoUI() {
  const settings = getSettings();
  darkModeToggle.checked = settings.darkMode;
  notificationsToggle.checked = settings.notificationsEnabled;
  notificationTime.value = settings.notificationTime;
  notificationRange.value = String(settings.notificationRange);

  notifyTypeCheckboxes.forEach((checkbox) => {
    checkbox.checked = settings.notifyTypes.includes(checkbox.value);
  });

  applyDarkMode(settings.darkMode);
}

function applyDarkMode(enabled) {
  document.body.classList.toggle("dark", enabled);
}

function requestNotificationPermission() {
  if (!("Notification" in window)) {
    alert("Este navegador no soporta notificaciones.");
    return;
  }

  Notification.requestPermission().then((permission) => {
    if (permission !== "granted") {
      alert("No se concedió permiso para notificaciones.");
    }
  });
}

function saveSettingsFromUI() {
  const notifyTypes = [...notifyTypeCheckboxes]
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.value);

  const settings = {
    darkMode: darkModeToggle.checked,
    notificationsEnabled: notificationsToggle.checked,
    notificationTime: notificationTime.value,
    notificationRange: parseInt(notificationRange.value, 10),
    notifyTypes
  };

  saveSettings(settings);
  applyDarkMode(settings.darkMode);

  if (settings.notificationsEnabled) {
    requestNotificationPermission();
  }

  alert("Ajustes guardados correctamente.");
}

function getTasksForNextDays(daysRange) {
  const tasks = getTasks();
  const results = [];

  for (let i = 0; i < daysRange; i++) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + i);

    const key = formatDateKey(date);
    const dayTasks = tasks[key] || [];

    results.push({
      date: formatReadableDate(date),
      tasks: dayTasks
    });
  }

  return results;
}

function maybeSendNotification() {
  const settings = getSettings();

  if (!settings.notificationsEnabled) return;
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const todayKey = formatDateKey(now);
  const lastNotificationKey = localStorage.getItem("lastNotificationKey");

  if (currentTime !== settings.notificationTime) return;
  if (lastNotificationKey === todayKey) return;

  const upcoming = getTasksForNextDays(settings.notificationRange);

  let lines = [];

  upcoming.forEach((day) => {
    let filtered = day.tasks;

    if (!settings.notifyTypes.includes("completed")) {
      filtered = filtered.filter((task) => !task.completed);
    }

    if (!settings.notifyTypes.includes("pending")) {
      filtered = filtered.filter((task) => task.completed);
    }

    if (filtered.length > 0) {
      const summary = filtered.map((task) => `• ${task.text}`).join(" | ");
      lines.push(`${day.date}: ${summary}`);
    }
  });

  if (lines.length === 0) return;

  const body = lines.join("\n").slice(0, 240);

  new Notification("Resumen de tareas próximas", {
    body
  });

  localStorage.setItem("lastNotificationKey", todayKey);
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = taskInput.value.trim();

  if (!text) return;

  addTask(text);
  taskInput.value = "";
});

prevDayBtn.addEventListener("click", () => changeDay(-1));
nextDayBtn.addEventListener("click", () => changeDay(1));
todayBtn.addEventListener("click", () => {
  selectedDate = new Date();
  renderDate();
  renderTasks();
});

saveSettingsBtn.addEventListener("click", saveSettingsFromUI);

renderDate();
renderTasks();
loadSettingsIntoUI();
maybeSendNotification();
setInterval(maybeSendNotification, 30000);
