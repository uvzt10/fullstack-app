const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env if present
require('dotenv').config();

const { Low, JSONFile } = require('lowdb');
const { nanoid } = require('nanoid');

// Initialise database
const dbFile = path.join(__dirname, 'db.json');
const adapter = new JSONFile(dbFile);
const db = new Low(adapter);

async function initDB() {
  await db.read();
  // Initialise defaults if database is empty
  db.data ||= { users: [], channels: [], settings: [] };
  await db.write();
}

// Create express app
const app = express();

app.use(helmet());
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// Middleware to serve frontend build if exists
const frontEndDistPath = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontEndDistPath)) {
  app.use(express.static(frontEndDistPath));
  // Fallback to index.html for client side routing
  app.get('/', (req, res) => {
    res.sendFile(path.join(frontEndDistPath, 'index.html'));
  });
}

// Utility: authenticate JWT tokens
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Missing token' });
  jwt.verify(token, process.env.JWT_SECRET || 'secret-key', (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid token' });
    req.user = user;
    next();
  });
}

// Health check route
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

/**
 * Authentication routes
 */
app.post('/api/auth/register', async (req, res) => {
  await initDB();
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }
  const existingUser = db.data.users.find((u) => u.username === username);
  if (existingUser) {
    return res.status(409).json({ message: 'User already exists' });
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = { id: nanoid(), username, password: hashedPassword };
  db.data.users.push(user);
  await db.write();
  const token = jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET || 'secret-key', { expiresIn: '7d' });
  res.json({ token });
});

app.post('/api/auth/login', async (req, res) => {
  await initDB();
  const { username, password } = req.body;
  const user = db.data.users.find((u) => u.username === username);
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET || 'secret-key', { expiresIn: '7d' });
  res.json({ token });
});

/**
 * Channel management routes
 */
app.get('/api/channels', authenticateToken, async (req, res) => {
  await initDB();
  const userChannels = db.data.channels.filter((c) => c.userId === req.user.id);
  res.json(userChannels);
});

app.post('/api/channels', authenticateToken, async (req, res) => {
  await initDB();
  const { name, type, config } = req.body;
  if (!name || !type) {
    return res.status(400).json({ message: 'Name and type are required' });
  }
  const channel = { id: nanoid(), userId: req.user.id, name, type, config: config || {} };
  db.data.channels.push(channel);
  await db.write();
  res.status(201).json(channel);
});

app.put('/api/channels/:id', authenticateToken, async (req, res) => {
  await initDB();
  const channel = db.data.channels.find((c) => c.id === req.params.id && c.userId === req.user.id);
  if (!channel) return res.status(404).json({ message: 'Channel not found' });
  const { name, type, config } = req.body;
  if (name) channel.name = name;
  if (type) channel.type = type;
  if (config) channel.config = config;
  await db.write();
  res.json(channel);
});

app.delete('/api/channels/:id', authenticateToken, async (req, res) => {
  await initDB();
  const index = db.data.channels.findIndex((c) => c.id === req.params.id && c.userId === req.user.id);
  if (index === -1) return res.status(404).json({ message: 'Channel not found' });
  db.data.channels.splice(index, 1);
  await db.write();
  res.json({ message: 'Channel deleted' });
});

/**
 * Settings routes
 */
app.get('/api/settings', authenticateToken, async (req, res) => {
  await initDB();
  const userSettings = db.data.settings.find((s) => s.userId === req.user.id);
  res.json(userSettings || {});
});

app.post('/api/settings', authenticateToken, async (req, res) => {
  await initDB();
  const { preferences } = req.body;
  let userSettings = db.data.settings.find((s) => s.userId === req.user.id);
  if (!userSettings) {
    userSettings = { id: nanoid(), userId: req.user.id, preferences: preferences || {} };
    db.data.settings.push(userSettings);
  } else {
    userSettings.preferences = { ...userSettings.preferences, ...preferences };
  }
  await db.write();
  res.json(userSettings);
});

/**
 * External search routes
 */
// YouTube search
app.get('/api/search/youtube', authenticateToken, async (req, res) => {
  const query = req.query.q;
  if (!query) return res.status(400).json({ message: 'Query parameter q is required' });
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return res.status(500).json({ message: 'YouTube API key not configured' });
  try {
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&q=${encodeURIComponent(query)}&key=${apiKey}`;
    const response = await axios.get(url);
    res.json(response.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'YouTube search failed' });
  }
});

// Pexels search
app.get('/api/search/pexels', authenticateToken, async (req, res) => {
  const query = req.query.q;
  if (!query) return res.status(400).json({ message: 'Query parameter q is required' });
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) return res.status(500).json({ message: 'Pexels API key not configured' });
  try {
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=15`;
    const response = await axios.get(url, { headers: { Authorization: apiKey } });
    res.json(response.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Pexels search failed' });
  }
});

/**
 * Video processing route
 */
app.post('/api/videos/merge', authenticateToken, async (req, res) => {
  const { videoUrls } = req.body;
  if (!videoUrls || !Array.isArray(videoUrls) || videoUrls.length < 2) {
    return res.status(400).json({ message: 'Please provide at least two video URLs' });
  }
  try {
    // Create temp directory if not exists
    const tmpDir = path.join(__dirname, 'tmp');
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir);
    const filePaths = [];
    // Download videos
    for (let i = 0; i < videoUrls.length; i++) {
      const url = videoUrls[i];
      const filePath = path.join(tmpDir, `video_${i}.mp4`);
      const writer = fs.createWriteStream(filePath);
      const response = await axios({ url, method: 'GET', responseType: 'stream' });
      await new Promise((resolve, reject) => {
        response.data.pipe(writer);
        let error = null;
        writer.on('error', (err) => {
          error = err;
          writer.close();
          reject(err);
        });
        writer.on('close', () => {
          if (!error) resolve(true);
        });
      });
      filePaths.push(filePath);
    }
    // Output file path
    const outputFile = path.join(tmpDir, `merged_${Date.now()}.mp4`);
    // Merge videos using concat filter
    return new Promise((resolve) => {
      const ffmpegCommand = ffmpeg();
      filePaths.forEach((file) => ffmpegCommand.input(file));
      ffmpegCommand
        .on('error', (err) => {
          console.error('FFmpeg error:', err);
          res.status(500).json({ message: 'Video processing failed' });
          resolve();
        })
        .on('end', () => {
          // Send file path in response
          res.json({ output: `/downloads/${path.basename(outputFile)}` });
          resolve();
        })
        .mergeToFile(outputFile, tmpDir);
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Video processing error' });
  }
});

// Serve merged videos from tmp directory
app.use('/downloads', express.static(path.join(__dirname, 'tmp')));

// Catch-all for client-side routing when serving static frontend
if (fs.existsSync(frontEndDistPath)) {
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontEndDistPath, 'index.html'));
  });
}

// Start server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});