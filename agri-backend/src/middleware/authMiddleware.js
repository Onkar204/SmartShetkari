const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  try {
    const authHeader =
      req.headers["authorization"] ||
      req.headers["Authorization"];

    console.log("AUTH HEADER:", authHeader); // DEBUG

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "No token provided"
      });
    }

    const parts = authHeader.split(" ");

    if (parts.length !== 2 || parts[0] !== "Bearer") {
      return res.status(401).json({
        success: false,
        message: "Token format invalid. Use: Bearer <token>"
      });
    }

    const token = parts[1];

    console.log("TOKEN:", token?.substring(0, 20) + "..."); // DEBUG

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    console.log("DECODED:", decoded); // DEBUG

    req.user = decoded;
    next();

  } catch (err) {
    console.log("AUTH ERROR:", err.message); // DEBUG
    return res.status(401).json({
      success: false,
      message: "Invalid token"
    });
  }
};

module.exports = authMiddleware;