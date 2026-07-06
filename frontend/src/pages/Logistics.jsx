import React, { useState, useEffect } from "react";
import { useAuth } from "../App";
import axios from "axios";
import {
  Truck,
  Package,
  CheckCircle,
  Clock,
  Plus,
  MapPin,
  ScanLine,
  AlertTriangle,
  Printer,
  X,
  Minus,
  AlertCircle,
  Send,
} from "lucide-react";

export default function Logistics() {
  const { user } = useAuth();
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [showDiscrepancyModal, setShowDiscrepancyModal] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [scanResult, setScanResult] = useState(null);

  const [stockOptions, setStockOptions] = useState([]);
  const [restockItems, setRestockItems] = useState([{ nama: "", qty: 1 }]);
  const [catatan, setCatatan] = useState("");
  const [loading, setLoading] = useState(false);
  const [shipments, setShipments] = useState([]);

  useEffect(() => {
    loadStockOptions();
    loadShipments();
  }, []);

  const loadStockOptions = async () => {
    try {
      const response = await axios.get("http://localhost:5000/api/stocks");
      setStockOptions(response.data);
    } catch (error) {
      console.error("Error loading stock:", error);
    }
  };

  const loadShipments = async () => {
    try {
      const response = await axios.get("http://localhost:5000/api/shipments");
      setShipments(response.data);
    } catch (error) {
      console.error("Error loading shipments:", error);
    }
  };

  const addItem = () =>
    setRestockItems([...restockItems, { nama: "", qty: 1 }]);

  const removeItem = (index) => {
    if (restockItems.length > 1) {
      setRestockItems(restockItems.filter((_, i) => i !== index));
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...restockItems];
    newItems[index][field] = value;
    setRestockItems(newItems);
  };

  const handleSubmitRestock = async (e) => {
    e.preventDefault();
    const validItems = restockItems.filter((item) => item.nama && item.qty > 0);
    if (validItems.length === 0) {
      alert("Pilih minimal 1 bahan baku dengan jumlah yang valid!");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:5000/api/shipments/request",
        {
          items: validItems.map((item) => ({ nama: item.nama, qty: item.qty })),
          catatan: catatan,
        },
      );
      await loadShipments();
      setRestockItems([{ nama: "", qty: 1 }]);
      setCatatan("");
      setShowRequestModal(false);
      alert(
        `✅ Request restock berhasil dibuat!\nKode: ${response.data.data.kode_pengiriman}`,
      );
    } catch (error) {
      console.error("Error creating request:", error);
      alert("❌ Gagal membuat request restock.");
    } finally {
      setLoading(false);
    }
  };

  const handleApproveShipment = async (shipmentId) => {
    try {
      const response = await axios.put(
        `http://localhost:5000/api/shipments/${shipmentId}/approve`,
      );
      await loadShipments();
      alert("✅ " + response.data.message);
    } catch (error) {
      console.error("Error approving shipment:", error);
      alert(
        "❌ " +
          (error.response?.data?.message || "Gagal menyetujui pengiriman."),
      );
    }
  };

  const handleScan = (code) => {
    const found = shipments.find(
      (s) => s.kode_pengiriman === code && s.status === "Dalam Perjalanan",
    );
    if (found) {
      setScanResult({ success: true, shipment: found });
    } else {
      setScanResult({
        success: false,
        message: "Kode tidak valid atau pengiriman sudah diterima",
      });
    }
  };

  // ✅ FUNGSI INI YANG AKAN DIKIRIM KE BACKEND DENGAN items
  const handleConfirmReceive = async (shipmentId, items = []) => {
    try {
      const response = await axios.put(
        `http://localhost:5000/api/shipments/${shipmentId}/confirm`,
        { items }, // ← PENTING: Kirim data items ke backend!
      );
      await loadShipments();
      setShowScanModal(false);
      setShowDiscrepancyModal(null);
      setScanResult(null);
      alert("✅ " + response.data.message);
    } catch (error) {
      console.error("Error confirming receipt:", error);
      alert(
        "❌ " +
          (error.response?.data?.message ||
            "Gagal mengkonfirmasi penerimaan barang."),
      );
    }
  };

  const handlePrintSuratJalan = (shipment) => {
    const printContent = `
      ============================================
              SURAT JALAN - WARUNG TABURAI
      ============================================
      Kode Pengiriman : ${shipment.kode_pengiriman}
      Tanggal         : ${shipment.tanggal}
      Pengirim        : ${shipment.pengirim}
      Penerima        : ${shipment.penerima}
      --------------------------------------------
      DAFTAR BAHAN BAKU:
      ${shipment.items.map((i) => `  - ${i.nama}: ${i.qty} ${i.satuan || ""}`).join("\n")}
      --------------------------------------------
      Hormat Kami,
      Admin Pusat Depok
      ============================================
    `;
    const printWindow = window.open("", "_blank");
    printWindow.document.write(
      `<pre style="font-family: monospace; padding: 20px;">${printContent}</pre>`,
    );
    printWindow.document.close();
    printWindow.print();
  };

  const statusConfig = {
    Disiapkan: {
      color: "bg-yellow-100 text-yellow-700 border-yellow-200",
      dot: "bg-yellow-500",
    },
    "Dalam Perjalanan": {
      color: "bg-blue-100 text-blue-700 border-blue-200",
      dot: "bg-blue-500",
    },
    Diterima: {
      color: "bg-green-100 text-green-700 border-green-200",
      dot: "bg-green-500",
    },
  };

  const filtered =
    activeTab === "all"
      ? shipments
      : shipments.filter((s) => s.status === activeTab);
  const canValidate = user?.role === "admin_pusat";
  const canScan =
    user?.role === "manajer_cabang" || user?.role === "staf_inventaris";

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Truck className="text-primary-600" size={28} />
            Modul Logistik & Distribusi
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Kelola pengiriman bahan baku Depok → Bekasi
          </p>
        </div>
        <div className="flex gap-2">
          {canScan && (
            <button
              onClick={() => setShowScanModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-medium shadow-lg shadow-blue-200 transition"
            >
              <ScanLine size={18} /> Scan Barcode
            </button>
          )}
          <button
            onClick={() => setShowRequestModal(true)}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-xl font-medium shadow-lg shadow-primary-200 transition"
          >
            <Plus size={18} /> Request Restock
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Total Pengiriman",
            value: shipments.length,
            color: "primary",
            icon: Package,
          },
          {
            label: "Disiapkan",
            value: shipments.filter((s) => s.status === "Disiapkan").length,
            color: "yellow",
            icon: Clock,
          },
          {
            label: "Dalam Perjalanan",
            value: shipments.filter((s) => s.status === "Dalam Perjalanan")
              .length,
            color: "blue",
            icon: Truck,
          },
          {
            label: "Diterima",
            value: shipments.filter((s) => s.status === "Diterima").length,
            color: "green",
            icon: CheckCircle,
          },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm"
            >
              <div
                className={`w-10 h-10 bg-${stat.color}-100 rounded-xl flex items-center justify-center mb-3`}
              >
                <Icon className={`text-${stat.color}-600`} size={20} />
              </div>
              <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 px-4 flex gap-2 overflow-x-auto scrollbar-thin">
          {["all", "Disiapkan", "Dalam Perjalanan", "Diterima"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition ${activeTab === tab ? "border-primary-600 text-primary-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
            >
              {tab === "all" ? "Semua" : tab}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-3">
          {filtered.map((shipment) => {
            const config = statusConfig[shipment.status];
            return (
              <div
                key={shipment.id}
                className="border border-gray-200 rounded-xl p-4 hover:border-primary-300 transition"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                      <Truck className="text-primary-600" size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">
                        {shipment.kode_pengiriman}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {new Date(shipment.tanggal).toLocaleDateString(
                          "id-ID",
                          { day: "numeric", month: "long", year: "numeric" },
                        )}
                      </p>
                    </div>
                  </div>
                  <div
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${config.color} text-xs font-semibold w-fit`}
                  >
                    <div className={`w-2 h-2 rounded-full ${config.dot}`}></div>
                    {shipment.status}
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-3 text-xs text-gray-600">
                  <MapPin size={14} className="text-primary-600" />
                  <span className="font-medium">Depok</span>
                  <div className="flex-1 h-px bg-gray-200 relative">
                    <div
                      className="absolute inset-y-0 left-0 bg-primary-500"
                      style={{
                        width:
                          shipment.status === "Diterima"
                            ? "100%"
                            : shipment.status === "Dalam Perjalanan"
                              ? "60%"
                              : "20%",
                      }}
                    ></div>
                  </div>
                  <MapPin size={14} className="text-primary-600" />
                  <span className="font-medium">Bekasi</span>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-600 mb-2">
                    Daftar Bahan Baku:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {(shipment.items || []).map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          <Package size={14} className="text-gray-400" />
                          <span className="text-gray-700">{item.nama}</span>
                        </div>
                        <span className="font-semibold text-gray-800">
                          {item.qty} {item.satuan}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-gray-100">
                  <div className="text-xs text-gray-500">
                    <span className="font-medium">{shipment.pengirim}</span> →{" "}
                    <span className="font-medium">{shipment.penerima}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(shipment.status === "Disiapkan" ||
                      shipment.status === "Dalam Perjalanan") && (
                      <button
                        onClick={() => handlePrintSuratJalan(shipment)}
                        className="flex items-center gap-1 text-xs bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded-lg transition"
                      >
                        <Printer size={12} /> Cetak Surat Jalan
                      </button>
                    )}
                    {canValidate && shipment.status === "Disiapkan" && (
                      <button
                        onClick={() => handleApproveShipment(shipment.id)}
                        className="flex items-center gap-1 text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition"
                      >
                        <CheckCircle size={12} /> Validasi & Setujui
                      </button>
                    )}
                    {/* ✅ TOMBOL YANG BENAR - Hanya muncul untuk status "Dalam Perjalanan" */}
                    {canScan && shipment.status === "Dalam Perjalanan" && (
                      <button
                        onClick={() => setShowDiscrepancyModal(shipment)}
                        className="flex items-center gap-1 text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg transition"
                      >
                        <CheckCircle size={12} /> Konfirmasi Terima
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="text-center py-12">
              <Truck className="mx-auto text-gray-300 mb-3" size={48} />
              <p className="text-gray-500">Tidak ada pengiriman</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal Scan Barcode */}
      {showScanModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <ScanLine className="text-blue-600" size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  Scan Barcode Penerimaan
                </h3>
                <p className="text-xs text-gray-500">
                  Scan kode pengiriman untuk konfirmasi
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="TBR-YYYYMMDD-XXX"
                className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl focus:border-blue-500 outline-none text-center font-mono text-lg"
                id="scanCode"
              />
              {scanResult && (
                <div
                  className={`p-4 rounded-xl ${scanResult.success ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}
                >
                  {scanResult.success ? (
                    <>
                      <p className="font-semibold text-green-800 flex items-center gap-2">
                        <CheckCircle size={18} /> Kode Valid!
                      </p>
                      <p className="text-sm text-green-700 mt-1">
                        {scanResult.shipment.kode_pengiriman}
                      </p>
                      <p className="text-xs text-green-600 mt-1">
                        {(scanResult.shipment.items || []).length} item bahan
                        baku
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-red-700 flex items-center gap-2">
                      <AlertTriangle size={18} /> {scanResult.message}
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowScanModal(false);
                  setScanResult(null);
                }}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition"
              >
                Tutup
              </button>
              {/* ✅ TOMBOL SCAN YANG BENAR - Kirim items ke backend */}
              {scanResult?.success && (
                <button
                  onClick={async () => {
                    const itemsWithReceived = scanResult.shipment.items.map(
                      (item) => ({
                        nama: item.nama,
                        qty: item.qty,
                        qty_diterima: item.qty, // Default: terima semua
                      }),
                    );
                    await handleConfirmReceive(
                      scanResult.shipment.id,
                      itemsWithReceived,
                    );
                  }}
                  className="flex-1 px-4 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition font-semibold"
                >
                  Konfirmasi Terima
                </button>
              )}
              <button
                onClick={() =>
                  handleScan(document.getElementById("scanCode").value)
                }
                className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition font-semibold"
              >
                Scan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Penerimaan dengan Discrepancy */}
      {showDiscrepancyModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="text-yellow-600" size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  Konfirmasi Penerimaan
                </h3>
                <p className="text-xs text-gray-500">
                  {showDiscrepancyModal.kode_pengiriman}
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">
                Cocokkan jumlah bahan yang diterima:
              </p>
              {(showDiscrepancyModal.items || []).map((item, i) => (
                <div key={i} className="bg-gray-50 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-gray-800">{item.nama}</p>
                    <span className="text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded">
                      Dikirim: {item.qty} {item.satuan}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-600">Diterima:</label>
                    <input
                      type="number"
                      defaultValue={item.qty}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      id={`diterima-${i}`}
                      min="0"
                    />
                    <span className="text-sm text-gray-500">{item.satuan}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 mt-4">
              <p className="text-xs text-yellow-800 flex items-start gap-2">
                <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                <span>
                  Jika jumlah diterima berbeda dengan dikirim, sistem akan
                  mencatat selisih (discrepancy) untuk ditindaklanjuti Admin
                  Pusat.
                </span>
              </p>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowDiscrepancyModal(null)}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition"
              >
                Batal
              </button>
              {/* ✅ TOMBOL YANG BENAR - Kirim items dengan qty_diterima */}
              <button
                onClick={async () => {
                  const itemsWithReceived = showDiscrepancyModal.items.map(
                    (item, i) => {
                      const qtyDiterima =
                        parseInt(
                          document.getElementById(`diterima-${i}`).value,
                        ) || item.qty;
                      return {
                        nama: item.nama,
                        qty: item.qty,
                        qty_diterima: qtyDiterima,
                      };
                    },
                  );

                  await handleConfirmReceive(
                    showDiscrepancyModal.id,
                    itemsWithReceived,
                  );
                  setShowDiscrepancyModal(null);
                }}
                className="flex-1 px-4 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition font-semibold"
              >
                Konfirmasi & Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Request Restock */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                  <Plus className="text-primary-600" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    Buat Request Restock Suplai
                  </h3>
                  <p className="text-xs text-gray-500">
                    Dari: Bekasi → Ke: Depok
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRequestModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleSubmitRestock} className="space-y-4">
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-gray-700">
                  Bahan Baku yang Diminta:
                </label>
                {restockItems.map((item, index) => {
                  const selectedStock = stockOptions.find(
                    (s) => s.nama === item.nama,
                  );
                  return (
                    <div
                      key={index}
                      className="flex gap-3 items-start bg-gray-50 p-3 rounded-xl"
                    >
                      <div className="flex-1">
                        <select
                          value={item.nama}
                          onChange={(e) =>
                            handleItemChange(index, "nama", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                          required
                        >
                          <option value="">Pilih bahan baku...</option>
                          {stockOptions.map((stock) => (
                            <option key={stock.id} value={stock.nama}>
                              {stock.nama} (Stok Depok: {stock.stokDepok}{" "}
                              {stock.satuan})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-24">
                        <input
                          type="number"
                          min="1"
                          value={item.qty || ""}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "qty",
                              parseInt(e.target.value),
                            )
                          }
                          placeholder="Jumlah"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                          required
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                        disabled={restockItems.length === 1}
                      >
                        <Minus size={16} />
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={addItem}
                  className="w-full py-2 border-2 border-dashed border-primary-300 text-primary-600 rounded-xl hover:bg-primary-50 transition text-sm font-medium"
                >
                  + Tambah Bahan Baku
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Catatan/Alasan (Opsional)
                </label>
                <textarea
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  rows="3"
                  placeholder="Contoh: Stok menipis, persiapan event minggu depan..."
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm resize-none"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start gap-2">
                <AlertCircle
                  className="text-blue-600 flex-shrink-0 mt-0.5"
                  size={16}
                />
                <p className="text-xs text-blue-700">
                  Permintaan akan dikirim ke Admin Pusat Depok untuk divalidasi
                  dan diproses.
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    "Memproses..."
                  ) : (
                    <>
                      <Send size={16} /> Kirim Request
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
