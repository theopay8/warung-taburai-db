import React, { useState } from "react";
import { useAuth } from "../App";
import { Bell, LogOut, User, ChevronDown } from "lucide-react";

export default function Header() {
  const { user, logout } = useAuth();
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const notifications = [
    {
      id: 1,
      text: "Stok Cabai Merah kritis di Bekasi (8 kg)",
      time: "5 menit lalu",
      type: "critical",
    },
    {
      id: 2,
      text: "Pengiriman TBR-20260703-002 sedang dalam perjalanan",
      time: "1 jam lalu",
      type: "info",
    },
    {
      id: 3,
      text: "Laporan harian telah dikirim ke email",
      time: "2 jam lalu",
      type: "success",
    },
  ];

  const roleLabel = {
    admin_pusat: "Admin Pusat",
    manajer_cabang: "Manajer Cabang",
    staf_inventaris: "Staf Inventaris",
  };

  return (
    <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-3 flex items-center justify-between">
      <div className="pl-12 md:pl-0">
        <h2 className="text-lg font-semibold text-gray-800">
          Selamat datang, {user?.nama} 👋
        </h2>
        <p className="text-xs text-gray-500">
          {roleLabel[user?.role]} • {user?.lokasi}
        </p>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotif(!showNotif);
              setShowProfile(false);
            }}
            className="relative p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <Bell size={20} className="text-gray-600" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          {showNotif && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50">
              <div className="p-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-800">Notifikasi</h3>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 border-b border-gray-50 hover:bg-gray-50 cursor-pointer"
                  >
                    <div className="flex items-start gap-2">
                      <div
                        className={`w-2 h-2 rounded-full mt-1.5 ${
                          n.type === "critical"
                            ? "bg-red-500"
                            : n.type === "success"
                              ? "bg-green-500"
                              : "bg-blue-500"
                        }`}
                      ></div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-700">{n.text}</p>
                        <p className="text-xs text-gray-400 mt-1">{n.time}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => {
              setShowProfile(!showProfile);
              setShowNotif(false);
            }}
            className="flex items-center gap-2 p-1.5 hover:bg-gray-100 rounded-lg transition"
          >
            <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
              {user?.nama?.charAt(0)}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium text-gray-800">{user?.nama}</p>
              <p className="text-xs text-gray-500">{user?.lokasi}</p>
            </div>
            <ChevronDown size={16} className="text-gray-400 hidden md:block" />
          </button>

          {showProfile && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 z-50">
              <div className="p-4 border-b border-gray-100">
                <p className="font-semibold text-gray-800">{user?.nama}</p>
                <p className="text-xs text-gray-500">{roleLabel[user?.role]}</p>
              </div>
              <button
                onClick={logout}
                className="w-full flex items-center gap-2 px-4 py-3 text-red-600 hover:bg-red-50 transition"
              >
                <LogOut size={16} />
                <span className="text-sm font-medium">Keluar</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
