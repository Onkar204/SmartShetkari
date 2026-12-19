import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getPendingApplications } from "../services/api";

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

const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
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

  const filtered = applications.filter((app) => {
    const matchSearch =
      app.application_number?.toLowerCase().includes(search.toLowerCase()) ||
      app.farmers?.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      app.farmers?.farmer_id?.toLowerCase().includes(search.toLowerCase());

    const matchFilter =
      filter === "ALL" ||
      app.risk_level === filter;

    return matchSearch && matchFilter;
  });

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Applications</h1>
        <p className="text-gray-500 text-sm">All pending applications for review</p>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4">
        <input
          type="text"
          placeholder="Search by name, app no, farmer ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
        >
          <option value="ALL">All Risk</option>
          <option value="HIGH">High Risk</option>
          <option value="MEDIUM">Medium Risk</option>
          <option value="LOW">Low Risk</option>
        </select>
        <button
          onClick={fetchApplications}
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm hover:bg-secondary transition-colors"
        >
          Refresh
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-400">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            No applications found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-100 bg-gray-50">
                  <th className="text-left p-4">Application No.</th>
                  <th className="text-left p-4">Farmer</th>
                  <th className="text-left p-4">Scheme</th>
                  <th className="text-left p-4">Land</th>
                  <th className="text-left p-4">Status</th>
                  <th className="text-left p-4">Risk</th>
                  <th className="text-left p-4">Documents</th>
                  <th className="text-left p-4">Date</th>
                  <th className="text-left p-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app) => (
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
                    <td className="p-4 text-sm text-gray-600">
                      {app.farmers?.land_details?.[0]?.land_area || "—"} acres
                    </td>
                    <td className="p-4">
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                        {app.status?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-4">
                      <RiskBadge level={app.risk_level} />
                    </td>
                    <td className="p-4 text-sm text-gray-600">
                      {app.application_documents?.length || 0} docs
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

export default Applications;