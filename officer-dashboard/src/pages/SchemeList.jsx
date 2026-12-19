import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const SchemeList = () => {
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchSchemes();
  }, []);

  const fetchSchemes = async () => {
    try {
      const res = await api.get("/schemes/all");
      setSchemes(res.data.schemes || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (schemeId, currentStatus) => {
    try {
      await api.patch(`/schemes/${schemeId}/toggle`);
      setSchemes(prev =>
        prev.map(s =>
          s.id === schemeId ? { ...s, is_active: !currentStatus } : s
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">All Schemes</h1>
          <p className="text-gray-500 text-sm">
            Manage government schemes — {schemes.length} total
          </p>
        </div>
        <button
          onClick={() => navigate("/schemes/add")}
          className="bg-primary text-white text-sm px-4 py-2 rounded-lg hover:bg-secondary transition-colors"
        >
          + Add New Scheme
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-gray-400 text-xs mb-1">Total schemes</p>
          <p className="text-2xl font-bold text-gray-800">{schemes.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-gray-400 text-xs mb-1">Active schemes</p>
          <p className="text-2xl font-bold text-green-600">
            {schemes.filter(s => s.is_active).length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-gray-400 text-xs mb-1">Total applications</p>
          <p className="text-2xl font-bold text-blue-600">
            {schemes.reduce((sum, s) => sum + (s.application_count || 0), 0)}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-center text-gray-400 py-8">Loading schemes...</div>
      ) : schemes.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center text-gray-400">
          No schemes found
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {schemes.map((scheme) => (
            <div
              key={scheme.id}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
            >
              <div className="flex items-start justify-between">
                {/* Left - scheme info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-gray-800 text-base">
                      {scheme.scheme_name}
                    </h3>
                    <span className="text-xs font-mono bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                      {scheme.scheme_code}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      scheme.is_active
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}>
                      {scheme.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <p className="text-sm text-gray-500 mb-3">{scheme.description}</p>

                  {/* Scheme details grid */}
                  <div className="grid grid-cols-4 gap-3">
                    <div className="bg-green-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-400 mb-1">Subsidy</p>
                      <p className="text-lg font-bold text-green-600">
                        {scheme.subsidy_percentage}%
                      </p>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-400 mb-1">Max Amount</p>
                      <p className="text-sm font-bold text-blue-600">
                        ₹{scheme.max_subsidy_amount?.toLocaleString() || "—"}
                      </p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-400 mb-1">Applications</p>
                      <p className="text-lg font-bold text-purple-600">
                        {scheme.application_count || 0}
                      </p>
                    </div>
                    <div className="bg-orange-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-400 mb-1">Min Land</p>
                      <p className="text-sm font-bold text-orange-600">
                        {scheme.scheme_rules?.[0]?.min_land || 0} acres
                      </p>
                    </div>
                  </div>

                  {/* Categories */}
                  <div className="flex gap-2 mt-3">
                    <span className="text-xs text-gray-400">Categories:</span>
                    {(scheme.scheme_rules?.[0]?.allowed_categories || []).map(cat => (
                      <span
                        key={cat}
                        className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right - actions */}
                <div className="flex flex-col gap-2 ml-4">
                  <button
                    onClick={() => toggleStatus(scheme.id, scheme.is_active)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap ${
                      scheme.is_active
                        ? "border-red-200 text-red-600 hover:bg-red-50"
                        : "border-green-200 text-green-600 hover:bg-green-50"
                    }`}
                  >
                    {scheme.is_active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SchemeList;