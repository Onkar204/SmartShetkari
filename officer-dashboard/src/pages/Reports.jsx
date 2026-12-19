import React, { useEffect, useState } from "react";
import { getPendingApplications } from "../services/api";

const Reports = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await getPendingApplications();
      setApplications(res.data.applications || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    total: applications.length,
    high: applications.filter((a) => a.risk_level === "HIGH").length,
    medium: applications.filter((a) => a.risk_level === "MEDIUM").length,
    low: applications.filter((a) => a.risk_level === "LOW").length,
    withDocs: applications.filter((a) => a.application_documents?.length > 0).length,
    withAI: applications.filter((a) => a.ai_analysis?.length > 0).length,
  };

  // Scheme-wise breakdown
  const schemeMap = {};
  applications.forEach((app) => {
    const name = app.schemes?.scheme_name || "Unknown";
    schemeMap[name] = (schemeMap[name] || 0) + 1;
  });

  // Category-wise breakdown
  const categoryMap = {};
  applications.forEach((app) => {
    const cat = app.farmers?.category || "Unknown";
    categoryMap[cat] = (categoryMap[cat] || 0) + 1;
  });

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <p className="text-gray-400">Loading reports...</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Reports</h1>
        <p className="text-gray-500 text-sm">Application statistics and analytics</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-gray-400 text-xs mb-1">Total Pending</p>
          <p className="text-3xl font-bold text-gray-800">{stats.total}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-gray-400 text-xs mb-1">Documents Uploaded</p>
          <p className="text-3xl font-bold text-blue-600">{stats.withDocs}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-gray-400 text-xs mb-1">AI Scrutiny Done</p>
          <p className="text-3xl font-bold text-purple-600">{stats.withAI}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Risk Breakdown */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-700 text-sm mb-4">
            Risk Level Breakdown
          </h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Low Risk</span>
                <span>{stats.low}</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full">
                <div
                  className="h-2 bg-green-500 rounded-full"
                  style={{ width: stats.total ? `${(stats.low / stats.total) * 100}%` : "0%" }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Medium Risk</span>
                <span>{stats.medium}</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full">
                <div
                  className="h-2 bg-yellow-500 rounded-full"
                  style={{ width: stats.total ? `${(stats.medium / stats.total) * 100}%` : "0%" }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>High Risk</span>
                <span>{stats.high}</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full">
                <div
                  className="h-2 bg-red-500 rounded-full"
                  style={{ width: stats.total ? `${(stats.high / stats.total) * 100}%` : "0%" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-700 text-sm mb-4">
            Farmer Category Breakdown
          </h3>
          {Object.keys(categoryMap).length === 0 ? (
            <p className="text-gray-400 text-sm">No data available</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(categoryMap).map(([cat, count]) => (
                <div key={cat}>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{cat}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full">
                    <div
                      className="h-2 bg-primary rounded-full"
                      style={{ width: `${(count / stats.total) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Scheme Breakdown */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-700 text-sm mb-4">
          Scheme-wise Applications
        </h3>
        {Object.keys(schemeMap).length === 0 ? (
          <p className="text-gray-400 text-sm">No data available</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-100">
                  <th className="text-left p-3">Scheme Name</th>
                  <th className="text-left p-3">Applications</th>
                  <th className="text-left p-3">Share</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(schemeMap).map(([scheme, count]) => (
                  <tr key={scheme} className="border-b border-gray-50">
                    <td className="p-3 text-sm text-gray-700">{scheme}</td>
                    <td className="p-3 text-sm font-medium text-gray-800">{count}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-gray-100 rounded-full">
                          <div
                            className="h-2 bg-secondary rounded-full"
                            style={{ width: `${(count / stats.total) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-400">
                          {Math.round((count / stats.total) * 100)}%
                        </span>
                      </div>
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

export default Reports;