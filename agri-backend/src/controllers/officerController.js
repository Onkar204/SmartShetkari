const supabase = require("../config/supabase");
const { analyzeApplication } = require("../services/aiService");
const { runFraudCheck } = require("../services/fraudService");
const { notifyUser } = require("./notificationController");

// =============================================
// GET PENDING APPLICATIONS FOR OFFICER
// =============================================
const getPendingApplications = async (req, res) => {
  try {
    const officerId = req.user.id;
    const officerLevel = req.user.officer_level;
    const districtId = req.user.district_id;
    const talukaId = req.user.taluka_id;

    // Status each officer level sees
    const statusMap = {
      TALUKA: ["SUBMITTED", "RE_SUBMITTED"],
      DISTRICT: ["UNDER_DISTRICT_REVIEW"],
      STATE: ["UNDER_DISTRICT_REVIEW", "APPROVED"],
    };
    const statuses = statusMap[officerLevel] || ["SUBMITTED"];

    // Build query
    let query = supabase
      .from("applications")
      .select(`
        *,
        farmers(
          *,
          profiles(*),
          land_details(*)
        ),
        schemes(*),
        ai_analysis(*),
        application_documents(*),
        fraud_reports(*)
      `)
      .in("status", statuses)
      .eq("is_deleted", false)
      .order("submitted_at", { ascending: true });

    // Filter by jurisdiction
    if (officerLevel === "TALUKA" && talukaId) {
      // Taluka officer sees only their taluka's farmers
      const { data: talukaFarmers } = await supabase
        .from("farmers")
        .select("id")
        .eq("taluka_id", talukaId);

      const farmerIds = talukaFarmers?.map(f => f.id) || [];

      if (farmerIds.length > 0) {
        query = query.in("farmer_id", farmerIds);
      } else {
        // No farmers in this taluka yet
        return res.json({
          success: true,
          count: 0,
          applications: []
        });
      }
    } else if (officerLevel === "DISTRICT" && districtId) {
      // District officer sees only their district's farmers
      const { data: districtFarmers } = await supabase
        .from("farmers")
        .select("id")
        .eq("district_id", districtId);

      const farmerIds = districtFarmers?.map(f => f.id) || [];

      if (farmerIds.length > 0) {
        query = query.in("farmer_id", farmerIds);
      } else {
        return res.json({
          success: true,
          count: 0,
          applications: []
        });
      }
    }
    // STATE officer sees all applications — no filter needed

    const { data: applications, error } = await query;

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }

    res.json({
      success: true,
      count: applications.length,
      applications,
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// =============================================
// GET SINGLE APPLICATION DETAIL
// =============================================
const getApplicationDetail = async (req, res) => {
  try {
    const { application_id } = req.params;

    const { data: application, error } = await supabase
      .from("applications")
      .select(`
        *,
        farmers(
          *,
          profiles(*),
          land_details(*),
          bank_details(*)
        ),
        schemes(
          *,
          scheme_rules(*)
        ),
        ai_analysis(*),
        application_documents(*),
        fraud_reports(*),
        workflow_logs(*),
        application_timeline(*)
      `)
      .eq("id", application_id)
      .single();

    if (error || !application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    res.json({
      success: true,
      application,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// =============================================
// RUN AI SCRUTINY ON APPLICATION
// =============================================
const runAIScrutiny = async (req, res) => {
  try {
    const { application_id } = req.params;

    const { data: application, error } = await supabase
      .from("applications")
      .select(`
        *,
        farmers(
          *,
          profiles(*),
          land_details(*)
        ),
        schemes(
          *,
          scheme_rules(*)
        ),
        application_documents(*)
      `)
      .eq("id", application_id)
      .single();

    if (error || !application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    // Run fraud check first
    const fraudResult = await runFraudCheck(application);

    // Run AI analysis
    const aiResult = await analyzeApplication(application, fraudResult);

    // Check if ai_analysis already exists
    const { data: existingAnalysis } = await supabase
      .from("ai_analysis")
      .select("id")
      .eq("application_id", application_id)
      .single();

    let savedAnalysis;

    if (existingAnalysis) {
      const { data, error: updateError } = await supabase
        .from("ai_analysis")
        .update({
          eligibility_score: aiResult.eligibility_score,
          fraud_score: fraudResult.fraud_score,
          ai_decision: aiResult.ai_decision,
          ai_summary: aiResult.ai_summary,
          ai_flags: aiResult.ai_flags,
        })
        .eq("application_id", application_id)
        .select()
        .single();

      if (updateError) {
        console.log("AI ANALYSIS UPDATE ERROR:", updateError);
      }
      savedAnalysis = data;
    } else {
      const { data, error: insertError } = await supabase
        .from("ai_analysis")
        .insert([{
          application_id,
          eligibility_score: aiResult.eligibility_score,
          fraud_score: fraudResult.fraud_score,
          ai_decision: aiResult.ai_decision,
          ai_summary: aiResult.ai_summary,
          ai_flags: aiResult.ai_flags,
        }])
        .select()
        .single();

      if (insertError) {
        console.log("AI ANALYSIS INSERT ERROR:", insertError);
      }
      savedAnalysis = data;
    }

    // Update application status and risk
    await supabase
      .from("applications")
      .update({
        status: "AI_VALIDATED",
        risk_score: fraudResult.fraud_score,
        risk_level: fraudResult.risk_level,
        eligibility_status: aiResult.eligibility_status,
      })
      .eq("id", application_id);

    // Save fraud reports if any
    if (fraudResult.flags && fraudResult.flags.length > 0) {
      const fraudInserts = fraudResult.flags.map((flag) => ({
        application_id,
        fraud_type: flag.type,
        fraud_description: flag.description,
        risk_level: fraudResult.risk_level,
        detected_by: "AI_SYSTEM",
      }));
      await supabase.from("fraud_reports").insert(fraudInserts);
    }

    // Add timeline entry
    await supabase.from("application_timeline").insert([{
      application_id,
      event_type: "AI_SCRUTINY",
      title: "AI Scrutiny Completed",
      description: `AI analysis done. Decision: ${aiResult.ai_decision}. Risk: ${fraudResult.risk_level}`,
      actor_type: "SYSTEM",
      actor_id: null,
    }]);

    // Notify farmer about AI scrutiny result
    const { data: farmer } = await supabase
      .from("farmers")
      .select("profile_id")
      .eq("id", application.farmer_id)
      .single();

    if (farmer?.profile_id) {
      await notifyUser(
        farmer.profile_id,
        "AI Scrutiny Completed 🤖",
        `Your application ${application.application_number} has been reviewed by our AI system. Decision: ${aiResult.ai_decision?.replace(/_/g, " ")}. Risk level: ${fraudResult.risk_level}.`
      );
    }

    res.json({
      success: true,
      ai_analysis: savedAnalysis,
      fraud_result: fraudResult,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// =============================================
// APPROVE APPLICATION
// =============================================
const approveApplication = async (req, res) => {
  try {
    const officerId = req.user.id;
    const officerLevel = req.user.officer_level;
    const { application_id } = req.params;
    const { remarks } = req.body;

    const { data: application, error } = await supabase
      .from("applications")
      .select("*")
      .eq("id", application_id)
      .single();

    if (error || !application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    const nextStatusMap = {
      TALUKA: "UNDER_DISTRICT_REVIEW",
      DISTRICT: "APPROVED",
      STATE: "FUND_PENDING",
    };

    const previousStatus = application.status;
    const newStatus = nextStatusMap[officerLevel] || "APPROVED";

    // Update application status
    await supabase
      .from("applications")
      .update({
        status: newStatus,
        current_officer_id: officerId,
        ...(newStatus === "APPROVED" && {
          approved_at: new Date().toISOString(),
        }),
      })
      .eq("id", application_id);

    // Log workflow
    await supabase.from("workflow_logs").insert([{
      application_id,
      officer_id: officerId,
      previous_status: previousStatus,
      new_status: newStatus,
      action_taken: "APPROVED",
      remarks: remarks || "Approved by officer",
    }]);

    // Add timeline entry
    await supabase.from("application_timeline").insert([{
      application_id,
      event_type: "STATUS_CHANGE",
      title: `Approved by ${officerLevel} Officer`,
      description: remarks || "Application approved",
      actor_type: "OFFICER",
      actor_id: officerId,
    }]);

    // =============================================
    // AUTO-ASSIGN TO DISTRICT OFFICER
    // =============================================
    if (newStatus === "UNDER_DISTRICT_REVIEW") {
      const { data: appFarmer } = await supabase
        .from("farmers")
        .select("district_id")
        .eq("id", application.farmer_id)
        .single();

      if (appFarmer?.district_id) {
        const { data: districtOfficer } = await supabase
          .from("officers")
          .select("id, profile_id")
          .eq("district_id", appFarmer.district_id)
          .eq("officer_level", "DISTRICT")
          .single();

        if (districtOfficer) {
          // Update application with district officer
          await supabase
            .from("applications")
            .update({ current_officer_id: districtOfficer.id })
            .eq("id", application_id);

          // Notify district officer
          if (districtOfficer.profile_id) {
            await notifyUser(
              districtOfficer.profile_id,
              "Application Forwarded 📋",
              `Application ${application.application_number} has been approved by Taluka officer and forwarded to you for district review.`
            );
          }
        }
      }
    }

    // =============================================
    // AUTO-ASSIGN TO STATE OFFICER
    // =============================================
    if (newStatus === "APPROVED") {
      const { data: stateOfficer } = await supabase
        .from("officers")
        .select("id, profile_id")
        .eq("officer_level", "STATE")
        .single();

      if (stateOfficer) {
        await supabase
          .from("applications")
          .update({ current_officer_id: stateOfficer.id })
          .eq("id", application_id);

        if (stateOfficer.profile_id) {
          await notifyUser(
            stateOfficer.profile_id,
            "Application Approved 📋",
            `Application ${application.application_number} has been approved by District officer.`
          );
        }
      }
    }

    // Notify farmer
    const { data: farmer } = await supabase
      .from("farmers")
      .select("profile_id")
      .eq("id", application.farmer_id)
      .single();

    if (farmer?.profile_id) {
      await notifyUser(
        farmer.profile_id,
        "Application Approved ✅",
        `Your application ${application.application_number} has been approved by ${officerLevel} officer. ${remarks || ""}`
      );
    }

    res.json({
      success: true,
      message: `Application ${newStatus.toLowerCase().replace(/_/g, " ")}`,
      new_status: newStatus,
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// =============================================
// REJECT APPLICATION
// =============================================
const rejectApplication = async (req, res) => {
  try {
    const officerId = req.user.id;
    const { application_id } = req.params;
    const { remarks } = req.body;

    if (!remarks) {
      return res.status(400).json({
        success: false,
        message: "Rejection remarks are required",
      });
    }

    const { data: application } = await supabase
      .from("applications")
      .select("*")
      .eq("id", application_id)
      .single();

    await supabase
      .from("applications")
      .update({
        status: "REJECTED",
        current_officer_id: officerId,
        rejected_at: new Date().toISOString(),
      })
      .eq("id", application_id);

    await supabase.from("workflow_logs").insert([{
      application_id,
      officer_id: officerId,
      previous_status: application.status,
      new_status: "REJECTED",
      action_taken: "REJECTED",
      remarks,
    }]);

    await supabase.from("application_timeline").insert([{
      application_id,
      event_type: "STATUS_CHANGE",
      title: "Application Rejected",
      description: remarks,
      actor_type: "OFFICER",
      actor_id: officerId,
    }]);

    // Notify farmer
    const { data: farmer } = await supabase
      .from("farmers")
      .select("profile_id")
      .eq("id", application.farmer_id)
      .single();

    if (farmer?.profile_id) {
      await notifyUser(
        farmer.profile_id,
        "Application Rejected ❌",
        `Your application ${application.application_number} has been rejected. Reason: ${remarks}`
      );
    }

    res.json({
      success: true,
      message: "Application rejected",
      new_status: "REJECTED",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// =============================================
// SEND BACK FOR CORRECTION
// =============================================
const sendBackApplication = async (req, res) => {
  try {
    const officerId = req.user.id;
    const { application_id } = req.params;
    const { remarks } = req.body;

    if (!remarks) {
      return res.status(400).json({
        success: false,
        message: "Remarks required when sending back",
      });
    }

    const { data: application } = await supabase
      .from("applications")
      .select("*")
      .eq("id", application_id)
      .single();

    await supabase
      .from("applications")
      .update({
        status: "SENT_BACK",
        current_officer_id: officerId,
      })
      .eq("id", application_id);

    await supabase.from("workflow_logs").insert([{
      application_id,
      officer_id: officerId,
      previous_status: application.status,
      new_status: "SENT_BACK",
      action_taken: "SENT_BACK",
      remarks,
    }]);

    await supabase.from("application_timeline").insert([{
      application_id,
      event_type: "STATUS_CHANGE",
      title: "Sent Back for Correction",
      description: remarks,
      actor_type: "OFFICER",
      actor_id: officerId,
    }]);

    // Notify farmer
    const { data: farmer } = await supabase
      .from("farmers")
      .select("profile_id")
      .eq("id", application.farmer_id)
      .single();

    if (farmer?.profile_id) {
      await notifyUser(
        farmer.profile_id,
        "Correction Required 🔄",
        `Your application ${application.application_number} has been sent back for correction. Officer remarks: ${remarks}`
      );
    }

    res.json({
      success: true,
      message: "Application sent back for correction",
      new_status: "SENT_BACK",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

module.exports = {
  getPendingApplications,
  getApplicationDetail,
  runAIScrutiny,
  approveApplication,
  rejectApplication,
  sendBackApplication,
};