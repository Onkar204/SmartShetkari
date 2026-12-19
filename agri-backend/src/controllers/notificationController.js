const supabase = require("../config/supabase");

// =============================================
// GET NOTIFICATIONS FOR LOGGED IN USER
// =============================================
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    // Get profile_id based on role
    let profileId = null;

    if (role === "OFFICER") {
      const { data: officer } = await supabase
        .from("officers")
        .select("profile_id")
        .eq("id", userId)
        .single();
      profileId = officer?.profile_id;
    } else {
      const { data: farmer } = await supabase
        .from("farmers")
        .select("profile_id")
        .eq("id", userId)
        .single();
      profileId = farmer?.profile_id;
    }

    if (!profileId) {
      return res.json({ success: true, notifications: [], unread_count: 0 });
    }

    const { data: notifications, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("profile_id", profileId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    const unread_count = notifications.filter(n => !n.is_read).length;

    res.json({
      success: true,
      notifications,
      unread_count
    });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// =============================================
// MARK NOTIFICATION AS READ
// =============================================
const markAsRead = async (req, res) => {
  try {
    const { notification_id } = req.params;

    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notification_id);

    res.json({ success: true, message: "Marked as read" });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// =============================================
// MARK ALL AS READ
// =============================================
const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    let profileId = null;

    if (role === "OFFICER") {
      const { data: officer } = await supabase
        .from("officers")
        .select("profile_id")
        .eq("id", userId)
        .single();
      profileId = officer?.profile_id;
    } else {
      const { data: farmer } = await supabase
        .from("farmers")
        .select("profile_id")
        .eq("id", userId)
        .single();
      profileId = farmer?.profile_id;
    }

    if (profileId) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("profile_id", profileId)
        .eq("is_read", false);
    }

    res.json({ success: true, message: "All marked as read" });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// =============================================
// SEND NOTIFICATION TO ALL OFFICERS
// (called internally when new scheme added)
// =============================================
const notifyAllOfficers = async (title, message) => {
  try {
    // Get all officer profile IDs
    const { data: officers } = await supabase
      .from("officers")
      .select("profile_id");

    if (!officers || officers.length === 0) return;

    const notifications = officers.map(o => ({
      profile_id: o.profile_id,
      title,
      message,
      is_read: false
    }));

    await supabase.from("notifications").insert(notifications);
    console.log(`Notified ${officers.length} officers: ${title}`);

  } catch (err) {
    console.error("Notify officers error:", err.message);
  }
};

// =============================================
// SEND NOTIFICATION TO ALL FARMERS
// (called internally when new scheme added)
// =============================================
const notifyAllFarmers = async (title, message) => {
  try {
    // Get all farmer profile IDs
    const { data: farmers } = await supabase
      .from("farmers")
      .select("profile_id");

    if (!farmers || farmers.length === 0) return;

    const notifications = farmers.map(f => ({
      profile_id: f.profile_id,
      title,
      message,
      is_read: false
    }));

    await supabase.from("notifications").insert(notifications);
    console.log(`Notified ${farmers.length} farmers: ${title}`);

  } catch (err) {
    console.error("Notify farmers error:", err.message);
  }
};

// =============================================
// SEND NOTIFICATION TO SPECIFIC PROFILE
// =============================================
const notifyUser = async (profileId, title, message) => {
  try {
    await supabase.from("notifications").insert([{
      profile_id: profileId,
      title,
      message,
      is_read: false
    }]);
  } catch (err) {
    console.error("Notify user error:", err.message);
  }
};

// =============================================
// ADD NEW SCHEME — NOTIFY EVERYONE
// =============================================
const addSchemeAndNotify = async (req, res) => {
  try {
    const {
      scheme_name,
      scheme_code,
      description,
      department,
      subsidy_percentage,
      max_subsidy_amount,
      min_land,
      max_land,
      allowed_categories,
      water_source_required
    } = req.body;

    if (!scheme_name || !scheme_code) {
      return res.status(400).json({
        success: false,
        message: "scheme_name and scheme_code are required"
      });
    }

    // Insert new scheme
    const { data: scheme, error } = await supabase
      .from("schemes")
      .insert([{
        scheme_name,
        scheme_code,
        description,
        department,
        subsidy_percentage,
        max_subsidy_amount,
        is_active: true
      }])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    // Insert scheme rules
    await supabase.from("scheme_rules").insert([{
      scheme_id: scheme.id,
      min_land: min_land || 0,
      max_land: max_land || 100,
      allowed_categories: allowed_categories || ["SC", "ST", "OBC", "Open"],
      water_source_required: water_source_required || false,
      irrigation_required: false
    }]);

    // Insert default required documents
    await supabase.from("required_documents").insert([
      {
        scheme_id: scheme.id,
        document_name: "Aadhaar Card",
        document_code: "AADHAAR",
        mandatory: true,
        allowed_file_types: ["pdf", "jpg", "jpeg", "png"],
        max_file_size_mb: 5
      },
      {
        scheme_id: scheme.id,
        document_name: "7/12 Extract",
        document_code: "LAND_DOC",
        mandatory: true,
        allowed_file_types: ["pdf", "jpg", "jpeg", "png"],
        max_file_size_mb: 5
      },
      {
        scheme_id: scheme.id,
        document_name: "Bank Passbook",
        document_code: "PASSBOOK",
        mandatory: true,
        allowed_file_types: ["pdf", "jpg", "jpeg", "png"],
        max_file_size_mb: 5
      }
    ]);

    // Notify all officers
    await notifyAllOfficers(
      `New Scheme: ${scheme_name}`,
      `A new scheme "${scheme_name}" has been added. Scheme code: ${scheme_code}. Subsidy: ${subsidy_percentage}%. Please review applications under this scheme.`
    );

    // Notify all farmers
    await notifyAllFarmers(
      `New Scheme Available: ${scheme_name}`,
      `Good news! A new government scheme "${scheme_name}" is now available. Subsidy up to ${subsidy_percentage}%. Open the app to check your eligibility and apply now.`
    );

    res.json({
      success: true,
      message: "Scheme added and notifications sent to all officers and farmers",
      scheme
    });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  notifyAllOfficers,
  notifyAllFarmers,
  notifyUser,
  addSchemeAndNotify
};