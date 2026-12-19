const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  applyForScheme,
  getMyApplications
} = require("../controllers/applicationController");

router.post("/apply", authMiddleware, applyForScheme);
router.get("/my", authMiddleware, getMyApplications);

module.exports = router;