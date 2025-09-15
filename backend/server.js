// backend/server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error("MongoDB connection error:", err));

// Test Route
app.get('/', (req, res) => {
  res.send(" DesignSight Backend Running");
});

// Routes
const uploadRoute = require('./routes/upload');
const feedbackRoute = require('./routes/feedback');

app.use('/api/feedback', feedbackRoute);
app.use('/api/upload', uploadRoute);
app.use('/uploads', express.static('uploads'));

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
