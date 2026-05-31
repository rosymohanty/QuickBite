const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema({
  name: String,
  role: String,
  review: String,
  rating: Number,
  image: String
}, { timestamps: true });

const Feedback = mongoose.models.Feedback || mongoose.model("Feedback", feedbackSchema, "feedbacks");

router.get("/testimonials", async (req, res) => {
  try {
    const feedbacks = await Feedback.find().sort({ createdAt: -1 });
    res.json({ success: true, data: feedbacks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;