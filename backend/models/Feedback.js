const mongoose = require("mongoose");
const FeedbackSchema = new mongoose.Schema({
  imageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Image', required: true },
  image: String,
  caption: String,
  detections: [
    {
      bbox: [Number],
      label: String,
      severity: String,
      explanation: String,            // <-- add this
      recommendations: [String],      // <-- change to plural array
      roles: [String]
    }
  ],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Feedback', FeedbackSchema);
