const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');
const Image = require('../models/Image'); // Make sure to import Image model

// ------------------------
// Get feedback by image ID
// ------------------------
router.get('/image/:imageId', async (req, res) => {
  try {
    const { imageId } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(imageId)) {
      return res.status(400).json({ message: 'Invalid image ID' });
    }

    // Find feedback for this image
    const feedback = await Feedback.findOne({ imageId: new mongoose.Types.ObjectId(imageId) });

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found for this image' });
    }

    res.json(feedback);
  } catch (err) {
    console.error('Feedback fetch error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ----------------------------
// Get all feedback for a project
// ----------------------------
router.get('/project/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ message: 'Invalid project ID' });
    }

    // Get all images for the project
    const images = await Image.find({ projectId: new mongoose.Types.ObjectId(projectId) });

    // Get feedbacks for these images
    const imageIds = images.map(img => img._id);
    const feedbacks = await Feedback.find({ imageId: { $in: imageIds } }).populate('imageId');

    // Attach image filename to each feedback
    const projectFeedbacks = feedbacks.map(fb => ({
      ...fb.toObject(),
      imageFilename: fb.imageId?.filename
    }));

    res.json(projectFeedbacks);
  } catch (err) {
    console.error('Project feedback fetch error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
