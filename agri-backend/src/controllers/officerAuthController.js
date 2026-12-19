const supabase = require("../config/supabase");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");

const officerLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log("LOGIN ATTEMPT:", email, password);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password required"
      });
    }

    const { data: officer, error } = await supabase
      .from("officers")
      .select(`
        *,
        profiles(*)
      `)
      .eq("email", email)
      .single();

    console.log("OFFICER FOUND:", officer?.id);
    console.log("DB ERROR:", error);
    console.log("STORED HASH:", officer?.password_hash);

    if (error || !officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found"
      });
    }

    const isValid = await bcrypt.compare(password, officer.password_hash);
    console.log("PASSWORD VALID:", isValid);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials"
      });
    }

    const token = generateToken({
      id: officer.id,
      role: "OFFICER",
      officer_level: officer.officer_level,
      district_id: officer.district_id,
      taluka_id: officer.taluka_id
    });

    console.log("TOKEN DATA:", {
  district_id: officer.district_id,
  taluka_id: officer.taluka_id
});
    res.json({
      success: true,
      message: "Login successful",
      token,
      officer: {
        id: officer.id,
        email: officer.email,
        designation: officer.designation,
        officer_level: officer.officer_level,
        department: officer.department,
        district_id: officer.district_id,
        taluka_id: officer.taluka_id,
        profile: officer.profiles
      }
    });

  } catch (err) {
    console.log("CATCH ERROR:", err.message);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

module.exports = { officerLogin };