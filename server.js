const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const app = express();
const port = process.env.PORT || 3000;

const dataPath = path.join(__dirname, 'data', 'store.json');
const uploadsDir = path.join(__dirname, 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    cb(null, safeName);
  }
});
const upload = multer({ storage });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));

function initializeStore() {
  if (!fs.existsSync(dataPath)) {
    const initial = { notes: [], todos: [] };
    fs.writeFileSync(dataPath, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function loadStore() {
  initializeStore();
  const raw = fs.readFileSync(dataPath, 'utf8');
  return JSON.parse(raw);
}

function saveStore(store) {
  fs.writeFileSync(dataPath, JSON.stringify(store, null, 2), 'utf8');
}

function generateId() {
  return `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

app.get('/api/notes', (req, res) => {
  const store = loadStore();
  res.json(store.notes);
});

app.post('/api/notes', upload.single('image'), (req, res) => {
  const store = loadStore();
  const note = {
    id: generateId(),
    title: req.body.title || 'Untitled note',
    content: req.body.content || '',
    image: req.file ? `/uploads/${req.file.filename}` : null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  store.notes.unshift(note);
  saveStore(store);
  res.status(201).json(note);
});

app.put('/api/notes/:id', upload.single('image'), (req, res) => {
  const store = loadStore();
  const note = store.notes.find((item) => item.id === req.params.id);
  if (!note) {
    return res.status(404).json({ error: 'Note not found' });
  }
  note.title = req.body.title || note.title;
  note.content = req.body.content || note.content;
  if (req.file) {
    note.image = `/uploads/${req.file.filename}`;
  }
  note.updatedAt = new Date().toISOString();
  saveStore(store);
  res.json(note);
});

app.delete('/api/notes/:id', (req, res) => {
  const store = loadStore();
  const index = store.notes.findIndex((item) => item.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Note not found' });
  }
  store.notes.splice(index, 1);
  saveStore(store);
  res.status(204).end();
});

app.get('/api/todos', (req, res) => {
  const store = loadStore();
  res.json(store.todos);
});

app.post('/api/todos', (req, res) => {
  const store = loadStore();
  const todo = {
    id: generateId(),
    title: req.body.title || 'Untitled todo',
    description: req.body.description || '',
    done: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  store.todos.unshift(todo);
  saveStore(store);
  res.status(201).json(todo);
});

app.put('/api/todos/:id', (req, res) => {
  const store = loadStore();
  const todo = store.todos.find((item) => item.id === req.params.id);
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  if (typeof req.body.done === 'boolean') {
    todo.done = req.body.done;
  }
  todo.title = req.body.title || todo.title;
  todo.description = req.body.description || todo.description;
  todo.updatedAt = new Date().toISOString();
  saveStore(store);
  res.json(todo);
});

app.delete('/api/todos/:id', (req, res) => {
  const store = loadStore();
  const index = store.todos.findIndex((item) => item.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  store.todos.splice(index, 1);
  saveStore(store);
  res.status(204).end();
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

initializeStore();
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
