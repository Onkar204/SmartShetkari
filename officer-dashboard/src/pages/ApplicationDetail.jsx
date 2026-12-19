import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getApplicationDetail,
  runAIScrutiny,
  approveApplication,
  rejectApplication,
  sendBackApplication,
} from "../services/api";

const RiskBadge = ({ level }) => {
  const colors = {
    LOW: "bg-green-100 text-green-700 border border-green-200",
    MEDIUM: "bg-yellow-100 text-yellow-700 border border-yellow-200",
    HIGH: "bg-red-100 text-red-700 border border-red-200",
  };
  return (
    <span className={`text-xs px-3 py-1 rounded-full font-medium ${colors[level] || colors.LOW}`}>
      {level} Risk
    </span>
  );
};

const Section = ({ title, children }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-4">
    <h3 className="font-semibold text-gray-700 text-sm mb-4 pb-2 border-b border-gray-100">
      {title}
    </h3>
    {children}
  </div>
);

const Field = ({ label, value }) => (
  <div className="mb-3">
    <p className="text-xs text-gray-400 mb-0.5">{label}</p>
    <p className="text-sm text-gray-800 font-medium">{value || "—"}</p>
  </div>
);

const ApplicationDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    fetchDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await getApplicationDetail(id);
      setApplication(res.data.application);
    } catch (err) {
      setError("Failed to load application");
    } finally {
      setLoading(false);
    }
  };

  const handleAIScrutiny = async () => {
    try {
      setAiLoading(true);
      await runAIScrutiny(id);
      await fetchDetail();
      setSuccessMsg("AI scrutiny completed!");
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      setError("AI scrutiny failed");
    } finally {
      setAiLoading(false);
    }
  };

  const handleAction = async (action) => {
    if (!remarks && action !== "approve") {
      setError("Please add remarks before taking action");
      return;
    }
    try {
      setActionLoading(true);
      setError("");

      if (action === "approve") {
        await approveApplication(id, { remarks: remarks || "Approved" });
        setSuccessMsg("Application approved successfully!");
      } else if (action === "reject") {
        await rejectApplication(id, { remarks });
        setSuccessMsg("Application rejected");
      } else if (action === "sendback") {
        await sendBackApplication(id, { remarks });
        setSuccessMsg("Application sent back for correction");
      }

      setTimeout(() => {
        navigate("/dashboard");
      }, 2000);

    } catch (err) {
      setError(err.response?.data?.message || "Action failed");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-screen">
        <p className="text-gray-400">Loading application...</p>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="p-6">
        <p className="text-red-400">Application not found</p>
      </div>
    );
  }

  const farmer = application.farmers;
  const scheme = application.schemes;
  const aiAnalysis = application.ai_analysis?.[0];
  const documents = application.application_documents || [];
  const fraudReports = application.fraud_reports || [];
  const timeline = application.application_timeline || [];
  const land = farmer?.land_details?.[0];

  return (
    <div className="p-6 max-w-7xl mx-auto">

      {/* Back button + Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate("/dashboard")}
          className="text-gray-400 hover:text-gray-600 text-sm"
        >
          ← Back
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-800">
            {application.application_number}
          </h1>
          <p className="text-gray-500 text-sm">{scheme?.scheme_name}</p>
        </div>
        <RiskBadge level={application.risk_level} />
        <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-medium">
          {application.status?.replace(/_/g, " ")}
        </span>
      </div>

      {/* Success / Error messages */}
      {successMsg && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-3 mb-4 text-sm">
          ✅ {successMsg}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg p-3 mb-4 text-sm">
          ❌ {error}
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">

        {/* LEFT COLUMN */}
        <div className="col-span-2 space-y-4">

          {/* Farmer Details */}
          <Section title="👨‍🌾 Farmer Details">
            <div className="grid grid-cols-3 gap-4">
              <Field label="Full Name" value={farmer?.profiles?.full_name} />
              <Field label="Farmer ID" value={farmer?.farmer_id} />
              <Field label="Category" value={farmer?.category} />
              <Field label="Gender" value={farmer?.gender} />
              <Field label="Mobile" value={farmer?.profiles?.mobile} />
              <Field label="Aadhaar" value={
                farmer?.aadhaar_number
                  ? `XXXX XXXX ${farmer.aadhaar_number.slice(-4)}`
                  : "—"
              } />
            </div>
          </Section>

          {/* Land Details */}
          <Section title="🌾 Land Details">
            {land ? (
              <div className="grid grid-cols-3 gap-4">
                <Field label="Land Area" value={`${land.land_area} acres`} />
                <Field label="Survey Number" value={land.survey_number} />
                <Field label="Gut Number" value={land.gut_number} />
                <Field label="Water Source" value={land.water_source ? "Available ✅" : "Not Available ❌"} />
                <Field label="Soil Type" value={land.soil_type} />
                <Field label="Irrigation Source" value={land.irrigation_source} />
              </div>
            ) : (
              <p className="text-gray-400 text-sm">No land details found</p>
            )}
          </Section>

          {/* Scheme Details */}
          <Section title="📋 Scheme Details">
            <div className="grid grid-cols-3 gap-4">
              <Field label="Scheme Name" value={scheme?.scheme_name} />
              <Field label="Scheme Code" value={scheme?.scheme_code} />
              <Field label="Department" value={scheme?.department} />
              <Field label="Subsidy %" value={`${scheme?.subsidy_percentage}%`} />
              <Field label="Max Subsidy" value={`₹${scheme?.max_subsidy_amount?.toLocaleString()}`} />
            </div>
          </Section>

          {/* Documents */}
          <Section title="📁 Uploaded Documents">
            {documents.length === 0 ? (
              <p className="text-gray-400 text-sm">No documents uploaded</p>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        {doc.document_name}
                      </p>
                      <p className="text-xs text-gray-400">{doc.document_code}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        doc.ocr_status === "COMPLETED"
                          ? "bg-green-100 text-green-700"
                          : doc.ocr_status === "FAILED"
                          ? "bg-red-100 text-red-700"
                          : "bg-gray-100 text-gray-500"
                      }`}>
                        OCR: {doc.ocr_status}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        doc.verification_status === "VERIFIED"
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}>
                        {doc.verification_status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Timeline */}
          <Section title="🕐 Application Timeline">
            {timeline.length === 0 ? (
              <p className="text-gray-400 text-sm">No timeline events</p>
            ) : (
              <div className="space-y-3">
                {timeline.map((event) => (
                  <div key={event.id} className="flex gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">{event.title}</p>
                      <p className="text-xs text-gray-400">{event.description}</p>
                      <p className="text-xs text-gray-300 mt-0.5">
                        {new Date(event.created_at).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-4">

          {/* AI Scrutiny */}
          <Section title="🤖 AI Scrutiny">
            {!aiAnalysis ? (
              <div>
                <p className="text-gray-400 text-sm mb-3">
                  AI scrutiny not run yet
                </p>
                <button
                  onClick={handleAIScrutiny}
                  disabled={aiLoading}
                  className="w-full bg-primary text-white text-sm py-2 rounded-lg hover:bg-secondary transition-colors disabled:opacity-50"
                >
                  {aiLoading ? "Running..." : "Run AI Scrutiny"}
                </button>
              </div>
            ) : (
              <div>
                <div className={`p-3 rounded-lg mb-3 text-sm ${
                  aiAnalysis.ai_decision === "RECOMMENDED_APPROVE"
                    ? "bg-green-50 border border-green-200"
                    : aiAnalysis.ai_decision === "RECOMMENDED_REJECT"
                    ? "bg-red-50 border border-red-200"
                    : "bg-yellow-50 border border-yellow-200"
                }`}>
                  <p className={`font-medium text-xs mb-1 ${
                    aiAnalysis.ai_decision === "RECOMMENDED_APPROVE"
                      ? "text-green-700"
                      : aiAnalysis.ai_decision === "RECOMMENDED_REJECT"
                      ? "text-red-700"
                      : "text-yellow-700"
                  }`}>
                    {aiAnalysis.ai_decision?.replace(/_/g, " ")}
                  </p>
                  <p className="text-gray-600 text-xs leading-relaxed">
                    {aiAnalysis.ai_summary}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="bg-gray-50 rounded-lg p-2 text-center">
                    <p className="text-xs text-gray-400">Eligibility</p>
                    <p className="text-lg font-bold text-primary">
                      {aiAnalysis.eligibility_score}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-2 text-center">
                    <p className="text-xs text-gray-400">Fraud Score</p>
                    <p className={`text-lg font-bold ${
                      aiAnalysis.fraud_score > 60
                        ? "text-red-600"
                        : aiAnalysis.fraud_score > 30
                        ? "text-yellow-600"
                        : "text-green-600"
                    }`}>
                      {aiAnalysis.fraud_score}
                    </p>
                  </div>
                </div>

                {aiAnalysis.ai_flags?.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-400 mb-2">Flags</p>
                    {aiAnalysis.ai_flags.map((flag, i) => (
                      <div
                        key={i}
                        className="text-xs bg-yellow-50 text-yellow-700 px-2 py-1 rounded mb-1"
                      >
                        ⚠️ {flag}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={handleAIScrutiny}
                  disabled={aiLoading}
                  className="w-full mt-2 border border-primary text-primary text-xs py-1.5 rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-50"
                >
                  {aiLoading ? "Running..." : "Re-run AI Scrutiny"}
                </button>
              </div>
            )}
          </Section>

          {/* Fraud Reports */}
          {fraudReports.length > 0 && (
            <Section title="🚨 Fraud Alerts">
              {fraudReports.map((report) => (
                <div
                  key={report.id}
                  className="bg-red-50 border border-red-200 rounded-lg p-3 mb-2"
                >
                  <p className="text-xs font-medium text-red-700">
                    {report.fraud_type?.replace(/_/g, " ")}
                  </p>
                  <p className="text-xs text-red-500 mt-1">
                    {report.fraud_description}
                  </p>
                </div>
              ))}
            </Section>
          )}

          {/* Officer Action */}
          <Section title="✅ Officer Action">
            <div className="mb-3">
              <label className="block text-xs text-gray-500 mb-1">
                Remarks
              </label>
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Add your remarks here..."
                rows={3}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-secondary resize-none"
              />
            </div>

            <div className="space-y-2">
              <button
                onClick={() => handleAction("approve")}
                disabled={actionLoading}
                className="w-full bg-green-600 hover:bg-green-700 text-white text-sm py-2.5 rounded-lg transition-colors disabled:opacity-50 font-medium"
              >
                ✅ Approve Application
              </button>
              <button
                onClick={() => handleAction("sendback")}
                disabled={actionLoading}
                className="w-full bg-yellow-500 hover:bg-yellow-600 text-white text-sm py-2.5 rounded-lg transition-colors disabled:opacity-50 font-medium"
              >
                🔄 Send Back for Correction
              </button>
              <button
                onClick={() => handleAction("reject")}
                disabled={actionLoading}
                className="w-full bg-red-600 hover:bg-red-700 text-white text-sm py-2.5 rounded-lg transition-colors disabled:opacity-50 font-medium"
              >
                ❌ Reject Application
              </button>
            </div>
          </Section>

        </div>
      </div>
    </div>
  );
};

export default ApplicationDetail;