
const express = require("express");

const router = express.Router();

const authMiddleware =
  require("../middleware/authMiddleware");

const {
  getFarmerProfile,
  setupFarmerProfile
} = require("../controllers/farmerController");

// Get farmer profile
router.get(
  "/profile",
  authMiddleware,
  getFarmerProfile
);

// Setup / update farmer profile
router.put(
  "/profile/setup",
  authMiddleware,
  setupFarmerProfile
);

module.exports = router;
