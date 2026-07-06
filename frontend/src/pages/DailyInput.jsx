import React, { useState } from "react";
import { useAuth } from "../App";
import {
  ClipboardList,
  Plus,
  Minus,
  Save,
  CheckCircle,
  AlertTriangle,
  Package,
} from "lucide-react";

export default function DailyInput() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("penerimaan");
  const [saved, setSaved] = useState(false);

  const [stocks] = useState([
    {
      id: 1,
      nama: "Beras Premium",
      kategori: "Bahan Pokok",
      stokDepok: 450,
      stokBekasi: 120,
      satuan: "kg",
    },
    {
      id: 2,
      nama: "Minyak Goreng",
      kategori: "Bahan Pokok",
      stokDepok: 200,
      stokBekasi: 45,
      satuan: "liter",
    },
    {
      id: 3,
      nama: "Gula Pasir",
      kategori: "Bahan Pokok",
      stokDepok: 180,
      stokBekasi: 90,
      satuan: "kg",
    },
    {
      id: 4,
      nama: "Telur Ayam",
      kategori: "Protein",
      stokDepok: 600,
      stokBekasi: 180,
      satuan: "butir",
    },
    {
      id: 5,
      nama: "Kecap Manis",
      kategori: "Bumbu",
      stokDepok: 85,
      stokBekasi: 25,
      satuan: "botol",
    },
    {
      id: 6,
      nama: "Cabai Merah",
      kategori: "Bumbu",
      stokDepok: 30,
      stokBekasi: 8,
      satuan: "kg",
    },
    {
      id: 7,
      nama: "Tepung Terigu",
      kategori: "Bahan Pokok",
      stokDepok: 320,
      stokBekasi: 150,
      satuan: "kg",
    },
    {
      id: 8,
      nama: "Susu UHT",
      kategori: "Minuman",
      stokDepok: 150,
      stokBekasi: 60,
      satuan: "liter",
    },
  ]);

  const [inputs, setInputs] = useState({});

  const handleInput = (id, type, value) => {
    setInputs((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [type]: parseInt(value) || 0,
      },
    }));
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const today = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <ClipboardList className="text-primary-600" size={28} />
            Input Pemakaian Bahan Baku Harian
          </h1>
          <p className="text-sm text-gray-500 mt-1">{today}</p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-700 px-4 py-2 rounded-xl text-sm">
          <Package size={16} />
          <span>
            Lokasi: <strong>{user?.lokasi}</strong>
          </span>
        </div>
      </div>

      {saved && (
        <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl flex items-center gap-2">
          <CheckCircle size={20} />
          <span className="font-medium">
            Data berhasil disimpan! Stok telah diperbarui.
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 flex">
          {[
            {
              id: "penerimaan",
              label: "Penerimaan Bahan Baku",
              icon: Plus,
              color: "green",
            },
            {
              id: "penggunaan",
              label: "Penggunaan/Pemakaian",
              icon: Minus,
              color: "red",
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-4 text-sm font-semibold transition ${
                  active
                    ? `bg-${tab.color}-50 text-${tab.color}-700 border-b-2 border-${tab.color}-500`
                    : "text-gray-500 hover:bg-gray-50"
                }`}
              >
                <Icon size={18} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-5">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Bahan Baku
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Kategori
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Stok Saat Ini
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase">
                    {activeTab === "penerimaan"
                      ? "Jumlah Diterima"
                      : "Jumlah Dipakai"}
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase">
                    Keterangan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stocks.map((stock) => {
                  const currentStock =
                    user?.lokasi?.includes("Bekasi") ||
                    user?.lokasi === "Gudang Bekasi"
                      ? stock.stokBekasi
                      : stock.stokDepok;
                  const input = inputs[stock.id]?.[activeTab] || 0;

                  return (
                    <tr key={stock.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">
                          {stock.nama}
                        </p>
                        <p className="text-xs text-gray-500">{stock.satuan}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-md">
                          {stock.kategori}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-bold text-gray-800">
                          {currentStock}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          value={input || ""}
                          onChange={(e) =>
                            handleInput(stock.id, activeTab, e.target.value)
                          }
                          placeholder="0"
                          className="w-24 mx-auto block text-center py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="Keterangan..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-sm"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-primary-200 transition"
            >
              <Save size={18} />
              Simpan Input Harian
            </button>
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 flex items-start gap-3">
        <AlertTriangle
          className="text-yellow-600 flex-shrink-0 mt-0.5"
          size={20}
        />
        <div>
          <p className="font-semibold text-yellow-800 text-sm">Perhatian</p>
          <p className="text-xs text-yellow-700 mt-1">
            Input pemakaian harian akan otomatis memperbarui saldo stok di
            dashboard. Pastikan data yang dimasukkan sesuai dengan kondisi fisik
            di gudang.
          </p>
        </div>
      </div>
    </div>
  );
}
