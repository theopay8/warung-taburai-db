import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../App";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  FileText,
  Calendar,
  TrendingUp,
  Truck,
  Package,
  FileSpreadsheet,
  AlertTriangle,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

export default function Reports() {
  const { user } = useAuth();
  const [activeReport, setActiveReport] = useState("stock");
  const [periode, setPeriode] = useState("harian");
  const [loading, setLoading] = useState(true);

  // States untuk data
  const [stockReportData, setStockReportData] = useState([]);
  const [logisticsStats, setLogisticsStats] = useState({});
  const [expiredData, setExpiredData] = useState([]);
  const [trendData, setTrendData] = useState([]);

  // Fetch data dari backend
  useEffect(() => {
    fetchReportData();
  }, [periode, activeReport]);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      if (activeReport === "stock") {
        const response = await axios.get(
          `http://localhost:5000/api/reports/stock-dynamic?periode=${periode}`,
        );
        setStockReportData(response.data.data || []);
      } else if (activeReport === "logistics") {
        const response = await axios.get(
          "http://localhost:5000/api/reports/logistics-dynamic",
        );
        setLogisticsStats(response.data.stats || {});
      } else if (activeReport === "expired") {
        const response = await axios.get(
          "http://localhost:5000/api/reports/expired",
        );
        setExpiredData(response.data || []);
      } else if (activeReport === "trend") {
        const response = await axios.get(
          "http://localhost:5000/api/reports/stock-trend",
        );
        setTrendData(response.data || []);
      }
    } catch (error) {
      console.error("Error fetching report data:", error);
      alert("⚠️ Gagal memuat laporan. Pastikan backend berjalan!");
    } finally {
      setLoading(false);
    }
  };

  // Export ke Excel (CSV)
  const exportToExcel = () => {
    let csvContent = "data:text/csv;charset=utf-8,";

    if (activeReport === "stock") {
      csvContent += "Bahan Baku,Kategori,Satuan,Depok,Bekasi,Total,Status\n";
      stockReportData.forEach((row) => {
        csvContent += `${row.nama},${row.kategori},${row.satuan},${row.stok_depok},${row.stok_bekasi},${row.saldo_akhir},${row.status}\n`;
      });
    } else if (activeReport === "expired") {
      csvContent += "Bahan Baku,Kategori,Satuan,Tgl Kedaluwarsa,Sisa Hari\n";
      expiredData.forEach((row) => {
        csvContent += `${row.nama},${row.kategori},${row.satuan},${row.tanggal_kedaluwarsa},${row.sisa_hari}\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `laporan_${activeReport}_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export ke PDF
  const exportToPDF = async () => {
    try {
      alert("📄 Sedang mengambil data dari database...");

      let dataToExport = [];
      let reportTitle = "";

      if (activeReport === "stock") {
        reportTitle = "Laporan Stok Bahan Baku";
        const response = await axios.get(
          `http://localhost:5000/api/reports/stock-dynamic?periode=${periode}`,
        );
        dataToExport = response.data.data || [];

        if (dataToExport.length === 0) {
          alert("⚠️ Tidak ada data stok untuk diexport");
          return;
        }
      } else if (activeReport === "expired") {
        reportTitle = "Laporan Bahan Baku Mendekati Kedaluwarsa";
        const response = await axios.get(
          "http://localhost:5000/api/reports/expired",
        );
        dataToExport = response.data || [];

        if (dataToExport.length === 0) {
          alert("⚠️ Tidak ada bahan baku yang mendekati kedaluwarsa");
          return;
        }
      } else if (activeReport === "logistics") {
        reportTitle = "Laporan Kinerja Logistik";
        const response = await axios.get(
          "http://localhost:5000/api/reports/logistics-dynamic",
        );
        dataToExport = response.data.stats || {};
      }

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      doc.setFontSize(18);
      doc.setTextColor(22, 160, 133);
      doc.text("Laporan Warung Taburai", 14, 20);

      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`Tanggal: ${new Date().toLocaleDateString("id-ID")}`, 14, 28);

      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text(reportTitle, 14, 44);

      if (activeReport === "stock") {
        const tableColumn = [
          "Bahan Baku",
          "Kategori",
          "Depok",
          "Bekasi",
          "Total",
          "Status",
        ];
        const tableRows = dataToExport.map((row) => [
          row.nama,
          row.kategori,
          row.stok_depok,
          row.stok_bekasi,
          row.saldo_akhir,
          row.status,
        ]);

        autoTable(doc, {
          head: [tableColumn],
          body: tableRows,
          startY: 50,
          theme: "striped",
          headStyles: {
            fillColor: [22, 160, 133],
            textColor: 255,
            fontStyle: "bold",
          },
          styles: { fontSize: 9, cellPadding: 3 },
        });
      } else if (activeReport === "expired") {
        const tableColumn = [
          "Bahan Baku",
          "Kategori",
          "Tanggal Kedaluwarsa",
          "Sisa Hari",
          "Status",
        ];
        const tableRows = dataToExport.map((row) => {
          const status =
            row.sisa_hari <= 3
              ? "Kritis"
              : row.sisa_hari <= 7
                ? "Segera"
                : "Perhatian";
          return [
            row.nama,
            row.kategori,
            row.tanggal_kedaluwarsa,
            `${row.sisa_hari} hari`,
            status,
          ];
        });

        autoTable(doc, {
          head: [tableColumn],
          body: tableRows,
          startY: 50,
          theme: "striped",
          headStyles: {
            fillColor: [231, 76, 60],
            textColor: 255,
            fontStyle: "bold",
          },
          styles: { fontSize: 9, cellPadding: 3 },
        });
      } else if (activeReport === "logistics") {
        const stats = [
          ["Total Pengiriman", dataToExport.total_pengiriman || 0],
          ["Diterima", dataToExport.diterima || 0],
          ["Dalam Perjalanan", dataToExport.dalam_perjalanan || 0],
          ["Disiapkan", dataToExport.disiapkan || 0],
          [
            "Persentase Tepat Waktu",
            `${dataToExport.persentase_tepat_waktu || 0}%`,
          ],
          [
            "Rata-rata Waktu Siklus",
            `${dataToExport.rata_rata_jam_siklus || 0} jam`,
          ],
        ];

        autoTable(doc, {
          body: stats,
          startY: 50,
          theme: "striped",
          styles: { fontSize: 10, cellPadding: 4 },
        });
      }

      const fileName = `Laporan_${activeReport}_${new Date().toISOString().slice(0, 10)}.pdf`;
      doc.save(fileName);
      alert("✅ PDF berhasil diexport!");
    } catch (error) {
      console.error("❌ Error export PDF:", error);
      alert("❌ Gagal export PDF: " + (error.message || "Unknown error"));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-gray-600">Memuat laporan...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FileText className="text-primary-600" size={28} />
            Modul Pelaporan Terpadu
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Laporan Konsolidasi Rantai Pasok (Depok & Bekasi)
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportToPDF}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl font-medium transition"
          >
            <FileText size={18} /> Export PDF
          </button>
          <button
            onClick={exportToExcel}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl font-medium transition"
          >
            <FileSpreadsheet size={18} /> Export Excel
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <button
          onClick={() => setActiveReport("stock")}
          className={`p-4 rounded-2xl border transition ${
            activeReport === "stock"
              ? "bg-green-600 border-green-600 text-white shadow-lg"
              : "bg-white border-gray-200 text-gray-700 hover:border-primary-300"
          }`}
        >
          <Package size={24} className="mx-auto mb-2" />
          <p className="text-sm font-semibold">Stok Harian</p>
        </button>

        <button
          onClick={() => setActiveReport("logistics")}
          className={`p-4 rounded-2xl border transition ${
            activeReport === "logistics"
              ? "bg-blue-600 border-blue-600 text-white shadow-lg"
              : "bg-white border-gray-200 text-gray-700 hover:border-primary-300"
          }`}
        >
          <Truck size={24} className="mx-auto mb-2" />
          <p className="text-sm font-semibold">Kinerja Logistik</p>
        </button>

        <button
          onClick={() => setActiveReport("trend")}
          className={`p-4 rounded-2xl border transition ${
            activeReport === "trend"
              ? "bg-gradient-to-r from-purple-600 to-indigo-600 border-purple-600 text-white shadow-lg"
              : "bg-white border-gray-200 text-gray-700 hover:border-primary-300"
          }`}
        >
          <TrendingUp size={24} className="mx-auto mb-2" />
          <p className="text-sm font-semibold">Tren Stok</p>
        </button>

        <button
          onClick={() => setActiveReport("expired")}
          className={`p-4 rounded-2xl border transition ${
            activeReport === "expired"
              ? "bg-red-600 border-red-600 text-white shadow-lg"
              : "bg-white border-gray-200 text-gray-700 hover:border-primary-300"
          }`}
        >
          <AlertTriangle size={24} className="mx-auto mb-2" />
          <p className="text-sm font-semibold">Bahan Kadaluwarsa</p>
        </button>
      </div>

      {/* Period Selector */}
      {activeReport === "stock" && (
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap items-center gap-3">
          <Calendar size={18} className="text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Periode:</span>
          {["harian", "mingguan", "bulanan"].map((p) => (
            <button
              key={p}
              onClick={() => setPeriode(p)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                periode === p
                  ? "bg-primary-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      )}

      {/* LAPORAN STOK */}
      {activeReport === "stock" && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">
              Laporan Stok {periode.charAt(0).toUpperCase() + periode.slice(1)}
            </h3>
            <p className="text-xs text-gray-500">
              Data real-time dari konfigurasi ambang & stok
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Bahan Baku
                  </th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Kategori
                  </th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Depok
                  </th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Bekasi
                  </th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Total
                  </th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stockReportData.length > 0 ? (
                  stockReportData.map((row, i) => {
                    const statusColors = {
                      Aman: "bg-green-100 text-green-700",
                      Waspada: "bg-yellow-100 text-yellow-700",
                      Kritis: "bg-red-100 text-red-700",
                    };
                    return (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-5 py-3">
                          <p className="font-medium text-gray-800">
                            {row.nama}
                          </p>
                          <p className="text-xs text-gray-500">{row.satuan}</p>
                        </td>
                        <td className="px-5 py-3 text-center">
                          <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                            {row.kategori}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-center font-semibold text-gray-800">
                          {row.stok_depok}
                        </td>
                        <td className="px-5 py-3 text-center font-semibold text-gray-800">
                          {row.stok_bekasi}
                        </td>
                        <td className="px-5 py-3 text-center font-bold text-gray-800">
                          {row.saldo_akhir}
                        </td>
                        <td className="px-5 py-3 text-center">
                          <span
                            className={`text-xs font-semibold px-3 py-1 rounded-full ${statusColors[row.status] || "bg-gray-100"}`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center py-12 text-gray-500">
                      Tidak ada data stok
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LAPORAN LOGISTIK */}
      {activeReport === "logistics" && (
        <div className="space-y-4">
          <div className="grid md:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-500 mb-1">Total Pengiriman</p>
              <p className="text-3xl font-bold text-gray-800">
                {logisticsStats.total_pengiriman || 0}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-500 mb-1">Diterima</p>
              <p className="text-3xl font-bold text-green-600">
                {logisticsStats.diterima || 0}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-500 mb-1">Dalam Perjalanan</p>
              <p className="text-3xl font-bold text-blue-600">
                {logisticsStats.dalam_perjalanan || 0}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-500 mb-1">Tepat Waktu</p>
              <p className="text-3xl font-bold text-purple-600">
                {logisticsStats.persentase_tepat_waktu || 0}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* LAPORAN KADALUWARSA */}
      {activeReport === "expired" && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-red-50">
            <div className="flex items-center gap-2">
              <AlertTriangle className="text-red-600" size={20} />
              <h3 className="font-semibold text-red-800">
                Laporan Bahan Baku Mendekati Kedaluwarsa
              </h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Bahan Baku
                  </th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Kategori
                  </th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Tanggal Kedaluwarsa
                  </th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Sisa Hari
                  </th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {expiredData.length > 0 ? (
                  expiredData.map((row, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-5 py-3">
                        <p className="font-medium text-gray-800">{row.nama}</p>
                        <p className="text-xs text-gray-500">{row.satuan}</p>
                      </td>
                      <td className="px-5 py-3 text-center">
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                          {row.kategori}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-center text-gray-700">
                        {row.tanggal_kedaluwarsa}
                      </td>
                      <td className="px-5 py-3 text-center font-bold text-gray-800">
                        {row.sisa_hari} hari
                      </td>
                      <td className="px-5 py-3 text-center">
                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-full ${
                            row.sisa_hari <= 3
                              ? "bg-red-100 text-red-700"
                              : row.sisa_hari <= 7
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-orange-100 text-orange-700"
                          }`}
                        >
                          {row.sisa_hari <= 3
                            ? "Kritis"
                            : row.sisa_hari <= 7
                              ? "Segera"
                              : "Perhatian"}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center py-12 text-gray-500">
                      Tidak ada bahan baku yang mendekati kedaluwarsa
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LAPORAN TREN STOK - DENGAN GRAFIK BERWARNA */}
      {activeReport === "trend" && (
        <div className="space-y-6">
          {/* Info Card dengan Gradient */}
          <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">
                  📈 Tren Stok 7 Hari Terakhir
                </h3>
                <p className="text-purple-100 text-sm">
                  Monitoring perubahan total stok bahan baku dari waktu ke waktu
                </p>
              </div>
              <TrendingUp size={56} className="text-purple-200 opacity-80" />
            </div>
          </div>

          {/* Grafik Line Chart */}
          {trendData.length > 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h4 className="font-semibold text-gray-800 mb-6 text-lg">
                📊 Perubahan Total Stok (Depok + Bekasi)
              </h4>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={trendData}>
                  <defs>
                    <linearGradient id="colorStok" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="tanggal"
                    stroke="#6b7280"
                    fontSize={12}
                    tickFormatter={(date) =>
                      new Date(date).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      })
                    }
                  />
                  <YAxis
                    stroke="#6b7280"
                    fontSize={12}
                    label={{
                      value: "Total Stok",
                      angle: -90,
                      position: "insideLeft",
                      fill: "#6b7280",
                    }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "12px",
                      boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                    }}
                    formatter={(value) => [`${value} unit`, "Total Stok"]}
                    labelFormatter={(label) =>
                      new Date(label).toLocaleDateString("id-ID", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                    }
                  />
                  <Legend
                    wrapperStyle={{ paddingTop: "20px" }}
                    verticalAlign="bottom"
                  />
                  <Line
                    type="monotone"
                    dataKey="total_stok"
                    stroke="#8b5cf6"
                    strokeWidth={3}
                    dot={{
                      fill: "#8b5cf6",
                      r: 6,
                      strokeWidth: 2,
                      stroke: "#fff",
                    }}
                    activeDot={{
                      r: 8,
                      fill: "#8b5cf6",
                      stroke: "#fff",
                      strokeWidth: 2,
                    }}
                    name="Total Stok"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp size={48} className="text-purple-600" />
              </div>
              <h4 className="text-lg font-semibold text-gray-700 mb-2">
                Belum Ada Data Tren
              </h4>
              <p className="text-gray-500 text-sm max-w-md mx-auto">
                Sistem membutuhkan minimal 7 hari data historis untuk
                menampilkan grafik tren. Silakan gunakan sistem secara rutin
                untuk mengumpulkan data.
              </p>
            </div>
          )}

          {/* Statistik Ringkas */}
          {trendData.length > 0 && (
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-purple-500 to-purple-700 rounded-2xl p-5 text-white shadow-lg">
                <p className="text-purple-100 text-xs mb-1">
                  Rata-rata Stok Harian
                </p>
                <p className="text-4xl font-bold">
                  {Math.round(
                    trendData.reduce((acc, curr) => acc + curr.total_stok, 0) /
                      trendData.length,
                  )}
                </p>
                <p className="text-purple-200 text-xs mt-1">unit</p>
              </div>
              <div className="bg-gradient-to-br from-green-500 to-emerald-700 rounded-2xl p-5 text-white shadow-lg">
                <p className="text-green-100 text-xs mb-1">Stok Tertinggi</p>
                <p className="text-4xl font-bold">
                  {Math.max(...trendData.map((d) => d.total_stok))}
                </p>
                <p className="text-green-200 text-xs mt-1">unit</p>
              </div>
              <div className="bg-gradient-to-br from-red-500 to-rose-700 rounded-2xl p-5 text-white shadow-lg">
                <p className="text-red-100 text-xs mb-1">Stok Terendah</p>
                <p className="text-4xl font-bold">
                  {Math.min(...trendData.map((d) => d.total_stok))}
                </p>
                <p className="text-red-200 text-xs mt-1">unit</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
