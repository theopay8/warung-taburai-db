import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../App";
import {
  Store,
  Lock,
  User as UserIcon,
  Shield,
  Briefcase,
  ClipboardList,
} from "lucide-react";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  // 4 Role sesuai Use Case Diagram
  const mockUsers = [
    {
      username: "admin",
      password: "admin123",
      role: "admin_pusat",
      nama: "Budi Santoso",
      lokasi: "Depok",
    },
    {
      username: "manajer",
      password: "manajer123",
      role: "manajer_cabang",
      nama: "Siti Rahayu",
      lokasi: "Bekasi",
    },
    {
      username: "staf",
      password: "staf123",
      role: "staf_inventaris",
      nama: "Ahmad Wijaya",
      lokasi: "Gudang Bekasi",
    },
  ];

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    setTimeout(() => {
      const user = mockUsers.find(
        (u) => u.username === username && u.password === password,
      );
      if (user) {
        login(user);
        navigate("/");
      } else {
        setError("Username atau password salah");
      }
      setLoading(false);
    }, 500);
  };

  const quickLogin = (role) => {
    const user = mockUsers.find((u) => u.role === role);
    setUsername(user.username);
    setPassword(user.password);
  };

  const roleInfo = [
    {
      role: "admin_pusat",
      label: "Admin Pusat",
      desc: "Depok",
      icon: Shield,
      color: "bg-red-500",
    },
    {
      role: "manajer_cabang",
      label: "Manajer Cabang",
      desc: "Bekasi",
      icon: Briefcase,
      color: "bg-yellow-500",
    },
    {
      role: "staf_inventaris",
      label: "Staff Inventaris",
      desc: "Gudang/Dapur",
      icon: ClipboardList,
      color: "bg-blue-500",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 via-primary-500 to-primary-700 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid md:grid-cols-2 bg-white rounded-3xl shadow-2xl overflow-hidden">
        {/* Left Panel */}
        <div className="hidden md:flex flex-col justify-between p-12 bg-gradient-to-br from-primary-700 to-primary-900 text-white">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-14 h-14 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                <Store size={28} />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Warung Taburai</h1>
                <p className="text-primary-200 text-sm">
                  Sistem Manajemen v2.0
                </p>
              </div>
            </div>
            <h2 className="text-3xl font-bold leading-tight mb-4">
              Kelola Rantai Pasok
              <br />
              Antar Cabang dengan Mudah
            </h2>
            <p className="text-primary-100 leading-relaxed">
              Sistem terintegrasi untuk pemantauan stok real-time, manajemen
              logistik distribusi, dan pelaporan rantai pasok antara Depok dan
              Bekasi.
            </p>
          </div>

          {/* 3 Modul Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 bg-red-500/20 backdrop-blur rounded-xl p-3 border border-red-400/30">
              <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center font-bold">
                1
              </div>
              <div>
                <p className="font-semibold">Modul Stok Real Time</p>
                <p className="text-xs text-primary-200">
                  Dashboard terpadu Depok & Bekasi
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-yellow-500/20 backdrop-blur rounded-xl p-3 border border-yellow-400/30">
              <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center font-bold">
                2
              </div>
              <div>
                <p className="font-semibold">Modul Logistik & Distribusi</p>
                <p className="text-xs text-primary-200">
                  Scan barcode, surat jalan, discrepancy
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-blue-500/20 backdrop-blur rounded-xl p-3 border border-blue-400/30">
              <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center font-bold">
                3
              </div>
              <div>
                <p className="font-semibold">Modul Pelaporan Terpadu</p>
                <p className="text-xs text-primary-200">
                  Input harian, kadaluwarsa, ekspor
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel */}
        <div className="p-8 md:p-12 flex flex-col justify-center">
          <div className="md:hidden flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center">
              <Store className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">
                Warung Taburai
              </h1>
              <p className="text-xs text-gray-500">Sistem Manajemen v2.0</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Masuk ke Sistem
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            Pilih role atau login manual
          </p>

          {/* Quick Login Cards */}
          <div className="grid grid-cols-3 gap-2 mb-6">
            {roleInfo.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.role}
                  onClick={() => quickLogin(r.role)}
                  className="flex flex-col items-center gap-1.5 p-3 bg-gray-50 hover:bg-primary-50 border-2 border-transparent hover:border-primary-300 rounded-xl transition"
                >
                  <div
                    className={`w-10 h-10 ${r.color} rounded-lg flex items-center justify-center`}
                  >
                    <Icon className="text-white" size={18} />
                  </div>
                  <p className="text-xs font-semibold text-gray-700 text-center leading-tight">
                    {r.label}
                  </p>
                  <p className="text-xs text-gray-500">{r.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-xs text-gray-500">
                ATAU LOGIN MANUAL
              </span>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Username
              </label>
              <div className="relative">
                <UserIcon
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition"
                  placeholder="Masukkan username"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition"
                  placeholder="Masukkan password"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl transition shadow-lg shadow-primary-200 disabled:opacity-50"
            >
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
