import React, { useState, useEffect } from "react";
import { useAuth } from "../App";
import axios from "axios";
import {
  Search,
  Package,
  MapPin,
  Edit2,
  Settings,
  AlertTriangle,
  CheckCircle,
  X,
  Plus,
} from "lucide-react";

export default function StockManagement() {
  const { user } = useAuth();

  // State kosong - data diambil dari database
  const [stocks, setStocks] = useState([]);
  const [search, setSearch] = useState("");
  const [filterKategori, setFilterKategori] = useState("Semua");
  const [editModal, setEditModal] = useState(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  // State baru untuk Input Stok Awal (Depok sebagai pemasok)
  const [showInputModal, setShowInputModal] = useState(false);
  const [inputStock, setInputStock] = useState({
    stockId: "",
    jumlah: "",
    keterangan: "Stok awal dari supplier",
  });
  const [inputLoading, setInputLoading] = useState(false);

  // REQ-S06: Filter berdasarkan kategori
  const categories = ["Semua", "Bahan Pokok", "Protein", "Bumbu", "Minuman"];

  // Fetch data stok dari database saat halaman dibuka
  useEffect(() => {
    fetchStocks();
  }, []);

  const fetchStocks = async () => {
    setLoading(true);
    try {
      const response = await axios.get("http://localhost:5000/api/stocks");
      setStocks(response.data);
    } catch (error) {
      console.error("Gagal mengambil data stok:", error);
      alert("⚠️ Gagal memuat data stok. Pastikan backend berjalan!");
    } finally {
      setLoading(false);
    }
  };

  // REQ-S02: Indikator warna berdasarkan PERSENTASE KAPASITAS
  // Hijau: >50%, Kuning: 20-50%, Merah: <20%
  const getStockLevel = (stok, kapasitas) => {
    const persentase = (stok / kapasitas) * 100;
    if (persentase > 50) {
      return {
        bg: "bg-green-500",
        label: "Aman",
        color: "text-green-700",
        bgLight: "bg-green-100",
      };
    }
    if (persentase >= 20) {
      return {
        bg: "bg-yellow-500",
        label: "Waspada",
        color: "text-yellow-700",
        bgLight: "bg-yellow-100",
      };
    }
    return {
      bg: "bg-red-500",
      label: "Kritis",
      color: "text-red-700",
      bgLight: "bg-red-100",
    };
  };

  // Filter stok
  const filtered = stocks.filter((s) => {
    const matchSearch = s.nama.toLowerCase().includes(search.toLowerCase());
    const matchKategori =
      filterKategori === "Semua" || s.kategori === filterKategori;
    return matchSearch && matchKategori;
  });

  // Simpan konfigurasi ambang ke database
  const handleSaveThreshold = async (id, minStock, reorderPoint, kapasitas) => {
    try {
      const response = await axios.put(
        `http://localhost:5000/api/stocks/${id}/threshold`,
        {
          minStock,
          reorderPoint,
          kapasitas,
        },
      );

      // Refresh data dari database
      await fetchStocks();

      setSaved(true);
      setEditModal(null);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error("Error saving threshold:", error);
      alert(
        "❌ " +
          (error.response?.data?.message || "Gagal menyimpan konfigurasi!"),
      );
    }
  };

  // Fungsi Input Stok Awal untuk Depok (sebagai pemasok)
  const handleInputStock = async (e) => {
    e.preventDefault();

    if (!inputStock.stockId || !inputStock.jumlah) {
      alert("⚠️ Pilih bahan baku dan masukkan jumlah!");
      return;
    }

    setInputLoading(true);
    try {
      await axios.post("http://localhost:5000/api/stocks/update", {
        id: parseInt(inputStock.stockId),
        lokasi: "Depok",
        jumlah: parseInt(inputStock.jumlah),
        tipe: "masuk",
        keterangan: inputStock.keterangan || "Stok awal dari supplier",
      });

      alert("✅ Stok berhasil ditambahkan ke gudang Depok!");
      setShowInputModal(false);
      setInputStock({
        stockId: "",
        jumlah: "",
        keterangan: "Stok awal dari supplier",
      });
      await fetchStocks(); // Refresh data
    } catch (error) {
      console.error("Error input stock:", error);
      alert(
        "❌ Gagal menambahkan stok: " +
          (error.response?.data?.message || "Unknown error"),
      );
    } finally {
      setInputLoading(false);
    }
  };

  const canEditThreshold = user?.role === "admin_pusat";

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-gray-600">Memuat data stok...</div>
      </div>
    );
  }

  // Main render
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Settings className="text-primary-600" size={28} />
            Konfigurasi Ambang Minimum & Reorder Point
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Kelola inventaris bahan baku Depok & Bekasi
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          {/* Tombol Input Stok Awal - Khusus Admin Depok */}
          {canEditThreshold && (
            <button
              onClick={() => setShowInputModal(true)}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl font-medium shadow-lg shadow-green-200 transition"
            >
              <Plus size={18} /> Input Stok Awal
            </button>
          )}

          {!canEditThreshold && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-2 rounded-xl text-sm flex items-center gap-2">
              <AlertTriangle size={16} />
              <span>Hanya Admin Pusat yang dapat mengubah ambang batas</span>
            </div>
          )}
        </div>
      </div>

      {/* Notifikasi sukses */}
      {saved && (
        <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl flex items-center gap-2">
          <CheckCircle size={20} />
          <span className="font-medium">Ambang batas berhasil diperbarui!</span>
        </div>
      )}

      {/* Filter & Search */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari bahan baku..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-thin">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterKategori(cat)}
                className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                  filterKategori === cat
                    ? "bg-primary-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stock Cards Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((stock) => {
          const depokLevel = getStockLevel(stock.stokDepok, stock.kapasitas);
          const bekasiLevel = getStockLevel(stock.stokBekasi, stock.kapasitas);
          const depokPct = (stock.stokDepok / stock.kapasitas) * 100;
          const bekasiPct = (stock.stokBekasi / stock.kapasitas) * 100;

          return (
            <div
              key={stock.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition overflow-hidden"
            >
              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                      <Package className="text-primary-600" size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">
                        {stock.nama}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {stock.kategori} • {stock.satuan}
                      </p>
                    </div>
                  </div>
                  {canEditThreshold && (
                    <button
                      onClick={() => setEditModal(stock)}
                      className="p-1.5 hover:bg-gray-100 rounded-lg transition"
                    >
                      <Edit2 size={14} className="text-gray-400" />
                    </button>
                  )}
                </div>

                {/* Depok */}
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <MapPin size={12} /> Depok
                    </div>
                    <span
                      className={`text-xs font-semibold ${depokLevel.color}`}
                    >
                      {depokLevel.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-lg font-bold text-gray-800">
                      {stock.stokDepok}
                    </span>
                    <span className="text-xs text-gray-500">
                      / {stock.kapasitas} {stock.satuan}
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full ${depokLevel.bg} transition-all`}
                      style={{ width: `${depokPct}%` }}
                    ></div>
                  </div>
                </div>

                {/* Bekasi */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <MapPin size={12} /> Bekasi
                    </div>
                    <span
                      className={`text-xs font-semibold ${bekasiLevel.color}`}
                    >
                      {bekasiLevel.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-lg font-bold text-gray-800">
                      {stock.stokBekasi}
                    </span>
                    <span className="text-xs text-gray-500">
                      / {stock.kapasitas} {stock.satuan}
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full ${bekasiLevel.bg} transition-all`}
                      style={{ width: `${bekasiPct}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Info Ambang */}
              <div className="px-5 py-3 bg-gray-50 border-t border-gray-100">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-gray-500">Min Stock</p>
                    <p className="font-bold text-gray-800">
                      {stock.minStock} {stock.satuan}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Reorder Point</p>
                    <p className="font-bold text-primary-600">
                      {stock.reorderPoint} {stock.satuan}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100">
          <Package className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-500">Tidak ada bahan baku ditemukan</p>
        </div>
      )}

      {/* Modal Edit Konfigurasi Ambang */}
      {editModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-800">
                Konfigurasi Ambang - {editModal.nama}
              </h3>
              <button
                onClick={() => setEditModal(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stok Minimum (Min Stock)
                </label>
                <input
                  type="number"
                  defaultValue={editModal.minStock}
                  id="minStock"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Indikator MERAH jika stok di bawah nilai ini
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reorder Point
                </label>
                <input
                  type="number"
                  defaultValue={editModal.reorderPoint}
                  id="reorderPoint"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Sistem otomatis request restock saat stok menyentuh nilai ini
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kapasitas Maksimal
                </label>
                <input
                  type="number"
                  defaultValue={editModal.kapasitas}
                  id="kapasitas"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setEditModal(null)}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  const minStock = parseInt(
                    document.getElementById("minStock").value,
                  );
                  const reorderPoint = parseInt(
                    document.getElementById("reorderPoint").value,
                  );
                  const kapasitas = parseInt(
                    document.getElementById("kapasitas").value,
                  );
                  handleSaveThreshold(
                    editModal.id,
                    minStock,
                    reorderPoint,
                    kapasitas,
                  );
                }}
                className="flex-1 px-4 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition font-semibold"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Input Stok Awal untuk Depok (Pemasok) */}
      {showInputModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <Package className="text-green-600" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    Input Stok Awal Depok
                  </h3>
                  <p className="text-xs text-gray-500">
                    Depok sebagai gudang pusat/pemasok
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowInputModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleInputStock} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pilih Bahan Baku
                </label>
                <select
                  value={inputStock.stockId}
                  onChange={(e) =>
                    setInputStock({ ...inputStock, stockId: e.target.value })
                  }
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  required
                >
                  <option value="">-- Pilih Bahan Baku --</option>
                  {stocks.map((stock) => (
                    <option key={stock.id} value={stock.id}>
                      {stock.nama} (Stok Depok saat ini: {stock.stokDepok}{" "}
                      {stock.satuan})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Jumlah Stok
                </label>
                <input
                  type="number"
                  min="1"
                  value={inputStock.jumlah}
                  onChange={(e) =>
                    setInputStock({ ...inputStock, jumlah: e.target.value })
                  }
                  placeholder="Masukkan jumlah stok"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Keterangan (Opsional)
                </label>
                <textarea
                  value={inputStock.keterangan}
                  onChange={(e) =>
                    setInputStock({
                      ...inputStock,
                      keterangan: e.target.value,
                    })
                  }
                  rows="2"
                  placeholder="Contoh: Pembelian dari supplier utama, hibah, dll"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 outline-none resize-none"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start gap-2">
                <AlertTriangle
                  className="text-blue-600 flex-shrink-0 mt-0.5"
                  size={16}
                />
                <p className="text-xs text-blue-700">
                  Stok yang diinput akan ditambahkan ke gudang{" "}
                  <strong>Depok</strong> sebagai pemasok untuk cabang Bekasi.
                  Data akan tersimpan permanen di database PostgreSQL.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInputModal(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition font-medium"
                  disabled={inputLoading}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={inputLoading}
                  className="flex-1 px-4 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {inputLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={18} />
                      Simpan Stok
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
