const notesTab = document.getElementById('notesTab');
const todosTab = document.getElementById('todosTab');
const notesSection = document.getElementById('notesSection');
const todosSection = document.getElementById('todosSection');
const notesList = document.getElementById('notesList');
const todoList = document.getElementById('todoList');
const noteForm = document.getElementById('noteForm');
const todoForm = document.getElementById('todoForm');
const noteIdInput = document.getElementById('noteId');
const noteTitleInput = document.getElementById('noteTitle');
const noteContentInput = document.getElementById('noteContent');
const noteImageInput = document.getElementById('noteImage');
const cancelEditButton = document.getElementById('cancelEdit');
const toast = document.getElementById('toast');
const todoTitleInput = document.getElementById('todoTitle');
const todoDescriptionInput = document.getElementById('todoDescription');

function showToast(message, type = 'info') {
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.remove('hidden');
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.add('hidden'), 3000);
}

function switchTab(tab) {
  const isNotes = tab === 'notes';
  notesTab.classList.toggle('active', isNotes);
  todosTab.classList.toggle('active', !isNotes);
  notesSection.classList.toggle('active', isNotes);
  todosSection.classList.toggle('active', !isNotes);
}

async function fetchNotes() {
  const res = await fetch('/api/notes');
  return res.ok ? res.json() : [];
}

async function fetchTodos() {
  const res = await fetch('/api/todos');
  return res.ok ? res.json() : [];
}

function createNoteCard(note) {
  const card = document.createElement('article');
  card.className = 'card note-card';
  card.innerHTML = `
    <div class="note-header">
      <h3>${escapeHtml(note.title)}</h3>
      <div class="note-actions">
        <button class="small" data-action="copy-note" data-id="${note.id}">Copy text</button>
        <button class="small" data-action="edit-note" data-id="${note.id}">Edit</button>
        <button class="small danger" data-action="delete-note" data-id="${note.id}">Delete</button>
      </div>
    </div>
    <p>${escapeHtml(note.content).replace(/\n/g, '<br/>')}</p>
    ${note.image ? `<div class="image-wrapper"><img src="${note.image}" alt="Note attachment"/><button class="small" data-action="copy-image" data-image="${note.image}">Copy image</button></div>` : ''}
    <small>Updated: ${new Date(note.updatedAt).toLocaleString()}</small>
  `;

  card.addEventListener('click', async (event) => {
    const action = event.target.dataset.action;
    if (!action) return;
    const id = event.target.dataset.id;

    if (action === 'edit-note') {
      startEditingNote(note);
    }
    if (action === 'delete-note') {
      deleteNote(id);
    }
    if (action === 'copy-note') {
      copyText(note);
    }
    if (action === 'copy-image') {
      copyImage(note.image);
    }
  });

  return card;
}

function createTodoCard(todo) {
  const card = document.createElement('article');
  card.className = 'card todo-card';
  card.innerHTML = `
    <div class="todo-top">
      <label class="todo-checkbox">
        <input type="checkbox" data-id="${todo.id}" ${todo.done ? 'checked' : ''} />
        <span>${escapeHtml(todo.title)}</span>
      </label>
      <button class="small danger" data-action="delete-todo" data-id="${todo.id}">Delete</button>
    </div>
    ${todo.description ? `<p>${escapeHtml(todo.description).replace(/\n/g, '<br/>')}</p>` : ''}
    <small>${todo.done ? 'Completed' : 'Pending'} • Updated: ${new Date(todo.updatedAt).toLocaleString()}</small>
  `;

  card.addEventListener('change', (event) => {
    if (event.target.matches('input[type="checkbox"]')) {
      toggleTodoDone(event.target.dataset.id, event.target.checked);
    }
  });

  card.addEventListener('click', (event) => {
    if (event.target.dataset.action === 'delete-todo') {
      deleteTodo(event.target.dataset.id);
    }
  });

  return card;
}

function renderNotes(notes) {
  notesList.innerHTML = '';
  if (!notes.length) {
    notesList.innerHTML = '<div class="empty-state">No notes yet. Add a note above to get started.</div>';
    return;
  }
  notes.forEach((note) => notesList.appendChild(createNoteCard(note)));
}

function renderTodos(todos) {
  todoList.innerHTML = '';
  if (!todos.length) {
    todoList.innerHTML = '<div class="empty-state">No todos yet. Add a task above to get started.</div>';
    return;
  }
  todos.forEach((todo) => todoList.appendChild(createTodoCard(todo)));
}

function resetNoteForm() {
  noteIdInput.value = '';
  noteTitleInput.value = '';
  noteContentInput.value = '';
  noteImageInput.value = '';
  cancelEditButton.classList.add('hidden');
  document.getElementById('saveNote').textContent = 'Save note';
}

async function startEditingNote(note) {
  noteIdInput.value = note.id;
  noteTitleInput.value = note.title;
  noteContentInput.value = note.content;
  cancelEditButton.classList.remove('hidden');
  document.getElementById('saveNote').textContent = 'Update note';
  notesSection.scrollIntoView({ behavior: 'smooth' });
}

async function copyText(note) {
  try {
    await navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
    showToast('Note text copied to clipboard.');
  } catch (error) {
    showToast('Unable to copy text. Please copy manually.', 'error');
  }
}

async function copyImage(imageUrl) {
  if (!navigator.clipboard || !window.ClipboardItem) {
    showToast('Image copy is not supported by your browser.', 'error');
    return;
  }

  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    showToast('Image copied to clipboard.');
  } catch (error) {
    showToast('Unable to copy image. Try saving or opening it first.', 'error');
  }
}

async function createOrUpdateNote(event) {
  event.preventDefault();
  const noteId = noteIdInput.value;
  const title = noteTitleInput.value.trim();
  const content = noteContentInput.value.trim();

  if (!title && !content && !noteImageInput.files.length) {
    showToast('Add a title, content, or image before saving.', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('content', content);
  if (noteImageInput.files.length > 0) {
    formData.append('image', noteImageInput.files[0]);
  }

  const method = noteId ? 'PUT' : 'POST';
  const endpoint = noteId ? `/api/notes/${noteId}` : '/api/notes';

  try {
    const res = await fetch(endpoint, { method, body: formData });
    if (!res.ok) throw new Error('Unable to save note');
    await loadNotes();
    resetNoteForm();
    showToast(noteId ? 'Note updated successfully.' : 'Note created successfully.');
  } catch (error) {
    showToast('Failed to save note.', 'error');
  }
}

async function deleteNote(id) {
  if (!confirm('Delete this note?')) return;
  try {
    const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    await loadNotes();
    showToast('Note deleted.');
  } catch (error) {
    showToast('Unable to delete note.', 'error');
  }
}

async function createTodo(event) {
  event.preventDefault();
  const title = todoTitleInput.value.trim();
  const description = todoDescriptionInput.value.trim();
  if (!title) {
    showToast('Enter a task title before adding.', 'error');
    return;
  }

  try {
    const res = await fetch('/api/todos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description })
    });
    if (!res.ok) throw new Error('Unable to add todo');
    todoTitleInput.value = '';
    todoDescriptionInput.value = '';
    await loadTodos();
    showToast('Todo added.');
  } catch (error) {
    showToast('Unable to add todo.', 'error');
  }
}

async function toggleTodoDone(id, done) {
  try {
    const res = await fetch(`/api/todos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done })
    });
    if (!res.ok) throw new Error('Unable to update todo');
    await loadTodos();
  } catch (error) {
    showToast('Unable to update todo.', 'error');
  }
}

async function deleteTodo(id) {
  if (!confirm('Delete this todo?')) return;
  try {
    const res = await fetch(`/api/todos/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Unable to delete todo');
    await loadTodos();
    showToast('Todo deleted.');
  } catch (error) {
    showToast('Unable to delete todo.', 'error');
  }
}

async function loadNotes() {
  const notes = await fetchNotes();
  renderNotes(notes);
}

async function loadTodos() {
  const todos = await fetchTodos();
  renderTodos(todos);
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

notesTab.addEventListener('click', () => switchTab('notes'));
todosTab.addEventListener('click', () => switchTab('todos'));
noteForm.addEventListener('submit', createOrUpdateNote);
cancelEditButton.addEventListener('click', resetNoteForm);
todoForm.addEventListener('submit', createTodo);

loadNotes();
loadTodos();
