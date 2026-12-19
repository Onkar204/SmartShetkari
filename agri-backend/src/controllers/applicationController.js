const supabase = require("../config/supabase");

const applyForScheme = async (req, res) => {
  try {
    const farmerId = req.user.id;
    const { scheme_id } = req.body;

    if (!scheme_id) {
      return res.status(400).json({
        success: false,
        message: "scheme_id is required"
      });
    }

    // Check duplicate application
    const { data: existing, error: checkError } = await supabase
      .from("applications")
      .select("*")
      .eq("farmer_id", farmerId)
      .eq("scheme_id", scheme_id);

    if (checkError) {
      return res.status(500).json({
        success: false,
        message: checkError.message
      });
    }

    if (existing && existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Already applied for this scheme"
      });
    }

    // Get farmer's taluka
    const { data: farmer } = await supabase
      .from("farmers")
      .select("taluka_id, district_id, profile_id")
      .eq("id", farmerId)
      .single();

    // Auto-assign to TALUKA officer of farmer's taluka
    let assignedOfficerId = null;
    if (farmer?.taluka_id) {
      const { data: talukaOfficer } = await supabase
        .from("officers")
        .select("id")
        .eq("taluka_id", farmer.taluka_id)
        .eq("officer_level", "TALUKA")
        .single();

      assignedOfficerId = talukaOfficer?.id || null;
    }

    // Generate application number
    const appNo = "APP" + Date.now();

    // Insert application
    const { data, error } = await supabase
      .from("applications")
      .insert([{
        farmer_id: farmerId,
        scheme_id,
        status: "SUBMITTED",
        application_number: appNo,
        current_officer_id: assignedOfficerId
      }])
      .select()
      .single();

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
        details: error
      });
    }

    // Add timeline entry
    await supabase.from("application_timeline").insert([{
      application_id: data.id,
      event_type: "SUBMITTED",
      title: "Application Submitted",
      description: `Application submitted by farmer. ${assignedOfficerId ? "Auto-assigned to Taluka officer." : "No officer assigned yet."}`,
      actor_type: "FARMER",
      actor_id: farmerId
    }]);

    // Notify assigned officer
    if (assignedOfficerId) {
      const { data: officer } = await supabase
        .from("officers")
        .select("profile_id")
        .eq("id", assignedOfficerId)
        .single();

      if (officer?.profile_id) {
        const { notifyUser } = require("./notificationController");
        await notifyUser(
          officer.profile_id,
          "New Application Assigned 📋",
          `A new application ${appNo} has been assigned to you for review.`
        );
      }
    }

    // Notify farmer
    if (farmer?.profile_id) {
      const { notifyUser } = require("./notificationController");
      await notifyUser(
        farmer.profile_id,
        "Application Submitted ✅",
        `Your application ${appNo} has been submitted successfully and is under review.`
      );
    }

    return res.json({
      success: true,
      message: "Application submitted successfully",
      application: data,
      assigned_officer: assignedOfficerId ? "Auto-assigned to Taluka officer" : "No officer assigned"
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};
const getMyApplications = async (req, res) => {
  try {
    const farmerId = req.user.id;

    const { data: applications, error } = await supabase
      .from("applications")
      .select(`
        *,
        schemes(*),
        application_documents(*),
        ai_analysis(*)
      `)
      .eq("farmer_id", farmerId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    res.json({
      success: true,
      applications
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};
module.exports = {
  applyForScheme,
  getMyApplications
};