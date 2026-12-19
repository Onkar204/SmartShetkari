import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getNotifications } from "../services/api";

const Sidebar = () => {
  const { officer, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUnreadCount();
    // Poll every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const res = await getNotifications();
      setUnreadCount(res.data.unread_count || 0);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    
  { path: "/dashboard", icon: "📊", label: "Dashboard" },
  { path: "/applications", icon: "📋", label: "Applications" },
  { path: "/schemes", icon: "🌾", label: "Schemes" },
  { path: "/notifications", icon: "🔔", label: "Notifications", badge: unreadCount },
  { path: "/reports", icon: "📈", label: "Reports" },
];


  return (
    <div className="w-64 bg-primary min-h-screen flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-blue-800">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🌾</span>
          <div>
            <h1 className="text-white font-bold text-sm">SmartShetakari</h1>
            <p className="text-blue-300 text-xs">Officer Portal</p>
          </div>
        </div>
      </div>

      {/* Officer Info */}
      <div className="p-4 border-b border-blue-800">
        <div className="bg-blue-800 rounded-lg p-3">
          <p className="text-white text-sm font-medium">
            {officer?.profile?.full_name || "Officer"}
          </p>
          <p className="text-blue-300 text-xs">{officer?.designation}</p>
          <span className="inline-block mt-1 bg-blue-600 text-blue-100 text-xs px-2 py-0.5 rounded-full">
            {officer?.officer_level} Level
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-white text-primary font-medium"
                  : "text-blue-200 hover:bg-blue-800"
              }`
            }
          >
            <span>{item.icon}</span>
            <span className="flex-1">{item.label}</span>
            {item.badge > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                {item.badge > 9 ? "9+" : item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-4">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm text-blue-200 hover:bg-blue-800 transition-colors"
        >
          <span>🚪</span>
          Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;