const express = require("express");

const router = express.Router();

const authMiddleware =
require("../middleware/authMiddleware");

const {
  getEligibleSchemes
} = require("../controllers/schemeController");

router.get(
  "/eligible",
  authMiddleware,
  getEligibleSchemes
);

module.exports = router;