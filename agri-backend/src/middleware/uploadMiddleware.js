const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Create upload folders if they don't exist
const createFolders = () => {
  const folders = [
    "./uploads/aadhaar",
    "./uploads/land_docs",
    "./uploads/invoices",
    "./uploads/geo_images",
    "./uploads/passbooks",
    "./uploads/others"
  ];
  folders.forEach(folder => {
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
  });
};

createFolders();

// Map document code to folder
const getFolderByDocCode = (docCode) => {
  const folderMap = {
    "AADHAAR": "aadhaar",
    "LAND_DOC": "land_docs",
    "INVOICE": "invoices",
    "GEO_IMAGE": "geo_images",
    "PASSBOOK": "passbooks"
  };
  return folderMap[docCode] || "others";
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const docCode = req.query.document_code || req.body.document_code || "others";
    const folder = getFolderByDocCode(docCode);
    const fullPath = `./uploads/${folder}`;
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
    cb(null, fullPath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1000)}${ext}`;
    cb(null, uniqueName);
  }
});

// Accept all document formats
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    // Images
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/heic",      // iPhone camera
    "image/heif",      // iPhone camera
    "image/bmp",
    "image/tiff",
    // PDF
    "application/pdf",
    // Word docs (for some certificates)
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ];

  const allowedExtensions = [
    ".jpg", ".jpeg", ".png", ".webp",
    ".heic", ".heif", ".bmp", ".tiff",
    ".pdf", ".doc", ".docx"
  ];

  const ext = path.extname(file.originalname).toLowerCase();
  const mimeAllowed = allowedMimeTypes.includes(file.mimetype);
  const extAllowed = allowedExtensions.includes(ext);

  if (mimeAllowed || extAllowed) {
    cb(null, true);
  } else {
    cb(new Error(
      `Invalid file type: ${ext}. Allowed: JPG, PNG, WEBP, HEIC, BMP, TIFF, PDF, DOC, DOCX`
    ), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB (increased for PDFs and high res photos)
  }
});

module.exports = upload;