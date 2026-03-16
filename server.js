const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve the existing static site (index.html, etc.)
const staticRoot = path.join(__dirname, '..');
app.use(express.static(staticRoot));

// Ensure uploads directory exists (will be served statically as well)
const uploadsDir = path.join(staticRoot, 'uploads', 'assignments');
fs.mkdirSync(uploadsDir, { recursive: true });

// Multer storage config for assignments
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_');
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + '-' + safeName);
  }
});

const upload = multer({ storage });

// --- In-memory demo data (replace with DB later if needed) ---
let forumPosts = [];
let dictionary = [
  { id: 1, word: 'ლმობიერი', definition: 'შემბრალებელი, გულჩვილი.' },
  { id: 2, word: 'ნუკრი', definition: 'შველის (ან ირმის) ნაშიერი.' },
  { id: 3, word: 'აბჯარი', definition: 'მეომრის დამცავი აღჭურვილობა.' }
];

// --- Basic health check ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running' });
});

// --- Dictionary endpoints ---
app.get('/api/dictionary', (req, res) => {
  res.json(dictionary);
});

app.post('/api/dictionary', (req, res) => {
  const { word, definition } = req.body || {};
  if (!word || !definition) {
    return res.status(400).json({ error: 'word and definition are required' });
  }
  const newItem = {
    id: dictionary.length ? Math.max(...dictionary.map(d => d.id)) + 1 : 1,
    word,
    definition
  };
  dictionary.push(newItem);
  res.status(201).json(newItem);
});

// --- Forum endpoints ---
app.get('/api/forum/posts', (req, res) => {
  res.json(forumPosts);
});

app.post('/api/forum/posts', (req, res) => {
  const { author, title, body } = req.body || {};
  if (!author || !title || !body) {
    return res.status(400).json({ error: 'author, title and body are required' });
  }
  const newPost = {
    id: forumPosts.length ? Math.max(...forumPosts.map(p => p.id)) + 1 : 1,
    author,
    title,
    body,
    createdAt: new Date().toISOString()
  };
  forumPosts.push(newPost);
  res.status(201).json(newPost);
});

// --- Assignment upload endpoint ---
app.post('/api/assignments/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'File is required' });
    }
    const { title, author } = req.body || {};
    if (!title || !author) {
      return res.status(400).json({ error: 'title and author are required' });
    }

    const relativePath = path.join('uploads', 'assignments', req.file.filename).replace(/\\/g, '/');
    const fileUrl = '/' + relativePath;

    res.status(201).json({
      id: req.file.filename,
      title,
      author,
      originalName: req.file.originalname,
      fileUrl
    });
  } catch (e) {
    console.error('Upload error', e);
    res.status(500).json({ error: 'Upload failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  console.log(`Static site served from: ${staticRoot}`);
});

