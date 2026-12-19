const express = require("express");

const router = express.Router();

const {
  sendFarmerOTP,
  verifyFarmerOTP
} = require("../controllers/farmerAuthController");

router.post("/send-otp", sendFarmerOTP);

router.post("/verify-otp", verifyFarmerOTP);

module.exports = router;