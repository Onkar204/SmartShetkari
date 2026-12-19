const supabase = require("../config/supabase");

const analyzeApplication = async (application, fraudResult) => {
  try {
    const farmer = application.farmers;
    const scheme = application.schemes;
    const rules = scheme?.scheme_rules?.[0];
    const documents = application.application_documents || [];

    let eligibilityScore = 100;
    const flags = [];
    const reasons = [];

    // =============================================
    // LAND CHECK
    // =============================================
    const totalLand = farmer?.land_details?.reduce(
      (sum, l) => sum + Number(l.land_area || 0), 0
    ) || 0;

    if (rules?.min_land && totalLand < rules.min_land) {
      eligibilityScore -= 40;
      flags.push(`Land ${totalLand} acres is below minimum ${rules.min_land} acres`);
      reasons.push("Insufficient land");
    }

    if (rules?.max_land && totalLand > rules.max_land) {
      eligibilityScore -= 20;
      flags.push(`Land ${totalLand} acres exceeds maximum ${rules.max_land} acres`);
      reasons.push("Land exceeds limit");
    }

    // =============================================
    // CATEGORY CHECK
    // =============================================
    if (
      rules?.allowed_categories &&
      !rules.allowed_categories.includes(farmer?.category)
    ) {
      eligibilityScore -= 40;
      flags.push(`Farmer category ${farmer?.category} not eligible for this scheme`);
      reasons.push("Category not eligible");
    }

    // =============================================
    // WATER SOURCE CHECK
    // =============================================
    if (rules?.water_source_required) {
      const hasWater = farmer?.land_details?.some(l => l.water_source);
      if (!hasWater) {
        eligibilityScore -= 20;
        flags.push("No water source found on land records");
        reasons.push("Water source missing");
      }
    }

    // =============================================
    // DOCUMENT CHECK
    // =============================================
    const totalDocs = documents.length;
    const verifiedDocs = documents.filter(
      d => d.verification_status === "VERIFIED"
    ).length;
    const pendingDocs = documents.filter(
      d => d.verification_status === "PENDING"
    ).length;

    if (totalDocs === 0) {
      eligibilityScore -= 30;
      flags.push("No documents uploaded");
    } else if (pendingDocs > 0) {
      eligibilityScore -= 10;
      flags.push(`${pendingDocs} document(s) pending verification`);
    }

    // =============================================
    // FRAUD SCORE IMPACT
    // =============================================
    if (fraudResult.fraud_score >= 60) {
      eligibilityScore -= 30;
      flags.push("High fraud risk detected");
    } else if (fraudResult.fraud_score >= 30) {
      eligibilityScore -= 15;
      flags.push("Medium fraud risk detected");
    }

    // Keep score between 0 and 100
    eligibilityScore = Math.max(0, Math.min(100, eligibilityScore));

    // =============================================
    // DETERMINE DECISION
    // =============================================
    let ai_decision;
    let eligibility_status;

    if (eligibilityScore >= 75 && fraudResult.fraud_score < 30) {
      ai_decision = "RECOMMENDED_APPROVE";
      eligibility_status = "ELIGIBLE";
    } else if (eligibilityScore < 40 || fraudResult.fraud_score >= 60) {
      ai_decision = "RECOMMENDED_REJECT";
      eligibility_status = "NOT_ELIGIBLE";
    } else {
      ai_decision = "NEEDS_REVIEW";
      eligibility_status = "NEEDS_REVIEW";
    }

    // =============================================
    // GENERATE SUMMARY
    // =============================================
    let ai_summary = "";

    if (ai_decision === "RECOMMENDED_APPROVE") {
      ai_summary = `Application looks clean. Farmer has ${totalLand} acres of land which meets scheme requirements. ` +
        `Category ${farmer?.category} is eligible. ` +
        `${verifiedDocs} of ${totalDocs} documents verified. ` +
        `Fraud risk is ${fraudResult.risk_level}. Recommended for approval.`;
    } else if (ai_decision === "RECOMMENDED_REJECT") {
      ai_summary = `Application has critical issues: ${reasons.join(", ")}. ` +
        `Eligibility score is ${eligibilityScore}/100. ` +
        `Fraud risk is ${fraudResult.risk_level}. Recommended for rejection.`;
    } else {
      ai_summary = `Application needs manual review. Eligibility score: ${eligibilityScore}/100. ` +
        `Issues found: ${flags.slice(0, 2).join("; ")}. ` +
        `Officer should verify documents and land records before deciding.`;
    }

    return {
      eligibility_score: eligibilityScore,
      ai_decision,
      eligibility_status,
      ai_summary,
      ai_flags: flags
    };

  } catch (err) {
    console.error("AI Service error:", err.message);
    return {
      eligibility_score: 50,
      ai_decision: "NEEDS_REVIEW",
      eligibility_status: "PENDING",
      ai_summary: "AI analysis could not be completed. Manual review required.",
      ai_flags: ["ANALYSIS_ERROR"]
    };
  }
};

module.exports = { analyzeApplication };