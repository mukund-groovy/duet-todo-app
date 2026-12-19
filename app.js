(function () {
  "use strict";

  const STORAGE_KEY = "todo-app.todos";
  const FILTER_KEY = "todo-app.filter";
  const FILTERS = ["all", "active", "completed"];

  // ---------- Storage ----------

  function loadTodos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((t) => t && typeof t.text === "string" && t.text.trim() !== "")
        .map((t) => ({
          id: typeof t.id === "string" ? t.id : makeId(),
          text: t.text.trim(),
          completed: Boolean(t.completed),
          createdAt: typeof t.createdAt === "number" ? t.createdAt : Date.now(),
        }));
    } catch (err) {
      console.warn("Could not read saved todos:", err);
      return [];
    }
  }

  function saveTodos() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch (err) {
      console.warn("Could not save todos:", err);
    }
  }

  function loadFilter() {
    try {
      const f = localStorage.getItem(FILTER_KEY);
      return FILTERS.includes(f) ? f : "all";
    } catch (err) {
      return "all";
    }
  }

  function saveFilter() {
    try {
      localStorage.setItem(FILTER_KEY, filter);
    } catch (err) {
      /* ignore */
    }
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  // ---------- State ----------

  let todos = loadTodos();
  let filter = loadFilter();
  let editingId = null;

  function addTodo(text) {
    const value = text.trim();
    if (!value) return false;
    todos.push({ id: makeId(), text: value, completed: false, createdAt: Date.now() });
    commit();
    return true;
  }

  function toggleTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    todo.completed = !todo.completed;
    commit();
  }

  function updateTodo(id, text) {
    const value = text.trim();
    if (!value) {
      deleteTodo(id);
      return;
    }
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    todo.text = value;
    commit();
  }

  function deleteTodo(id) {
    todos = todos.filter((t) => t.id !== id);
    commit();
  }

  function toggleAll(completed) {
    todos.forEach((t) => {
      t.completed = completed;
    });
    commit();
  }

  function clearCompleted() {
    todos = todos.filter((t) => !t.completed);
    commit();
  }

  function setFilter(next) {
    if (!FILTERS.includes(next)) return;
    filter = next;
    saveFilter();
    render();
  }

  function commit() {
    saveTodos();
    render();
  }

  function visibleTodos() {
    if (filter === "active") return todos.filter((t) => !t.completed);
    if (filter === "completed") return todos.filter((t) => t.completed);
    return todos;
  }

  // ---------- DOM ----------

  const form = document.getElementById("new-todo-form");
  const input = document.getElementById("new-todo-input");
  const list = document.getElementById("todo-list");
  const emptyState = document.getElementById("empty-state");
  const toolbar = document.getElementById("toolbar");
  const toggleAllBox = document.getElementById("toggle-all");
  const footer = document.getElementById("footer");
  const count = document.getElementById("count");
  const clearBtn = document.getElementById("clear-completed");
  const filterButtons = Array.from(document.querySelectorAll(".filter"));

  function render() {
    const items = visibleTodos();
    const activeCount = todos.filter((t) => !t.completed).length;
    const completedCount = todos.length - activeCount;

    list.replaceChildren(...items.map(renderItem));

    // Empty state
    if (todos.length === 0) {
      emptyState.textContent = "Nothing here yet. Add your first task above.";
      emptyState.hidden = false;
    } else if (items.length === 0) {
      emptyState.textContent =
        filter === "active" ? "No active tasks. Nice work!" : "No completed tasks yet.";
      emptyState.hidden = false;
    } else {
      emptyState.hidden = true;
    }

    toolbar.hidden = todos.length === 0;
    footer.hidden = todos.length === 0;
    toggleAllBox.checked = todos.length > 0 && activeCount === 0;

    count.textContent = activeCount + (activeCount === 1 ? " item left" : " items left");
    clearBtn.disabled = completedCount === 0;

    filterButtons.forEach((btn) => {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    // Focus the edit box if we're editing
    if (editingId) {
      const editBox = list.querySelector(".edit-input");
      if (editBox) {
        editBox.focus();
        editBox.setSelectionRange(editBox.value.length, editBox.value.length);
      }
    }
  }

  function renderItem(todo) {
    const li = document.createElement("li");
    li.className = "todo-item" + (todo.completed ? " is-completed" : "");
    li.dataset.id = todo.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-item__toggle";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", "Mark \"" + todo.text + "\" as " + (todo.completed ? "not done" : "done"));
    li.appendChild(checkbox);

    if (editingId === todo.id) {
      const edit = document.createElement("input");
      edit.type = "text";
      edit.className = "edit-input";
      edit.value = todo.text;
      edit.maxLength = 200;
      edit.setAttribute("aria-label", "Edit task");
      li.appendChild(edit);
      return li;
    }

    const text = document.createElement("span");
    text.className = "todo-item__text";
    text.textContent = todo.text; // textContent keeps user input safe from HTML injection
    text.title = "Double-click to edit";
    li.appendChild(text);

    const actions = document.createElement("div");
    actions.className = "todo-item__actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "icon-btn todo-item__edit";
    editBtn.textContent = "Edit";
    actions.appendChild(editBtn);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-btn icon-btn--danger todo-item__delete";
    delBtn.textContent = "Delete";
    delBtn.setAttribute("aria-label", "Delete \"" + todo.text + "\"");
    actions.appendChild(delBtn);

    li.appendChild(actions);
    return li;
  }

  function startEditing(id) {
    editingId = id;
    render();
  }

  function finishEditing(save) {
    if (!editingId) return;
    const id = editingId;
    const box = list.querySelector(".edit-input");
    editingId = null;
    if (save && box) {
      updateTodo(id, box.value);
    } else {
      render();
    }
  }

  // ---------- Events ----------

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (addTodo(input.value)) {
      input.value = "";
    }
    input.focus();
  });

  list.addEventListener("change", (e) => {
    if (e.target.classList.contains("todo-item__toggle")) {
      const id = e.target.closest(".todo-item").dataset.id;
      toggleTodo(id);
    }
  });

  list.addEventListener("click", (e) => {
    const item = e.target.closest(".todo-item");
    if (!item) return;
    const id = item.dataset.id;
    if (e.target.classList.contains("todo-item__delete")) {
      deleteTodo(id);
    } else if (e.target.classList.contains("todo-item__edit")) {
      startEditing(id);
    }
  });

  list.addEventListener("dblclick", (e) => {
    if (e.target.classList.contains("todo-item__text")) {
      startEditing(e.target.closest(".todo-item").dataset.id);
    }
  });

  list.addEventListener("keydown", (e) => {
    if (!e.target.classList.contains("edit-input")) return;
    if (e.key === "Enter") {
      e.preventDefault();
      finishEditing(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      finishEditing(false);
    }
  });

  list.addEventListener("focusout", (e) => {
    if (e.target.classList.contains("edit-input")) {
      finishEditing(true);
    }
  });

  toggleAllBox.addEventListener("change", () => {
    toggleAll(toggleAllBox.checked);
  });

  clearBtn.addEventListener("click", clearCompleted);

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => setFilter(btn.dataset.filter));
  });

  // Keep multiple open tabs in sync
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      todos = loadTodos();
      render();
    }
  });

  render();
})();
