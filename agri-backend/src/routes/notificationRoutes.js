const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  addSchemeAndNotify
} = require("../controllers/notificationController");

router.use(authMiddleware);

router.get("/", getNotifications);
router.put("/:notification_id/read", markAsRead);
router.put("/mark-all-read", markAllAsRead);
router.post("/scheme/add", addSchemeAndNotify);

module.exports = router;