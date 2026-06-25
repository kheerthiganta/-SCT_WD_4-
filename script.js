const STORAGE_KEY = "skillcraft-task04-todos";
const THEME_KEY = "skillcraft-task04-theme";

const taskForm = document.querySelector("#task-form");
const taskIdInput = document.querySelector("#task-id");
const titleInput = document.querySelector("#task-title");
const listInput = document.querySelector("#task-list");
const assigneeInput = document.querySelector("#task-assignee");
const priorityInput = document.querySelector("#task-priority");
const statusInput = document.querySelector("#task-status");
const repeatInput = document.querySelector("#task-repeat");
const reminderInput = document.querySelector("#task-reminder");
const effortInput = document.querySelector("#task-effort");
const labelInput = document.querySelector("#task-label");
const dateInput = document.querySelector("#task-date");
const timeInput = document.querySelector("#task-time");
const notesInput = document.querySelector("#task-notes");
const submitButton = document.querySelector("#submit-task");
const cancelEditButton = document.querySelector("#cancel-edit");
const tasksContainer = document.querySelector("#tasks");
const emptyState = document.querySelector("#empty-state");
const totalCount = document.querySelector("#total-count");
const openCount = document.querySelector("#open-count");
const doneCount = document.querySelector("#done-count");
const searchInput = document.querySelector("#search-tasks");
const sortInput = document.querySelector("#sort-tasks");
const filterButtons = document.querySelectorAll(".filter-button");
const listTabs = document.querySelector("#list-tabs");
const memberTabs = document.querySelector("#member-tabs");
const listOptions = document.querySelector("#list-options");
const memberOptions = document.querySelector("#member-options");
const shareBoardButton = document.querySelector("#share-board");
const exportBoardButton = document.querySelector("#export-board");
const importBoardButton = document.querySelector("#import-board");
const printBoardButton = document.querySelector("#print-board");
const clearDoneButton = document.querySelector("#clear-done");
const importFileInput = document.querySelector("#import-file");
const themeButtons = document.querySelectorAll(".theme-button");

let tasks = loadTasks().map(normalizeTask);
let currentFilter = "all";
let currentList = "all";
let currentMember = "all";

const priorityRank = {
  critical: 0,
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3
};

const effortRank = {
  quick: 0,
  focus: 1,
  deep: 2
};

const statusRank = {
  todo: 0,
  doing: 1,
  review: 2,
  waiting: 3,
  blocked: 4,
  done: 5
};

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function normalizeTask(task) {
  return {
    id: task.id || createId(),
    title: task.title || "",
    list: task.list || "Personal",
    assignee: task.assignee || "Me",
    priority: task.priority || "normal",
    status: task.status || (task.completed ? "done" : "todo"),
    repeat: task.repeat || "none",
    reminder: task.reminder || "none",
    effort: task.effort || "quick",
    label: task.label || "none",
    date: task.date || "",
    time: task.time || "",
    notes: task.notes || "",
    completed: Boolean(task.completed || task.status === "done"),
    createdAt: task.createdAt || new Date().toISOString()
  };
}

function createId() {
  return window.crypto && window.crypto.randomUUID
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createTask(values) {
  return normalizeTask({
    id: createId(),
    ...values,
    completed: values.status === "done",
    createdAt: new Date().toISOString()
  });
}

function normalized(value) {
  return String(value || "").trim().toLowerCase();
}

function uniqueValues(key) {
  const values = tasks.map((task) => task[key]).filter(Boolean);
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function isDone(task) {
  return task.completed || task.status === "done";
}

function isOverdue(task) {
  return task.date && task.date < todayKey() && !isDone(task);
}

function isUpcoming(task) {
  return task.date && task.date > todayKey() && !isDone(task);
}

function titleCase(value) {
  return String(value || "").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function labelFor(value) {
  const labels = {
    "10min": "10 Min Before",
    "1hour": "1 Hour Before",
    "1day": "1 Day Before",
    due: "At Due Time",
    quick: "Quick Win",
    focus: "Focus Block",
    deep: "Deep Work"
  };
  return labels[value] || titleCase(value);
}

function formatDue(task) {
  if (!task.date && !task.time) {
    return "No due date";
  }

  if (task.date && task.time) {
    const due = new Date(`${task.date}T${task.time}`);
    return due.toLocaleString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  if (task.date) {
    const due = new Date(`${task.date}T00:00`);
    return due.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  return `Today at ${task.time}`;
}

function taskMatchesView(task) {
  const query = normalized(searchInput.value);
  const matchesFilter =
    currentFilter === "all" ||
    (currentFilter === "active" && !isDone(task)) ||
    (currentFilter === "completed" && isDone(task)) ||
    (currentFilter === "today" && task.date === todayKey()) ||
    (currentFilter === "upcoming" && isUpcoming(task)) ||
    (currentFilter === "overdue" && isOverdue(task)) ||
    (currentFilter === "premium" && task.label === "premium") ||
    (currentFilter === "priority" && ["critical", "urgent", "high"].includes(task.priority));
  const matchesList = currentList === "all" || task.list === currentList;
  const matchesMember = currentMember === "all" || task.assignee === currentMember;
  const matchesSearch =
    !query ||
    normalized(task.title).includes(query) ||
    normalized(task.list).includes(query) ||
    normalized(task.assignee).includes(query) ||
    normalized(task.priority).includes(query) ||
    normalized(task.status).includes(query) ||
    normalized(task.reminder).includes(query) ||
    normalized(task.effort).includes(query) ||
    normalized(task.label).includes(query) ||
    normalized(task.notes).includes(query);

  return matchesFilter && matchesList && matchesMember && matchesSearch;
}

function renderTabs() {
  const lists = uniqueValues("list");
  const members = uniqueValues("assignee");
  listTabs.innerHTML = "";
  memberTabs.innerHTML = "";
  listOptions.innerHTML = "";
  memberOptions.innerHTML = "";

  listTabs.append(buildTab("all", "All lists", currentList));
  lists.forEach((list) => {
    listTabs.append(buildTab(list, list, currentList));
    listOptions.append(buildOption(list));
  });

  memberTabs.append(buildTab("all", "Everyone", currentMember));
  members.forEach((member) => {
    memberTabs.append(buildTab(member, member, currentMember));
    memberOptions.append(buildOption(member));
  });

  if (currentList !== "all" && !lists.includes(currentList)) {
    currentList = "all";
  }
  if (currentMember !== "all" && !members.includes(currentMember)) {
    currentMember = "all";
  }
}

function buildTab(value, label, activeValue) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `tab-button${activeValue === value ? " active" : ""}`;
  button.textContent = label;
  button.dataset.value = value;
  return button;
}

function buildOption(value) {
  const option = document.createElement("option");
  option.value = value;
  return option;
}

function compareTasks(a, b) {
  const sortMode = sortInput.value;
  if (sortMode === "priority") {
    return priorityRank[a.priority] - priorityRank[b.priority] || compareDue(a, b);
  }
  if (sortMode === "person") {
    return a.assignee.localeCompare(b.assignee) || compareDue(a, b);
  }
  if (sortMode === "status") {
    return statusRank[a.status] - statusRank[b.status] || compareDue(a, b);
  }
  if (sortMode === "effort") {
    return effortRank[a.effort] - effortRank[b.effort] || compareDue(a, b);
  }
  if (sortMode === "date") {
    return compareDue(a, b);
  }

  return Number(isDone(a)) - Number(isDone(b)) ||
    priorityRank[a.priority] - priorityRank[b.priority] ||
    compareDue(a, b);
}

function compareDue(a, b) {
  const aDue = `${a.date || "9999-12-31"} ${a.time || "23:59"}`;
  const bDue = `${b.date || "9999-12-31"} ${b.time || "23:59"}`;
  return aDue.localeCompare(bDue);
}

function renderTasks() {
  renderTabs();
  tasksContainer.innerHTML = "";

  const visibleTasks = tasks.filter(taskMatchesView).sort(compareTasks);

  visibleTasks.forEach((task) => {
    const card = document.createElement("article");
    card.className = `task-card${isDone(task) ? " completed" : ""}`;
    card.dataset.id = task.id;

    card.innerHTML = `
      <input class="complete-toggle" type="checkbox" aria-label="Mark ${escapeHtml(task.title)} complete" ${isDone(task) ? "checked" : ""}>
      <div class="task-body">
        <div class="task-title-row">
          <h2 class="task-title">${escapeHtml(task.title)}</h2>
          <span class="list-badge">${escapeHtml(task.list)}</span>
          <span class="person-badge">${escapeHtml(task.assignee)}</span>
          <span class="priority-badge ${escapeHtml(task.priority)}">${escapeHtml(titleCase(task.priority))}</span>
          <span class="status-badge ${escapeHtml(task.status)}">${escapeHtml(titleCase(task.status))}</span>
          <span class="effort-badge ${escapeHtml(task.effort)}">${escapeHtml(labelFor(task.effort))}</span>
          ${task.label !== "none" ? `<span class="label-badge ${escapeHtml(task.label)}">${escapeHtml(titleCase(task.label))}</span>` : ""}
          ${task.repeat !== "none" ? `<span class="repeat-badge">${escapeHtml(titleCase(task.repeat))}</span>` : ""}
          ${task.reminder !== "none" ? `<span class="reminder-badge">${escapeHtml(labelFor(task.reminder))}</span>` : ""}
        </div>
        <p class="task-meta">${escapeHtml(formatDue(task))}${isOverdue(task) ? " - Overdue" : ""}</p>
        ${task.notes ? `<p class="task-notes">${escapeHtml(task.notes)}</p>` : ""}
      </div>
      <div class="task-actions">
        <button class="icon-button edit" type="button" title="Edit task" aria-label="Edit ${escapeHtml(task.title)}">Edit</button>
        <button class="icon-button delete" type="button" title="Delete task" aria-label="Delete ${escapeHtml(task.title)}">Del</button>
      </div>
    `;

    tasksContainer.append(card);
  });

  emptyState.hidden = visibleTasks.length > 0;
  totalCount.textContent = tasks.length;
  openCount.textContent = tasks.filter((task) => !isDone(task)).length;
  doneCount.textContent = tasks.filter(isDone).length;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function resetForm() {
  taskForm.reset();
  taskIdInput.value = "";
  listInput.value = "Personal";
  assigneeInput.value = "Me";
  priorityInput.value = "normal";
  statusInput.value = "todo";
  repeatInput.value = "none";
  reminderInput.value = "none";
  effortInput.value = "quick";
  labelInput.value = "none";
  submitButton.textContent = "Add task";
  cancelEditButton.hidden = true;
}

function getFormValues() {
  return {
    title: titleInput.value.trim(),
    list: listInput.value.trim() || "Personal",
    assignee: assigneeInput.value.trim() || "Me",
    priority: priorityInput.value,
    status: statusInput.value,
    repeat: repeatInput.value,
    reminder: reminderInput.value,
    effort: effortInput.value,
    label: labelInput.value,
    date: dateInput.value,
    time: timeInput.value,
    notes: notesInput.value.trim()
  };
}

function fillForm(task) {
  taskIdInput.value = task.id;
  titleInput.value = task.title;
  listInput.value = task.list;
  assigneeInput.value = task.assignee;
  priorityInput.value = task.priority;
  statusInput.value = task.status;
  repeatInput.value = task.repeat;
  reminderInput.value = task.reminder;
  effortInput.value = task.effort;
  labelInput.value = task.label;
  dateInput.value = task.date;
  timeInput.value = task.time;
  notesInput.value = task.notes;
  submitButton.textContent = "Save changes";
  cancelEditButton.hidden = false;
  titleInput.focus();
}

function boardSummary() {
  const visibleTasks = tasks.filter(taskMatchesView).sort(compareTasks);
  const lines = visibleTasks.map((task, index) => {
    const check = isDone(task) ? "[done]" : "[open]";
    const due = task.date || task.time ? ` due ${formatDue(task)}` : "";
    const label = task.label !== "none" ? ` - ${titleCase(task.label)}` : "";
    return `${index + 1}. ${check} ${task.title} - ${task.assignee} - ${titleCase(task.priority)} - ${labelFor(task.effort)}${label}${due}`;
  });

  return `Gang Task Board\nOpen: ${openCount.textContent} | Done: ${doneCount.textContent}\n\n${lines.join("\n") || "No tasks in this view."}`;
}

async function shareBoard() {
  const text = boardSummary();
  if (navigator.share) {
    await navigator.share({ title: "Gang Task Board", text });
    return;
  }

  await navigator.clipboard.writeText(text);
  shareBoardButton.textContent = "Copied";
  window.setTimeout(() => {
    shareBoardButton.textContent = "Share board";
  }, 1400);
}

function exportBoard() {
  const payload = {
    app: "SkillCraft Task 04 To-Do",
    exportedAt: new Date().toISOString(),
    tasks
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `gang-task-board-${todayKey()}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function importBoard(file) {
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const payload = JSON.parse(reader.result);
      const importedTasks = Array.isArray(payload) ? payload : payload.tasks;
      if (!Array.isArray(importedTasks)) {
        throw new Error("Invalid task file");
      }

      const existingIds = new Set(tasks.map((task) => task.id));
      const merged = importedTasks.map(normalizeTask).map((task) => ({
        ...task,
        id: existingIds.has(task.id) ? createId() : task.id
      }));
      tasks = [...merged, ...tasks];
      saveTasks();
      renderTasks();
    } catch {
      alert("This file could not be imported. Please choose a valid task board JSON file.");
    } finally {
      importFileInput.value = "";
    }
  });
  reader.readAsText(file);
}

function applyTheme(theme) {
  const safeTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = safeTheme;
  localStorage.setItem(THEME_KEY, safeTheme);

  themeButtons.forEach((button) => {
    const isActive = button.dataset.theme === safeTheme;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function clearDoneTasks() {
  const completedCount = tasks.filter(isDone).length;
  if (!completedCount) {
    clearDoneButton.textContent = "Nothing done";
    window.setTimeout(() => {
      clearDoneButton.textContent = "Clear done";
    }, 1400);
    return;
  }

  tasks = tasks.filter((task) => !isDone(task));
  saveTasks();
  renderTasks();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formValues = getFormValues();
  if (!formValues.title) {
    titleInput.focus();
    return;
  }

  const editingId = taskIdInput.value;
  if (editingId) {
    tasks = tasks.map((task) => task.id === editingId
      ? normalizeTask({ ...task, ...formValues, completed: formValues.status === "done" })
      : task);
  } else {
    tasks.unshift(createTask(formValues));
  }

  saveTasks();
  resetForm();
  renderTasks();
});

tasksContainer.addEventListener("click", (event) => {
  const card = event.target.closest(".task-card");
  if (!card) {
    return;
  }

  const task = tasks.find((item) => item.id === card.dataset.id);
  if (!task) {
    return;
  }

  if (event.target.matches(".complete-toggle")) {
    task.completed = event.target.checked;
    task.status = event.target.checked ? "done" : "todo";
    saveTasks();
    renderTasks();
  }

  if (event.target.closest(".edit")) {
    fillForm(task);
  }

  if (event.target.closest(".delete")) {
    tasks = tasks.filter((item) => item.id !== task.id);
    saveTasks();
    renderTasks();
  }
});

listTabs.addEventListener("click", (event) => {
  const button = event.target.closest(".tab-button");
  if (!button) {
    return;
  }

  currentList = button.dataset.value;
  renderTasks();
});

memberTabs.addEventListener("click", (event) => {
  const button = event.target.closest(".tab-button");
  if (!button) {
    return;
  }

  currentMember = button.dataset.value;
  renderTasks();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    currentFilter = button.dataset.filter;
    renderTasks();
  });
});

searchInput.addEventListener("input", renderTasks);
sortInput.addEventListener("change", renderTasks);
cancelEditButton.addEventListener("click", resetForm);
shareBoardButton.addEventListener("click", shareBoard);
exportBoardButton.addEventListener("click", exportBoard);
importBoardButton.addEventListener("click", () => importFileInput.click());
importFileInput.addEventListener("change", () => importBoard(importFileInput.files[0]));
printBoardButton.addEventListener("click", () => window.print());
clearDoneButton.addEventListener("click", clearDoneTasks);
themeButtons.forEach((button) => {
  button.addEventListener("click", () => applyTheme(button.dataset.theme));
});

if (!tasks.length) {
  tasks = [
    createTask({
      title: "Create internship task submission",
      list: "Work",
      assignee: "Me",
      priority: "high",
      status: "doing",
      repeat: "none",
      reminder: "1hour",
      effort: "focus",
      label: "premium",
      date: "",
      time: "",
      notes: "Add, edit, complete, organize, schedule, and share tasks."
    }),
    createTask({
      title: "Plan weekend hangout",
      list: "Friends",
      assignee: "Everyone",
      priority: "normal",
      status: "todo",
      repeat: "weekly",
      reminder: "none",
      effort: "quick",
      label: "none",
      date: todayKey(),
      time: "",
      notes: "Use the share button to send this board to the group."
    })
  ];
  saveTasks();
}

applyTheme(localStorage.getItem(THEME_KEY) || "light");
resetForm();
renderTasks();
