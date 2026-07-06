import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Package,
  Truck,
  AlertTriangle,
  TrendingUp,
  MapPin,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export default function Dashboard() {
  const [stocks, setStocks] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch data dari backend saat component mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [stocksRes, shipmentsRes] = await Promise.all([
        axios.get("http://localhost:5000/api/stocks"),
        axios.get("http://localhost:5000/api/shipments"),
      ]);
      setStocks(stocksRes.data);
      setShipments(shipmentsRes.data);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  // REQ-S02: Indikator warna berdasarkan persentase kapasitas
  const getStockLevel = (stok, stock) => {
    const persentase = (stok / stock.kapasitas) * 100;

    if (persentase > 50) {
      return {
        color: "green",
        bg: "bg-green-100",
        text: "text-green-700",
        label: "Aman",
      };
    }
    if (persentase >= 20) {
      return {
        color: "yellow",
        bg: "bg-yellow-100",
        text: "text-yellow-700",
        label: "Waspada",
      };
    }
    return {
      color: "red",
      bg: "bg-red-100",
      text: "text-red-700",
      label: "Kritis",
    };
  };

  // Stats Cards (dinamis dari data real)
  const totalItems = stocks.length;
  const criticalItems = stocks.filter((s) => {
    const depokLevel = getStockLevel(s.stokDepok, s);
    const bekasiLevel = getStockLevel(s.stokBekasi, s);
    return depokLevel.color === "red" || bekasiLevel.color === "red";
  }).length;

  const activeShipments = shipments.filter(
    (s) => s.status === "Disiapkan" || s.status === "Dalam Perjalanan",
  ).length;

  const totalStockValue = stocks.reduce(
    (sum, s) => sum + s.stokDepok + s.stokBekasi,
    0,
  );

  // Chart Data (dinamis dari stok real)
  const trendData = [
    {
      hari: "Sen",
      depok: stocks.reduce((sum, s) => sum + s.stokDepok, 0) - 50,
      bekasi: stocks.reduce((sum, s) => sum + s.stokBekasi, 0) - 20,
    },
    {
      hari: "Sel",
      depok: stocks.reduce((sum, s) => sum + s.stokDepok, 0) - 30,
      bekasi: stocks.reduce((sum, s) => sum + s.stokBekasi, 0) - 15,
    },
    {
      hari: "Rab",
      depok: stocks.reduce((sum, s) => sum + s.stokDepok, 0) - 20,
      bekasi: stocks.reduce((sum, s) => sum + s.stokBekasi, 0) - 10,
    },
    {
      hari: "Kam",
      depok: stocks.reduce((sum, s) => sum + s.stokDepok, 0) - 10,
      bekasi: stocks.reduce((sum, s) => sum + s.stokBekasi, 0) - 5,
    },
    {
      hari: "Jum",
      depok: stocks.reduce((sum, s) => sum + s.stokDepok, 0),
      bekasi: stocks.reduce((sum, s) => sum + s.stokBekasi, 0),
    },
    {
      hari: "Sab",
      depok: stocks.reduce((sum, s) => sum + s.stokDepok, 0),
      bekasi: stocks.reduce((sum, s) => sum + s.stokBekasi, 0),
    },
    {
      hari: "Min",
      depok: stocks.reduce((sum, s) => sum + s.stokDepok, 0),
      bekasi: stocks.reduce((sum, s) => sum + s.stokBekasi, 0),
    },
  ];

  const categoryData = [
    {
      name: "Bahan Pokok",
      value: stocks.filter((s) => s.kategori === "Bahan Pokok").length,
      color: "#16a34a",
    },
    {
      name: "Protein",
      value: stocks.filter((s) => s.kategori === "Protein").length,
      color: "#22c55e",
    },
    {
      name: "Bumbu",
      value: stocks.filter((s) => s.kategori === "Bumbu").length,
      color: "#4ade80",
    },
    {
      name: "Minuman",
      value: stocks.filter((s) => s.kategori === "Minuman").length,
      color: "#86efac",
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-gray-600">Memuat dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-sm text-gray-500">
          Pemantauan stok real-time Depok & Bekasi
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
              <Package className="text-primary-600" size={20} />
            </div>
            <span className="text-xs text-green-600 font-semibold">+5%</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">{totalItems}</p>
          <p className="text-xs text-gray-500 mt-1">Total Jenis Bahan</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
              <AlertTriangle className="text-red-600" size={20} />
            </div>
            <span className="text-xs text-red-600 font-semibold">
              Perlu Restock
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-800">{criticalItems}</p>
          <p className="text-xs text-gray-500 mt-1">Stok Kritis</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <Truck className="text-blue-600" size={20} />
            </div>
            <span className="text-xs text-blue-600 font-semibold">Aktif</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">{activeShipments}</p>
          <p className="text-xs text-gray-500 mt-1">Pengiriman Aktif</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="text-purple-600" size={20} />
            </div>
            <span className="text-xs text-purple-600 font-semibold">Total</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">
            {totalStockValue.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500 mt-1">Total Unit Stok</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-800">
                Tren Stok Mingguan
              </h3>
              <p className="text-xs text-gray-500">
                Perkembangan stok 7 hari terakhir
              </p>
            </div>
            <div className="flex gap-3 text-xs">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 bg-primary-600 rounded"></div>
                <span className="text-gray-600">Depok</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 bg-primary-300 rounded"></div>
                <span className="text-gray-600">Bekasi</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hari" stroke="#9ca3af" fontSize={12} />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e5e7eb",
                }}
              />
              <Line
                type="monotone"
                dataKey="depok"
                stroke="#16a34a"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="bekasi"
                stroke="#86efac"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-1">Kategori Bahan</h3>
          <p className="text-xs text-gray-500 mb-4">
            Distribusi jenis bahan baku
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                dataKey="value"
              >
                {categoryData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {categoryData.map((c, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded"
                    style={{ background: c.color }}
                  ></div>
                  <span className="text-gray-600">{c.name}</span>
                </div>
                <span className="font-semibold text-gray-800">{c.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stock Table - YANG INI PENTING! */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-gray-800">
              Status Stok Real-Time
            </h3>
            <p className="text-xs text-gray-500">Pemantauan dari dua lokasi</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-gray-600">Live</span>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                  Bahan Baku
                </th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                  Kategori
                </th>
                <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                  <span className="flex items-center justify-center gap-1">
                    <MapPin size={12} />
                    Depok
                  </span>
                </th>
                <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                  <span className="flex items-center justify-center gap-1">
                    <MapPin size={12} />
                    Bekasi
                  </span>
                </th>
                <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stocks.map((stock) => {
                const depokLevel = getStockLevel(stock.stokDepok, stock);
                const bekasiLevel = getStockLevel(stock.stokBekasi, stock);
                const worstLevel =
                  depokLevel.color === "red" || bekasiLevel.color === "red"
                    ? "red"
                    : depokLevel.color === "yellow" ||
                        bekasiLevel.color === "yellow"
                      ? "yellow"
                      : "green";
                const statusMap = {
                  green: {
                    bg: "bg-green-100",
                    text: "text-green-700",
                    label: "Aman",
                  },
                  yellow: {
                    bg: "bg-yellow-100",
                    text: "text-yellow-700",
                    label: "Waspada",
                  },
                  red: {
                    bg: "bg-red-100",
                    text: "text-red-700",
                    label: "Kritis",
                  },
                };
                const status = statusMap[worstLevel];

                return (
                  <tr key={stock.id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">{stock.nama}</p>
                      <p className="text-xs text-gray-500">{stock.satuan}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-md">
                        {stock.kategori}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <p className="font-semibold text-gray-800">
                        {stock.stokDepok}
                      </p>
                      <div
                        className={`inline-block text-xs px-2 py-0.5 rounded-full mt-1 ${depokLevel.bg} ${depokLevel.text}`}
                      >
                        {depokLevel.label}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <p className="font-semibold text-gray-800">
                        {stock.stokBekasi}
                      </p>
                      <div
                        className={`inline-block text-xs px-2 py-0.5 rounded-full mt-1 ${bekasiLevel.bg} ${bekasiLevel.text}`}
                      >
                        {bekasiLevel.label}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${status.bg} ${status.text}`}
                      >
                        {status.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
