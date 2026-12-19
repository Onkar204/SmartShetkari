const supabase = require("../config/supabase");

const runFraudCheck = async (application) => {
  const flags = [];
  let fraudScore = 0;
  const farmerId = application.farmer_id;
  const schemeId = application.scheme_id;

  // =============================================
  // CHECK 1: Already approved for same scheme
  // =============================================
  const { data: duplicateApps } = await supabase
    .from("applications")
    .select("id")
    .eq("farmer_id", farmerId)
    .eq("scheme_id", schemeId)
    .neq("id", application.id)
    .in("status", ["APPROVED", "TALUKA_APPROVED", "DISTRICT_APPROVED"]);

  if (duplicateApps && duplicateApps.length > 0) {
    flags.push({
      type: "DUPLICATE_SCHEME_APPLICATION",
      description: "Farmer already has an approved application for this scheme"
    });
    fraudScore += 40;
  }

  // =============================================
  // CHECK 2: Too many active applications
  // =============================================
  const { data: activeApps } = await supabase
    .from("applications")
    .select("id")
    .eq("farmer_id", farmerId)
    .in("status", ["SUBMITTED", "RE_SUBMITTED", "UNDER_TALUKA_REVIEW", "UNDER_DISTRICT_REVIEW"])
    .neq("id", application.id);

  if (activeApps && activeApps.length > 3) {
    flags.push({
      type: "TOO_MANY_ACTIVE_APPLICATIONS",
      description: `Farmer has ${activeApps.length} other active applications`
    });
    fraudScore += 20;
  }

  // =============================================
  // CHECK 3: Reused documents
  // =============================================
  const { data: appDocs } = await supabase
    .from("application_documents")
    .select("file_path, document_code")
    .eq("application_id", application.id);

  if (appDocs && appDocs.length > 0) {
    for (const doc of appDocs) {
      if (!doc.file_path) continue;

      const { data: sameDocs } = await supabase
        .from("application_documents")
        .select("application_id")
        .eq("file_path", doc.file_path)
        .neq("application_id", application.id);

      if (sameDocs && sameDocs.length > 0) {
        flags.push({
          type: "REUSED_DOCUMENT",
          description: `Document ${doc.document_code} reused from another application`
        });
        fraudScore += 25;
        break;
      }
    }
  }

  // =============================================
  // CHECK 4: No land records
  // =============================================
  const { data: farmer } = await supabase
    .from("farmers")
    .select("land_details(*)")
    .eq("id", farmerId)
    .single();

  const totalLand = farmer?.land_details?.reduce(
    (sum, l) => sum + Number(l.land_area || 0), 0
  ) || 0;

  if (totalLand === 0) {
    flags.push({
      type: "NO_LAND_RECORDS",
      description: "No land records found for this farmer"
    });
    fraudScore += 30;
  }

  // =============================================
  // CHECK 5: Application submitted too fast
  // =============================================
  const { data: recentApps } = await supabase
    .from("applications")
    .select("id, created_at")
    .eq("farmer_id", farmerId)
    .neq("id", application.id)
    .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

  if (recentApps && recentApps.length >= 3) {
    flags.push({
      type: "RAPID_SUBMISSIONS",
      description: `${recentApps.length} applications submitted within 24 hours`
    });
    fraudScore += 15;
  }

  // =============================================
  // FINAL RISK LEVEL
  // =============================================
  fraudScore = Math.min(fraudScore, 100);

  let risk_level = "LOW";
  if (fraudScore >= 60) risk_level = "HIGH";
  else if (fraudScore >= 30) risk_level = "MEDIUM";

  return {
    fraud_score: fraudScore,
    risk_level,
    flags
  };
};

module.exports = { runFraudCheck };