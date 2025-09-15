const express = require('express');
const router = express.Router();
const multer = require('multer');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const Image = require('../models/Image');
const Feedback = require('../models/Feedback');

// Multer storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// Upload new image and generate feedback
router.post('/:projectId', upload.single('image'), async (req, res) => {
  try {
    const { projectId } = req.params;
    const file = req.file;

    if (!file) return res.status(400).json({ message: 'No file uploaded' });

    // Save new image metadata
    const imgDoc = await Image.create({
      projectId,
      filename: file.filename,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      uploadedAt: new Date()
    });
    
    const imagePath = path.join(__dirname, '../uploads', file.filename);
    const feedbackPath = path.join(__dirname, '../ai/feedback_json', file.filename + '.json'); // check name!

    // Run Python analysis in background
    exec(`python ai/analyze_image.py "${imagePath}"`, { cwd: path.join(__dirname, '..') }, async (err, stdout, stderr) => {
      if (err) {
        console.error('Python error:', stderr || err);
        return;
      }

      if (fs.existsSync(feedbackPath)) {
        const data = JSON.parse(fs.readFileSync(feedbackPath, 'utf-8'));

        await Feedback.create({
          imageId: imgDoc._id,
          image: data.image,            
          caption: data.caption,            
          detections: data.detections
        });

        console.log('Feedback saved for imageId:', imgDoc._id);
      } else {
        console.error('Feedback JSON not found at:', feedbackPath);
      }
    });
    console.log('Image uploaded, ID:', imgDoc._id);
    console.log('Looking for feedback file at:', feedbackPath);

    // 👉 Respond only once, immediately
    res.json({
      message: 'Image uploaded successfully. Feedback will be available soon.',
      imageId: imgDoc._id
    });

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
