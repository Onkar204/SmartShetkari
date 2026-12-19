const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  getPendingApplications,
  getApplicationDetail,
  runAIScrutiny,
  approveApplication,
  rejectApplication,
  sendBackApplication
} = require("../controllers/officerController");

router.use(authMiddleware);

router.get("/applications/pending", getPendingApplications);
router.get("/applications/:application_id", getApplicationDetail);
router.post("/applications/:application_id/ai-scrutiny", runAIScrutiny);
router.post("/applications/:application_id/approve", approveApplication);
router.post("/applications/:application_id/reject", rejectApplication);
router.post("/applications/:application_id/send-back", sendBackApplication);

module.exports = router;