const supabase = require("../config/supabase");

const getEligibleSchemes = async (req, res) => {
  try {
    const farmerId = req.user.id;

    // =====================================
    // FETCH FARMER
    // =====================================
    const { data: farmer, error: farmerError } = await supabase
      .from("farmers")
      .select(`
        *,
        profiles(*),
        land_details(*)
      `)
      .eq("id", farmerId)
      .single();

    if (farmerError || !farmer) {
      return res.status(404).json({
        success: false,
        message: "Farmer not found"
      });
    }

    // =====================================
    // FETCH ALL ACTIVE SCHEMES
    // =====================================
    const { data: schemes, error: schemeError } = await supabase
      .from("schemes")
      .select(`
        *,
        scheme_rules(*)
      `)
      .eq("is_active", true);

    if (schemeError) {
      return res.status(500).json({
        success: false,
        message: "Failed to fetch schemes"
      });
    }

    const eligibleSchemes = [];
    const rejectedSchemes = [];

    // =====================================
    // CHECK ELIGIBILITY FOR EACH SCHEME
    // =====================================
    for (const scheme of schemes) {
      const rules = scheme.scheme_rules?.[0];
      if (!rules) continue;

      let eligible = true;
      const reasons = [];

      // =====================================
      // LAND CHECK
      // =====================================
      const totalLand = farmer.land_details?.reduce(
        (sum, land) => sum + Number(land.land_area || 0), 0
      ) || 0;

      if (rules.min_land && totalLand < rules.min_land) {
        eligible = false;
        reasons.push(
          `Minimum land required is ${rules.min_land} acres. You have ${totalLand} acres.`
        );
      }

      if (rules.max_land && totalLand > rules.max_land) {
        eligible = false;
        reasons.push(
          `Maximum land allowed is ${rules.max_land} acres. You have ${totalLand} acres which exceeds the limit.`
        );
      }

      // =====================================
      // CATEGORY CHECK
      // =====================================
      if (
        rules.allowed_categories &&
        rules.allowed_categories.length > 0 &&
        !rules.allowed_categories.includes(farmer.category)
      ) {
        eligible = false;
        reasons.push(
          `Your category (${farmer.category}) is not eligible. Allowed: ${rules.allowed_categories.join(", ")}`
        );
      }

      // =====================================
      // WATER SOURCE CHECK
      // =====================================
      if (rules.water_source_required) {
        const hasWaterSource = farmer.land_details?.some(
          land => land.water_source
        );
        if (!hasWaterSource) {
          eligible = false;
          reasons.push("Water source is required for this scheme");
        }
      }

      // =====================================
      // ALREADY APPLIED CHECK
      // =====================================
      const { data: existingApp } = await supabase
        .from("applications")
        .select("id, status")
        .eq("farmer_id", farmerId)
        .eq("scheme_id", scheme.id)
        .not("status", "eq", "REJECTED")
        .single();

      if (existingApp) {
        eligible = false;
        reasons.push(
          `You have already applied for this scheme. Status: ${existingApp.status?.replace(/_/g, " ")}`
        );
      }

      // =====================================
      // FINAL RESULT
      // =====================================
      if (eligible) {
        eligibleSchemes.push({
          scheme_id: scheme.id,
          scheme_name: scheme.scheme_name,
          description: scheme.description,
          department: scheme.department,
          subsidy: scheme.subsidy_percentage,
          max_subsidy: scheme.max_subsidy_amount,
          min_land: rules.min_land,
          max_land: rules.max_land,
          allowed_categories: rules.allowed_categories,
          water_source_required: rules.water_source_required
        });
      } else {
        rejectedSchemes.push({
          scheme_id: scheme.id,
          scheme_name: scheme.scheme_name,
          reasons
        });
      }
    }

    // =====================================
    // RESPONSE
    // =====================================
    res.json({
      success: true,
      farmer: {
        id: farmer.id,
        name: farmer.profiles?.full_name,
        category: farmer.category,
        total_land: farmer.land_details?.reduce(
          (sum, land) => sum + Number(land.land_area || 0), 0
        ) || 0,
        has_water_source: farmer.land_details?.some(l => l.water_source) || false
      },
      eligible_schemes: eligibleSchemes,
      rejected_schemes: rejectedSchemes,
      total_eligible: eligibleSchemes.length,
      total_not_eligible: rejectedSchemes.length
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

module.exports = { getEligibleSchemes };