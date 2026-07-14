// Backend server initialization - updated environment
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { Resume, ContactMessage } = require('./models');
const resumeSeedData = require('./resumeData.json');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/shubh-portfolio';
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'admin123';

// Middleware
app.use(cors());
app.use(express.json());

// Database connection state
let isDbConnected = false;

// Local data path in case DB is offline
const LOCAL_MESSAGES_FILE = path.join(__dirname, 'local_messages.json');

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Successfully connected to MongoDB.');
    isDbConnected = true;
    await seedResumeData();
  })
  .catch(err => {
    console.warn('MongoDB connection failed. Switching to Local JSON Fallback Mode.');
    console.error('Database connection error details:', err.message);
    isDbConnected = false;
  });

// Seed function for Resume data
async function seedResumeData() {
  try {
    console.log('Refreshing resume data in DB from resumeData.json...');
    await Resume.deleteMany({});
    await Resume.create(resumeSeedData);
    console.log('Resume database updated successfully.');
  } catch (error) {
    console.error('Error seeding resume data:', error);
  }
}

// Helpers for reading/writing local messages (fallback)
function getLocalMessages() {
  if (!fs.existsSync(LOCAL_MESSAGES_FILE)) {
    return [];
  }
  try {
    const rawData = fs.readFileSync(LOCAL_MESSAGES_FILE, 'utf8');
    return JSON.parse(rawData);
  } catch (err) {
    console.error('Error reading local messages file:', err);
    return [];
  }
}

function saveLocalMessage(message) {
  const messages = getLocalMessages();
  const newMessage = {
    _id: new mongoose.Types.ObjectId().toString(),
    ...message,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  messages.push(newMessage);
  try {
    fs.writeFileSync(LOCAL_MESSAGES_FILE, JSON.stringify(messages, null, 2), 'utf8');
    return newMessage;
  } catch (err) {
    console.error('Error writing local messages file:', err);
    return null;
  }
}

// Routes
// 1. Get Resume Data
app.get('/api/resume', async (req, res) => {
  try {
    if (isDbConnected) {
      const resume = await Resume.findOne();
      if (resume) {
        return res.json(resume);
      }
    }
    // Fallback: serve local JSON file
    console.log('Serving resume data from local resumeData.json file.');
    return res.json(resumeSeedData);
  } catch (err) {
    console.error('Error fetching resume:', err);
    res.status(500).json({ error: 'Failed to retrieve resume data' });
  }
});

// 2. Submit Contact Message
app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required fields.' });
  }

  try {
    if (isDbConnected) {
      const newMessage = new ContactMessage({ name, email, subject, message });
      await newMessage.save();
      return res.status(201).json({ success: true, message: 'Message saved to database successfully!', data: newMessage });
    } else {
      // Local file fallback
      const savedMsg = saveLocalMessage({ name, email, subject, message });
      if (savedMsg) {
        return res.status(201).json({
          success: true,
          message: 'Message saved locally (Local Fallback Mode).',
          data: savedMsg
        });
      } else {
        throw new Error('Could not save message locally.');
      }
    }
  } catch (err) {
    console.error('Error saving contact message:', err);
    res.status(500).json({ error: 'Failed to save contact message.' });
  }
});

// 3. Get Contact Messages (Admin Panel View)
app.get('/api/contact/messages', async (req, res) => {
  const passcode = req.headers['x-admin-passcode'] || req.query.passcode;
  if (passcode !== ADMIN_PASSCODE) {
    return res.status(401).json({ error: 'Unauthorized. Invalid passcode.' });
  }

  try {
    if (isDbConnected) {
      const messages = await ContactMessage.find().sort({ createdAt: -1 });
      return res.json(messages);
    } else {
      // Local fallback
      const messages = getLocalMessages();
      // Sort desc by createdAt
      messages.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json(messages);
    }
  } catch (err) {
    console.error('Error retrieving messages:', err);
    res.status(500).json({ error: 'Failed to retrieve contact messages.' });
  }
});

// Status Check Route
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    database: isDbConnected ? 'connected' : 'fallback_mode',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`API URL: http://localhost:${PORT}/api/resume`);
});
