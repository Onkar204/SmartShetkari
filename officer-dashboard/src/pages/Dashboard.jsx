import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getPendingApplications } from "../services/api";
import { useAuth } from "../context/AuthContext";

const RiskBadge = ({ level }) => {
  const colors = {
    LOW: "bg-green-100 text-green-700",
    MEDIUM: "bg-yellow-100 text-yellow-700",
    HIGH: "bg-red-100 text-red-700",
  };
  return (
    <span className={`text-xs px-2 py-1 rounded-full font-medium ${colors[level] || colors.LOW}`}>
      {level} Risk
    </span>
  );
};

const StatusBadge = ({ status }) => {
  const colors = {
    SUBMITTED: "bg-blue-100 text-blue-700",
    RE_SUBMITTED: "bg-purple-100 text-purple-700",
    AI_VALIDATED: "bg-teal-100 text-teal-700",
    UNDER_TALUKA_REVIEW: "bg-orange-100 text-orange-700",
  };
  return (
    <span className={`text-xs px-2 py-1 rounded-full font-medium ${colors[status] || "bg-gray-100 text-gray-700"}`}>
      {status?.replace(/_/g, " ")}
    </span>
  );
};

const Dashboard = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { officer } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const res = await getPendingApplications();
      setApplications(res.data.applications || []);
    } catch (err) {
      setError("Failed to load applications");
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    total: applications.length,
    high: applications.filter(a => a.risk_level === "HIGH").length,
    medium: applications.filter(a => a.risk_level === "MEDIUM").length,
    low: applications.filter(a => a.risk_level === "LOW").length,
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500 text-sm">
          Welcome, {officer?.profile?.full_name || "Officer"} —{" "}
          {officer?.designation}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-gray-500 text-xs mb-1">Pending Review</p>
          <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-gray-500 text-xs mb-1">High Risk</p>
          <p className="text-2xl font-bold text-red-600">{stats.high}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-gray-500 text-xs mb-1">Medium Risk</p>
          <p className="text-2xl font-bold text-yellow-600">{stats.medium}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-gray-500 text-xs mb-1">Low Risk</p>
          <p className="text-2xl font-bold text-green-600">{stats.low}</p>
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h2 className="font-semibold text-gray-800">Pending Applications</h2>
          <button
            onClick={fetchApplications}
            className="text-xs text-secondary hover:underline"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-400">{error}</div>
        ) : applications.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            No pending applications
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-100">
                  <th className="text-left p-4">Application No.</th>
                  <th className="text-left p-4">Farmer</th>
                  <th className="text-left p-4">Scheme</th>
                  <th className="text-left p-4">Status</th>
                  <th className="text-left p-4">Risk</th>
                  <th className="text-left p-4">Date</th>
                  <th className="text-left p-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr
                    key={app.id}
                    className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                  >
                    <td className="p-4 text-xs font-mono text-gray-600">
                      {app.application_number}
                    </td>
                    <td className="p-4">
                      <p className="text-sm font-medium text-gray-800">
                        {app.farmers?.profiles?.full_name || "Unknown"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {app.farmers?.category} | {app.farmers?.farmer_id}
                      </p>
                    </td>
                    <td className="p-4 text-sm text-gray-600">
                      {app.schemes?.scheme_name}
                    </td>
                    <td className="p-4">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="p-4">
                      <RiskBadge level={app.risk_level} />
                    </td>
                    <td className="p-4 text-xs text-gray-400">
                      {new Date(app.created_at).toLocaleDateString("en-IN")}
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => navigate(`/applications/${app.id}`)}
                        className="text-xs bg-primary text-white px-3 py-1.5 rounded-lg hover:bg-secondary transition-colors"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;