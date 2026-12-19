const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const {
  getRequiredDocuments,
  uploadDocument,
  getApplicationDocuments,
  uploadDocumentOCR,
} = require("../controllers/documentController");

router.use(authMiddleware);

router.get("/required/:scheme_id", getRequiredDocuments);
router.post("/upload", upload.single("file"), uploadDocument);
router.get("/application/:application_id", getApplicationDocuments);
router.post("/upload-ocr", upload.single("file"), uploadDocumentOCR);

module.exports = router;