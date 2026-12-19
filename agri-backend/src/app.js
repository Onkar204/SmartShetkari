const express = require("express");
const cors = require("cors");

const farmerAuthRoutes = require("./routes/farmerAuthRoutes");
const officerAuthRoutes = require("./routes/officerAuthRoutes");
const farmerRoutes = require("./routes/farmerRoutes");
const schemeRoutes = require("./routes/schemeRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const adminSchemeRoutes = require("./src/routes/adminSchemeRoutes");

const app = express();

app.use(cors());

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Agri Backend Running"
  });
});

app.use("/api/farmer-auth", farmerAuthRoutes);

app.use("/api/officer-auth", officerAuthRoutes);

app.use("/api/farmers", farmerRoutes);

app.use("/api/schemes", schemeRoutes);

app.use("/api/applications", applicationRoutes);
app.use("/api/schemes", adminSchemeRoutes);

module.exports = app;