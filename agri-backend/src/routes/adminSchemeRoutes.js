const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const supabase = require("../config/supabase");

// Get all schemes with application count
router.get("/all", authMiddleware, async (req, res) => {
  try {
    const { data: schemes, error } = await supabase
      .from("schemes")
      .select("*, scheme_rules(*)")
      .order("created_at", { ascending: false });

    if (error) return res.status(500).json({ success: false, message: error.message });

    // Get application count for each scheme
    const schemesWithCount = await Promise.all(
      schemes.map(async (scheme) => {
        const { count } = await supabase
          .from("applications")
          .select("id", { count: "exact", head: true })
          .eq("scheme_id", scheme.id)
          .eq("is_deleted", false);

        return { ...scheme, application_count: count || 0 };
      })
    );

    res.json({ success: true, schemes: schemesWithCount });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Toggle scheme active status
router.patch("/:scheme_id/toggle", authMiddleware, async (req, res) => {
  try {
    const { scheme_id } = req.params;

    const { data: scheme } = await supabase
      .from("schemes")
      .select("is_active")
      .eq("id", scheme_id)
      .single();

    await supabase
      .from("schemes")
      .update({ is_active: !scheme.is_active })
      .eq("id", scheme_id);

    res.json({
      success: true,
      message: `Scheme ${scheme.is_active ? "deactivated" : "activated"}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;