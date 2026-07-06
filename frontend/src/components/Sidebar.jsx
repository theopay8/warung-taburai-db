import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../App";
import {
  LayoutDashboard,
  Package,
  Truck,
  FileText,
  Menu,
  X,
  Store,
  ClipboardList,
  AlertTriangle,
  Settings,
} from "lucide-react";

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  // Menu berdasarkan Use Case Diagram
  const getMenus = () => {
    const menus = [
      {
        path: "/",
        label: "Dashboard Stok Terpadu",
        icon: LayoutDashboard,
        module: "Stok Real Time",
      },
      {
        path: "/stok",
        label: "Konfigurasi Ambang & Stok",
        icon: Settings,
        module: "Stok Real Time",
      },
      {
        path: "/logistik",
        label: "Logistik & Distribusi",
        icon: Truck,
        module: "Logistik",
      },
      {
        path: "/laporan",
        label: "Laporan Terpadu",
        icon: FileText,
        module: "Pelaporan",
      },
    ];

    // Staff Inventaris & Manajer: tambah menu Input Harian
    if (user?.role === "staf_inventaris" || user?.role === "manajer_cabang") {
      menus.splice(3, 0, {
        path: "/input-harian",
        label: "Input Pemakaian Harian",
        icon: ClipboardList,
        module: "Pelaporan",
      });
    }

    return menus;
  };

  const menus = getMenus();

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="md:hidden fixed top-4 left-4 z-50 bg-primary-600 text-white p-2 rounded-lg shadow-lg"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`
        fixed md:static z-40 h-full w-72 bg-white border-r border-gray-200
        transform transition-transform duration-300 ease-in-out
        ${open ? "translate-x-0" : "-translate-x-full"} md:translate-x-0
        flex flex-col
      `}
      >
        {/* Header */}
        <div className="p-5 border-b border-gray-200 bg-gradient-to-r from-primary-600 to-primary-700">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
              <Store className="text-white" size={24} />
            </div>
            <div>
              <h1 className="font-bold text-white text-lg">Warung Taburai</h1>
              <p className="text-xs text-primary-100">Sistem Manajemen v2.0</p>
            </div>
          </div>
        </div>

        {/* User Info */}
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold">
              {user?.nama?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 truncate">
                {user?.nama}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user?.role === "admin_pusat" && "Admin Pusat • Depok"}
                {user?.role === "manajer_cabang" && "Manajer Cabang • Bekasi"}
                {user?.role === "staf_inventaris" &&
                  "Staff Inventaris • Gudang"}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation - Grouped by Module */}
        <nav className="flex-1 p-4 space-y-4 overflow-y-auto scrollbar-thin">
          {["Stok Real Time", "Logistik", "Pelaporan"].map((moduleName) => {
            const moduleMenus = menus.filter((m) => m.module === moduleName);
            if (moduleMenus.length === 0) return null;

            const moduleColors = {
              "Stok Real Time": "bg-red-100 text-red-700",
              Logistik: "bg-yellow-100 text-yellow-700",
              Pelaporan: "bg-blue-100 text-blue-700",
            };

            return (
              <div key={moduleName}>
                <div
                  className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold mb-2 ${moduleColors[moduleName]}`}
                >
                  {moduleName}
                </div>
                <div className="space-y-1">
                  {moduleMenus.map((menu) => {
                    const Icon = menu.icon;
                    const active = location.pathname === menu.path;
                    return (
                      <Link
                        key={menu.path}
                        to={menu.path}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                          active
                            ? "bg-primary-600 text-white shadow-md shadow-primary-200"
                            : "text-gray-600 hover:bg-primary-50 hover:text-primary-700"
                        }`}
                      >
                        <Icon size={18} />
                        <span className="text-sm font-medium">
                          {menu.label}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Status Koneksi */}
        <div className="p-4 border-t border-gray-200">
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <p className="text-xs text-green-800 font-semibold">
                Depok ↔ Bekasi Terhubung
              </p>
            </div>
            <p className="text-xs text-green-600 mt-1">Latensi: &lt; 5 detik</p>
          </div>
        </div>
      </aside>
    </>
  );
}
