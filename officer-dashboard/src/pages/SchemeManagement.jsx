import React, { useEffect, useState } from "react";
import { addSchemeAndNotify } from "../services/api";

const SchemeManagement = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    scheme_name: "",
    scheme_code: "",
    description: "",
    department: "Agriculture Department",
    subsidy_percentage: "",
    max_subsidy_amount: "",
    min_land: "",
    max_land: "",
    allowed_categories: ["SC", "ST", "OBC", "Open"],
    water_source_required: false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const handleCategoryToggle = (cat) => {
    setForm(prev => ({
      ...prev,
      allowed_categories: prev.allowed_categories.includes(cat)
        ? prev.allowed_categories.filter(c => c !== cat)
        : [...prev.allowed_categories, cat]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.scheme_name || !form.scheme_code || !form.subsidy_percentage) {
      setError("Scheme name, code and subsidy % are required");
      return;
    }

    try {
      setLoading(true);
      const res = await addSchemeAndNotify({
        scheme_name: form.scheme_name,
        scheme_code: form.scheme_code.toUpperCase(),
        description: form.description,
        department: form.department,
        subsidy_percentage: Number(form.subsidy_percentage),
        max_subsidy_amount: Number(form.max_subsidy_amount),
        min_land: Number(form.min_land) || 0,
        max_land: Number(form.max_land) || 100,
        allowed_categories: form.allowed_categories,
        water_source_required: form.water_source_required,
      });

      if (res.data.success) {
        setSuccess(`Scheme "${form.scheme_name}" added successfully! All officers and farmers have been notified.`);
        setForm({
          scheme_name: "",
          scheme_code: "",
          description: "",
          department: "Agriculture Department",
          subsidy_percentage: "",
          max_subsidy_amount: "",
          min_land: "",
          max_land: "",
          allowed_categories: ["SC", "ST", "OBC", "Open"],
          water_source_required: false,
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add scheme");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Scheme Management</h1>
        <p className="text-gray-500 text-sm">Add new government schemes — officers and farmers will be notified automatically</p>
      </div>

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 mb-4 text-sm">
          ✅ {success}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg p-4 mb-4 text-sm">
          ❌ {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Basic Info */}
          <div>
            <h3 className="font-semibold text-gray-700 text-sm mb-4 pb-2 border-b border-gray-100">
              Basic Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Scheme Name *
                </label>
                <input
                  type="text"
                  name="scheme_name"
                  value={form.scheme_name}
                  onChange={handleChange}
                  placeholder="e.g. Solar Pump Scheme"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Scheme Code *
                </label>
                <input
                  type="text"
                  name="scheme_code"
                  value={form.scheme_code}
                  onChange={handleChange}
                  placeholder="e.g. SOLAR001"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  required
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Brief description of the scheme..."
                rows={3}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 resize-none"
              />
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Department
              </label>
              <input
                type="text"
                name="department"
                value={form.department}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>
          </div>

          {/* Subsidy Info */}
          <div>
            <h3 className="font-semibold text-gray-700 text-sm mb-4 pb-2 border-b border-gray-100">
              Subsidy Details
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Subsidy Percentage (%) *
                </label>
                <input
                  type="number"
                  name="subsidy_percentage"
                  value={form.subsidy_percentage}
                  onChange={handleChange}
                  placeholder="e.g. 90"
                  min="0"
                  max="100"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Max Subsidy Amount (₹)
                </label>
                <input
                  type="number"
                  name="max_subsidy_amount"
                  value={form.max_subsidy_amount}
                  onChange={handleChange}
                  placeholder="e.g. 200000"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>
            </div>
          </div>

          {/* Eligibility Rules */}
          <div>
            <h3 className="font-semibold text-gray-700 text-sm mb-4 pb-2 border-b border-gray-100">
              Eligibility Rules
            </h3>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Minimum Land (acres)
                </label>
                <input
                  type="number"
                  name="min_land"
                  value={form.min_land}
                  onChange={handleChange}
                  placeholder="e.g. 1"
                  step="0.1"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Maximum Land (acres)
                </label>
                <input
                  type="number"
                  name="max_land"
                  value={form.max_land}
                  onChange={handleChange}
                  placeholder="e.g. 20"
                  step="0.1"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>
            </div>

            {/* Categories */}
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-600 mb-2">
                Allowed Categories
              </label>
              <div className="flex gap-3 flex-wrap">
                {["SC", "ST", "OBC", "Open"].map(cat => (
                  <label key={cat} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.allowed_categories.includes(cat)}
                      onChange={() => handleCategoryToggle(cat)}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700">{cat}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Water source */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="water_source_required"
                checked={form.water_source_required}
                onChange={handleChange}
                className="rounded"
              />
              <span className="text-sm text-gray-700">Water source required</span>
            </label>
          </div>

          {/* Submit */}
          <div className="pt-4 border-t border-gray-100">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-secondary text-white font-medium py-3 rounded-lg transition-colors duration-200 disabled:opacity-50"
            >
              {loading ? "Adding scheme..." : "✅ Add Scheme & Notify Everyone"}
            </button>
            <p className="text-xs text-gray-400 text-center mt-2">
              All registered officers and farmers will be notified automatically
            </p>
          </div>

        </form>
      </div>
    </div>
  );
};

export default SchemeManagement;