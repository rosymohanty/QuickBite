const multer = require("multer");
const cloudinary = require("../config/cloudinary");
const { CloudinaryStorage } = require("multer-storage-cloudinary");

// ✅ Use Cloudinary storage instead of disk
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "quickbite",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [{ width: 800, quality: "auto" }]
  }
});

const upload = multer({ storage });

module.exports = upload;