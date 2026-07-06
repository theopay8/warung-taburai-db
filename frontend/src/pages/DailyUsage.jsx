import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../App";
import {
  Package,
  Save,
  AlertCircle,
  CheckCircle,
  TrendingUp,
} from "lucide-react";

export default function DailyUsage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("usage"); // 'receipt' atau 'usage'
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    fetchStocks();
  }, []);

  const fetchStocks = async () => {
    setLoading(true);
    try {
      const response = await axios.get("http://localhost:5000/api/stocks");
      setStocks(response.data);

      // Initialize form data
      const initialData = {};
      response.data.forEach((stock) => {
        initialData[stock.id] = {
          jumlah: 0,
          keterangan: "",
        };
      });
      setFormData(initialData);
    } catch (error) {
      console.error("Error fetching stocks:", error);
      alert("⚠️ Gagal memuat data stok");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: field === "jumlah" ? parseInt(value) || 0 : value,
      },
    }));
  };

  const handleSubmit = async () => {
    // Validasi: minimal ada 1 input yang diisi
    const hasInput = Object.values(formData).some((data) => data.jumlah > 0);

    if (!hasInput) {
      alert("⚠️ Masukkan minimal 1 jumlah bahan baku!");
      return;
    }

    setSaving(true);
    try {
      const lokasi = user?.lokasi?.toLowerCase().includes("bekasi")
        ? "Bekasi"
        : "Depok";

      // Filter hanya yang ada input
      const submissions = Object.entries(formData)
        .filter(([_, data]) => data.jumlah > 0)
        .map(([id, data]) => ({
          id: parseInt(id),
          ...data,
        }));

      // Submit setiap item
      for (const item of submissions) {
        await axios.post("http://localhost:5000/api/stocks/update", {
          id: item.id,
          lokasi,
          jumlah: item.jumlah,
          tipe: activeTab === "receipt" ? "masuk" : "keluar",
          keterangan:
            item.keterangan ||
            `${activeTab === "receipt" ? "Penerimaan" : "Pemakaian"} harian`,
        });
      }

      alert(
        `✅ ${activeTab === "receipt" ? "Penerimaan" : "Pemakaian"} bahan baku berhasil dicatat!`,
      );

      // Reset form dan refresh data
      const resetData = {};
      stocks.forEach((stock) => {
        resetData[stock.id] = { jumlah: 0, keterangan: "" };
      });
      setFormData(resetData);
      await fetchStocks();
    } catch (error) {
      console.error("Error saving data:", error);
      alert(
        "❌ Gagal menyimpan data: " +
          (error.response?.data?.message || error.message),
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-gray-600">Memuat data stok...</div>
      </div>
    );
  }

  const lokasi = user?.lokasi?.toLowerCase().includes("bekasi")
    ? "Bekasi"
    : "Depok";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Package className="text-primary-600" size={28} />
            Input Pemakaian Bahan Baku Harian
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {new Date().toLocaleDateString("id-ID", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-2 rounded-xl text-sm flex items-center gap-2">
          <TrendingUp size={16} />
          <span>
            Lokasi: <strong>Gudang {lokasi}</strong>
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
        <button
          onClick={() => setActiveTab("receipt")}
          className={`flex-1 py-3 px-4 rounded-lg font-medium transition ${
            activeTab === "receipt"
              ? "bg-green-600 text-white shadow-lg"
              : "text-gray-600 hover:bg-white"
          }`}
        >
          <span className="flex items-center justify-center gap-2">
            <span className="text-xl">+</span> Penerimaan Bahan Baku
          </span>
        </button>
        <button
          onClick={() => setActiveTab("usage")}
          className={`flex-1 py-3 px-4 rounded-lg font-medium transition ${
            activeTab === "usage"
              ? "bg-red-600 text-white shadow-lg"
              : "text-gray-600 hover:bg-white"
          }`}
        >
          <span className="flex items-center justify-center gap-2">
            <span className="text-xl">−</span> Penggunaan/Pemakaian
          </span>
        </button>
      </div>

      {/* Info Card */}
      <div
        className={`rounded-2xl p-4 border ${
          activeTab === "receipt"
            ? "bg-green-50 border-green-200"
            : "bg-red-50 border-red-200"
        }`}
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            className={`flex-shrink-0 mt-0.5 ${
              activeTab === "receipt" ? "text-green-600" : "text-red-600"
            }`}
            size={20}
          />
          <div>
            <h3
              className={`font-semibold ${
                activeTab === "receipt" ? "text-green-800" : "text-red-800"
              }`}
            >
              {activeTab === "receipt"
                ? "Penerimaan Bahan Baku"
                : "Pemakaian Bahan Baku"}
            </h3>
            <p
              className={`text-sm mt-1 ${
                activeTab === "receipt" ? "text-green-700" : "text-red-700"
              }`}
            >
              {activeTab === "receipt"
                ? "Catat penerimaan bahan baku dari supplier atau transfer dari gudang lain"
                : "Catat penggunaan/pemakaian bahan baku untuk produksi hari ini"}
            </p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-600 uppercase">
                  Bahan Baku
                </th>
                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-600 uppercase">
                  Kategori
                </th>
                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-600 uppercase">
                  Stok Saat Ini
                </th>
                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-600 uppercase">
                  Jumlah {activeTab === "receipt" ? "Diterima" : "Dipakai"}
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">
                  Keterangan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stocks.map((stock) => {
                const currentStok =
                  lokasi === "Bekasi" ? stock.stokBekasi : stock.stokDepok;
                const data = formData[stock.id] || {
                  jumlah: 0,
                  keterangan: "",
                };

                return (
                  <tr key={stock.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                          <Package className="text-primary-600" size={18} />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">
                            {stock.nama}
                          </p>
                          <p className="text-xs text-gray-500">
                            {stock.satuan}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-xs bg-gray-100 px-3 py-1 rounded-full">
                        {stock.kategori}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-lg font-bold text-gray-800">
                        {currentStok}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <input
                        type="number"
                        min="0"
                        value={data.jumlah}
                        onChange={(e) =>
                          handleInputChange(stock.id, "jumlah", e.target.value)
                        }
                        className="w-32 mx-auto block px-4 py-2 border border-gray-300 rounded-lg text-center focus:ring-2 focus:ring-primary-500 outline-none"
                        placeholder="0"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <input
                        type="text"
                        value={data.keterangan}
                        onChange={(e) =>
                          handleInputChange(
                            stock.id,
                            "keterangan",
                            e.target.value,
                          )
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                        placeholder="Keterangan..."
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end gap-3">
        <button
          onClick={() => {
            const resetData = {};
            stocks.forEach((stock) => {
              resetData[stock.id] = { jumlah: 0, keterangan: "" };
            });
            setFormData(resetData);
          }}
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition font-medium"
          disabled={saving}
        >
          Reset
        </button>
        <button
          onClick={handleSubmit}
          disabled={saving}
          className={`px-6 py-3 rounded-xl text-white font-medium transition flex items-center gap-2 ${
            activeTab === "receipt"
              ? "bg-green-600 hover:bg-green-700"
              : "bg-red-600 hover:bg-red-700"
          } disabled:opacity-50`}
        >
          {saving ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              Menyimpan...
            </>
          ) : (
            <>
              <Save size={18} />
              Simpan {activeTab === "receipt" ? "Penerimaan" : "Pemakaian"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
