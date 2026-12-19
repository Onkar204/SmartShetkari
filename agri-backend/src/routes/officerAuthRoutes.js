const express = require("express");

const router = express.Router();

const {
  officerLogin
} = require("../controllers/officerAuthController");

router.post("/login", officerLogin);

module.exports = router;