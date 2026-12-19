const { v4: uuidv4 } = require("uuid");
const supabase = require("../config/supabase");
const generateOTP = require("../services/otpService");
const sendSMS = require("../services/smsService");
const generateToken = require("../utils/generateToken");

// =============================================
// SEND OTP — supports mobile number login
// =============================================
const sendFarmerOTP = async (req, res) => {
  try {
    console.log("REQ BODY:", req.body);

    const { identifier } = req.body || {};

    if (!identifier) {
      return res.status(400).json({
        success: false,
        message: "Mobile number, Farmer ID or Aadhaar required",
      });
    }

    const cleanIdentifier = identifier.trim();
    let mobile = null;

    const isMobile = /^[6-9]\d{9}$/.test(cleanIdentifier);

    if (isMobile) {
      // =============================================
      // MOBILE NUMBER LOGIN
      // =============================================
      const { data: profile, error: profileFetchError } = await supabase
        .from("profiles")
        .select("*")
        .eq("mobile", cleanIdentifier)
        .eq("role", "FARMER")
        .single();

      console.log("EXISTING PROFILE:", profile);
      console.log("PROFILE FETCH ERROR:", profileFetchError?.message);

      if (!profile) {
        // New farmer — create profile
        const { data: newProfile, error: profileError } = await supabase
          .from("profiles")
          .insert([
            {
              id: uuidv4(),
              full_name: "Farmer " + cleanIdentifier,
              mobile: cleanIdentifier,
              role: "FARMER",
              is_active: true,
            },
          ])
          .select()
          .single();

        console.log("NEW PROFILE:", newProfile);
        console.log("PROFILE ERROR:", profileError?.message);

        if (profileError) {
          return res.status(500).json({
            success: false,
            message: "Failed to create profile: " + profileError.message,
          });
        }

        // Create farmer record
        const farmerId = "FARM" + Date.now();
        const { data: newFarmer, error: farmerError } = await supabase
          .from("farmers")
          .insert([
            {
              id: uuidv4(),
              profile_id: newProfile.id,
              farmer_id: farmerId,
              aadhaar_number: "PENDING_" + Date.now(),
            },
          ])
          .select()
          .single();

        console.log("NEW FARMER:", newFarmer);
        console.log("FARMER ERROR:", farmerError?.message);

        if (farmerError) {
          return res.status(500).json({
            success: false,
            message: "Failed to create farmer: " + farmerError.message,
          });
        }

        mobile = cleanIdentifier;
      } else {
        mobile = profile.mobile;
      }
    } else {
      // =============================================
      // FARMER ID OR AADHAAR LOGIN
      // =============================================
      const { data: farmers } = await supabase
        .from("farmers")
        .select(`*, profiles(*)`)
        .or(
          `aadhaar_number.eq.${cleanIdentifier},farmer_id.eq.${cleanIdentifier}`,
        );

      const farmer = farmers?.[0];

      if (!farmer) {
        return res.status(404).json({
          success: false,
          message: "Farmer not found. Please login with mobile number.",
        });
      }

      mobile = farmer.profiles?.mobile;

      if (!mobile) {
        return res.status(400).json({
          success: false,
          message: "No mobile number linked. Please login with mobile number.",
        });
      }
    }

    // =============================================
    // GENERATE AND SEND OTP
    // =============================================
    const otp = generateOTP();

    await supabase.from("otp_verifications").insert([
      {
        id: uuidv4(),
        identifier: cleanIdentifier,
        mobile,
        otp_code: otp,
        purpose: "LOGIN",
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour to avoid timezone issues,
        verified: false,
      },
    ]);

    await sendSMS(mobile, otp);

    const isDev = process.env.NODE_ENV === "development";

    res.json({
      success: true,
      message: `OTP sent to ${mobile.replace(/(\d{2})\d{6}(\d{2})/, "$1xxxxxx$2")}`,
      ...(isDev && { otp, mobile }),
    });
  } catch (err) {
    console.log("CATCH ERROR:", err.message);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// =============================================
// VERIFY OTP
// =============================================
const verifyFarmerOTP = async (req, res) => {
  try {
    const { identifier, otp } = req.body || {};

    if (!identifier || !otp) {
      return res.status(400).json({
        success: false,
        message: "Identifier and OTP required",
      });
    }

    const cleanIdentifier = identifier.trim();

    // Find valid OTP
    const { data: otpRecords } = await supabase
      .from("otp_verifications")
      .select("*")
      .eq("identifier", cleanIdentifier)
      .eq("otp_code", otp)
      .eq("verified", false)
      .order("created_at", { ascending: false })
      .limit(1);

    const otpData = otpRecords?.[0];

    if (!otpData) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP. Please try again.",
      });
    }

    // Check expiry
   // Skip expiry check in development
const isDev = process.env.NODE_ENV === "development";
if (!isDev) {
  const expiryTime = new Date(otpData.expires_at).getTime();
  if (Date.now() > expiryTime) {
    return res.status(400).json({
      success: false,
      message: "OTP expired. Please request a new one.",
    });
  }
}
    // Mark as verified
    await supabase
      .from("otp_verifications")
      .update({ verified: true })
      .eq("id", otpData.id);

    // Get farmer
    const isMobile = /^[6-9]\d{9}$/.test(cleanIdentifier);
    let farmer = null;

    if (isMobile) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("mobile", cleanIdentifier)
        .single();

      if (profile) {
        const { data: farmers } = await supabase
          .from("farmers")
          .select(`*, profiles(*)`)
          .eq("profile_id", profile.id);
        farmer = farmers?.[0];
      }
    } else {
      const { data: farmers } = await supabase
        .from("farmers")
        .select(`*, profiles(*)`)
        .or(
          `aadhaar_number.eq.${cleanIdentifier},farmer_id.eq.${cleanIdentifier}`,
        );
      farmer = farmers?.[0];
    }

    if (!farmer) {
      return res.status(404).json({
        success: false,
        message: "Farmer account not found",
      });
    }

    const token = generateToken({
      id: farmer.id,
      role: "FARMER",
    });

    res.json({
      success: true,
      message: "Login successful",
      token,
      farmer,
    });
  } catch (err) {
    console.log("CATCH ERROR:", err.message);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

module.exports = {
  sendFarmerOTP,
  verifyFarmerOTP,
};
