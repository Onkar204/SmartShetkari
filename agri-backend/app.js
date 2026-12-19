const express = require("express");
const cors = require("cors");
const farmerAuthRoutes = require("./src/routes/farmerAuthRoutes");
const officerAuthRoutes = require("./src/routes/officerAuthRoutes");
const farmerRoutes = require("./src/routes/farmerRoutes");
const schemeRoutes = require("./src/routes/schemeRoutes");
const applicationRoutes = require("./src/routes/applicationRoutes");
const officerRoutes = require("./src/routes/officerRoutes");  // ADD THIS
const documentRoutes = require("./src/routes/documentRoutes");
const notificationRoutes = require("./src/routes/notificationRoutes");
const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "SmartShetakari Agri Backend Running"
  });
});

app.use("/api/farmer-auth", farmerAuthRoutes);
app.use("/api/officer-auth", officerAuthRoutes);
app.use("/api/farmers", farmerRoutes);
app.use("/api/schemes", schemeRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/officers", officerRoutes);  // ADD THIS
app.use("/api/documents", documentRoutes);
app.use("/api/notifications", notificationRoutes);
module.exports = app;