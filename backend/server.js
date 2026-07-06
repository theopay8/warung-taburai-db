const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./config/database");
const { connectMongoDB, getDB } = require("./config/mongodb");
const {
  connectRedis,
  setCache,
  getCache,
  deleteCache,
  invalidatePattern,
} = require("./config/redis");

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET =
  process.env.JWT_SECRET || "your-secret-key-change-in-production";

// Initialize all databases
async function initializeDatabases() {
  try {
    console.log(" Initializing databases...");
    await connectMongoDB();
    await connectRedis();
    console.log("✅ All databases initialized successfully");
  } catch (error) {
    console.error("❌ Database initialization failed:", error);
    process.exit(1);
  }
}

initializeDatabases();

// ============================================================
// REQ-L07: FUNGSI AUTO RESTOCK
// ============================================================
async function checkAutoRestock(stockId) {
  try {
    const stockRes = await db.query("SELECT * FROM stocks WHERE id = $1", [
      stockId,
    ]);
    if (stockRes.rows.length === 0) return;

    const stock = stockRes.rows[0];

    if (stock.stok_bekasi <= stock.reorder_point) {
      const checkPending = await db.query(
        `SELECT s.id FROM shipments s 
         JOIN shipment_items si ON s.id = si.shipment_id 
         WHERE s.status IN ('Disiapkan', 'Dalam Perjalanan') 
         AND si.nama_bahan = $1`,
        [stock.nama],
      );

      if (checkPending.rows.length === 0) {
        const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
        const randomNum = Math.floor(Math.random() * 999) + 1;
        const kode = `TBR-${today}-${String(randomNum).padStart(3, "0")}`;
        const qtyRestock = stock.kapasitas - stock.stok_bekasi;

        const shipmentRes = await db.query(
          `INSERT INTO shipments (kode_pengiriman, tanggal, status, pengirim, penerima, catatan)
           VALUES ($1, CURRENT_DATE, 'Disiapkan', 'Sistem (Auto Restock)', 'Manajer Bekasi', 'Otomatis: Stok menyentuh Reorder Point')
           RETURNING id`,
          [kode],
        );

        await db.query(
          `INSERT INTO shipment_items (shipment_id, nama_bahan, qty, satuan)
           VALUES ($1, $2, $3, $4)`,
          [shipmentRes.rows[0].id, stock.nama, qtyRestock, stock.satuan],
        );

        console.log(
          `🤖 [AUTO RESTOCK] Permintaan otomatis dibuat untuk ${stock.nama} (${qtyRestock} ${stock.satuan})`,
        );
      } else {
        console.log(
          `⏭️ [AUTO RESTOCK] Skip ${stock.nama} - sudah ada permintaan pending`,
        );
      }
    }
  } catch (error) {
    console.error("Error auto restock:", error);
  }
}

// ============================================================
// AUTH ROUTES
// ============================================================
app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const result = await db.query("SELECT * FROM users WHERE username = $1", [
      username,
    ]);

    if (result.rows.length === 0) {
      return res.status(401).json({ message: "Username atau password salah" });
    }

    const user = result.rows[0];

    if (user.password !== password) {
      return res.status(401).json({ message: "Username atau password salah" });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: "24h" },
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        nama: user.nama,
        lokasi: user.lokasi,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
});

// ============================================================
// STOCK ROUTES
// ============================================================
app.get("/api/stocks", async (req, res) => {
  try {
    const { kategori, search } = req.query;
    const cacheKey = `stocks:${kategori || "all"}:${search || ""}`;

    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      console.log("📦 Cache hit for stocks");
      return res.json(cachedData);
    }

    console.log("💾 Cache miss - fetching from database");

    let query = "SELECT * FROM stocks WHERE 1=1";
    const params = [];
    let paramIndex = 1;

    if (kategori && kategori !== "Semua") {
      query += ` AND kategori = $${paramIndex}`;
      params.push(kategori);
      paramIndex++;
    }

    if (search) {
      query += ` AND nama ILIKE $${paramIndex}`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    query += " ORDER BY nama ASC";

    const result = await db.query(query, params);

    const mappedStocks = result.rows.map((stock) => ({
      id: stock.id,
      nama: stock.nama,
      kategori: stock.kategori,
      satuan: stock.satuan,
      stokDepok: stock.stok_depok,
      stokBekasi: stock.stok_bekasi,
      kapasitas: stock.kapasitas,
      minStock: stock.min_stock,
      reorderPoint: stock.reorder_point,
      tanggalKedaluwarsa: stock.tanggal_kedaluwarsa,
    }));

    await setCache(cacheKey, mappedStocks, 300);

    res.json(mappedStocks);
  } catch (error) {
    console.error("Get stocks error:", error);
    res.status(500).json({ message: "Gagal mengambil data stok" });
  }
});

app.put("/api/stocks/:id/threshold", async (req, res) => {
  try {
    const { minStock, reorderPoint, kapasitas } = req.body;
    const { id } = req.params;

    if (minStock >= reorderPoint) {
      return res
        .status(400)
        .json({ message: "Min Stock harus lebih kecil dari Reorder Point!" });
    }
    if (reorderPoint >= kapasitas) {
      return res
        .status(400)
        .json({ message: "Reorder Point harus lebih kecil dari Kapasitas!" });
    }

    const result = await db.query(
      `UPDATE stocks 
       SET min_stock = $1, reorder_point = $2, kapasitas = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [minStock, reorderPoint, kapasitas, id],
    );

    // Invalidate cache
    await invalidatePattern("stocks:*");
    await invalidatePattern("reports:*");

    res.json({
      message: "Konfigurasi ambang berhasil diperbarui!",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Update threshold error:", error);
    res.status(500).json({ message: "Gagal update konfigurasi" });
  }
});

app.post("/api/stocks/update", async (req, res) => {
  try {
    const { id, lokasi, jumlah, tipe, keterangan } = req.body;

    const stockResult = await db.query("SELECT * FROM stocks WHERE id = $1", [
      id,
    ]);

    if (stockResult.rows.length === 0) {
      return res.status(404).json({ message: "Stok tidak ditemukan" });
    }

    const stock = stockResult.rows[0];
    const kolomStok = lokasi === "Depok" ? "stok_depok" : "stok_bekasi";
    const saldoSebelum = stock[kolomStok];
    const saldoSesudah =
      tipe === "masuk" ? saldoSebelum + jumlah : saldoSebelum - jumlah;

    if (saldoSesudah < 0) {
      return res.status(400).json({
        message: `Stok tidak cukup! Tersedia: ${saldoSebelum}, diminta: ${jumlah}`,
      });
    }

    await db.query(
      `UPDATE stocks 
       SET ${kolomStok} = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [saldoSesudah, id],
    );

    await db.query(
      `INSERT INTO stock_log (stock_id, lokasi, tipe, jumlah, saldo_sebelum, saldo_sesudah, keterangan)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, lokasi, tipe, jumlah, saldoSebelum, saldoSesudah, keterangan || ""],
    );

    // Invalidate cache
    await invalidatePattern("stocks:*");
    await invalidatePattern("reports:*");

    // REQ-L07: Auto restock
    if (lokasi === "Bekasi" && tipe === "keluar") {
      await checkAutoRestock(id);
    }

    const updatedStock = await db.query("SELECT * FROM stocks WHERE id = $1", [
      id,
    ]);

    res.json({
      message: "Stok berhasil diperbarui",
      data: updatedStock.rows[0],
    });
  } catch (error) {
    console.error("Update stock error:", error);
    res.status(500).json({ message: "Gagal update stok" });
  }
});

// ============================================================
// SHIPMENT ROUTES
// ============================================================
app.get("/api/shipments", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT s.id, s.kode_pengiriman, s.tanggal, s.status, s.pengirim, s.penerima, 
              s.catatan, s.validated_at, s.diterima_at, s.created_at,
       COALESCE(json_agg(
         json_build_object(
           'nama', si.nama_bahan,
           'qty', si.qty,
           'satuan', si.satuan,
           'diterima', si.qty_diterima
         )
       ) FILTER (WHERE si.id IS NOT NULL), '[]') as items
       FROM shipments s
       LEFT JOIN shipment_items si ON s.id = si.shipment_id
       GROUP BY s.id
       ORDER BY s.created_at DESC`,
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get shipments error:", error);
    res.status(500).json({ message: "Gagal mengambil data pengiriman" });
  }
});

app.post("/api/shipments/request", async (req, res) => {
  try {
    const { items, catatan } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: "Item tidak boleh kosong" });
    }

    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomNum = Math.floor(Math.random() * 999) + 1;
    const kodePengiriman = `TBR-${today}-${String(randomNum).padStart(3, "0")}`;

    const shipmentResult = await db.query(
      `INSERT INTO shipments (kode_pengiriman, tanggal, status, pengirim, penerima, catatan)
       VALUES ($1, CURRENT_DATE, 'Disiapkan', 'Admin Depok', 'Manajer Bekasi', $2)
       RETURNING *`,
      [kodePengiriman, catatan || ""],
    );

    const shipment = shipmentResult.rows[0];

    for (const item of items) {
      await db.query(
        `INSERT INTO shipment_items (shipment_id, nama_bahan, qty, satuan)
         VALUES ($1, $2, $3, $4)`,
        [shipment.id, item.nama, item.qty, item.satuan || "unit"],
      );
    }

    const completeShipment = await db.query(
      `SELECT s.id, s.kode_pengiriman, s.tanggal, s.status, s.pengirim, s.penerima, s.catatan,
       json_agg(json_build_object(
         'nama', si.nama_bahan,
         'qty', si.qty,
         'satuan', si.satuan,
         'diterima', si.qty_diterima
       )) as items
       FROM shipments s
       LEFT JOIN shipment_items si ON s.id = si.shipment_id
       WHERE s.id = $1
       GROUP BY s.id`,
      [shipment.id],
    );

    res.json({
      message: "Permintaan restock berhasil dibuat",
      data: completeShipment.rows[0],
    });
  } catch (error) {
    console.error("Create shipment error:", error);
    res.status(500).json({ message: "Gagal membuat request restock" });
  }
});

app.put("/api/shipments/:id/approve", async (req, res) => {
  try {
    const { id } = req.params;

    const shipmentResult = await db.query(
      "SELECT * FROM shipments WHERE id = $1",
      [id],
    );

    if (shipmentResult.rows.length === 0) {
      return res.status(404).json({ message: "Pengiriman tidak ditemukan" });
    }

    const shipment = shipmentResult.rows[0];

    if (shipment.status !== "Disiapkan") {
      return res
        .status(400)
        .json({ message: "Hanya status Disiapkan yang bisa divalidasi" });
    }

    const itemsResult = await db.query(
      "SELECT * FROM shipment_items WHERE shipment_id = $1",
      [id],
    );

    for (const item of itemsResult.rows) {
      const stockResult = await db.query(
        "SELECT * FROM stocks WHERE nama = $1",
        [item.nama_bahan],
      );

      if (
        stockResult.rows.length === 0 ||
        stockResult.rows[0].stok_depok < item.qty
      ) {
        return res.status(400).json({
          message: `Stok ${item.nama_bahan} di Depok tidak cukup! Tersedia: ${
            stockResult.rows[0]?.stok_depok || 0
          }, diminta: ${item.qty}`,
        });
      }
    }

    await db.query(
      `UPDATE shipments 
       SET status = 'Dalam Perjalanan', validated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [id],
    );

    for (const item of itemsResult.rows) {
      const stockResult = await db.query(
        "SELECT * FROM stocks WHERE nama = $1",
        [item.nama_bahan],
      );

      const stock = stockResult.rows[0];
      const newStokDepok = stock.stok_depok - item.qty;

      await db.query(
        `UPDATE stocks 
         SET stok_depok = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [newStokDepok, stock.id],
      );

      await db.query(
        `INSERT INTO stock_log (stock_id, lokasi, tipe, jumlah, saldo_sebelum, saldo_sesudah, keterangan)
         VALUES ($1, 'Depok', 'keluar', $2, $3, $4, 'Pengiriman ke Bekasi - ' || $5)`,
        [
          stock.id,
          item.qty,
          stock.stok_depok,
          newStokDepok,
          shipment.kode_pengiriman,
        ],
      );
    }

    res.json({
      message:
        "Pengiriman disetujui! Barang sedang dalam perjalanan ke Bekasi.",
      data: { ...shipment, status: "Dalam Perjalanan" },
    });
  } catch (error) {
    console.error("Approve shipment error:", error);
    res.status(500).json({ message: "Gagal menyetujui pengiriman" });
  }
});

app.put("/api/shipments/:id/confirm", async (req, res) => {
  try {
    const { id } = req.params;
    const { items } = req.body;

    const shipmentResult = await db.query(
      "SELECT * FROM shipments WHERE id = $1",
      [id],
    );

    if (shipmentResult.rows.length === 0) {
      return res.status(404).json({ message: "Pengiriman tidak ditemukan" });
    }

    const shipment = shipmentResult.rows[0];

    await db.query(
      `UPDATE shipments 
       SET status = 'Diterima', diterima_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [id],
    );

    if (items && items.length > 0) {
      for (const item of items) {
        const qtyDiterima = item.qty_diterima || item.qty;

        await db.query(
          `UPDATE shipment_items 
           SET qty_diterima = $1
           WHERE shipment_id = $2 AND nama_bahan = $3`,
          [qtyDiterima, id, item.nama],
        );

        const stockResult = await db.query(
          "SELECT * FROM stocks WHERE nama = $1",
          [item.nama],
        );

        if (stockResult.rows.length > 0) {
          const stock = stockResult.rows[0];
          const newStokBekasi = stock.stok_bekasi + qtyDiterima;

          await db.query(
            `UPDATE stocks 
             SET stok_bekasi = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [newStokBekasi, stock.id],
          );

          await db.query(
            `INSERT INTO stock_log (stock_id, lokasi, tipe, jumlah, saldo_sebelum, saldo_sesudah, keterangan)
             VALUES ($1, 'Bekasi', 'masuk', $2, $3, $4, 'Penerimaan dari Depok - ' || $5)`,
            [
              stock.id,
              qtyDiterima,
              stock.stok_bekasi,
              newStokBekasi,
              shipment.kode_pengiriman,
            ],
          );
        }
      }
    }

    // Invalidate cache
    await invalidatePattern("stocks:*");
    await invalidatePattern("reports:*");

    res.json({
      message: "Penerimaan barang dikonfirmasi dan stok berhasil diperbarui",
      data: { ...shipment, status: "Diterima" },
    });
  } catch (error) {
    console.error("Confirm shipment error:", error);
    res.status(500).json({ message: "Gagal mengkonfirmasi penerimaan" });
  }
});

// ============================================================
// REPORT ROUTES (REQ-R01 s/d REQ-R06)
// ============================================================

// REQ-R01, REQ-R02: Laporan Stok Dinamis
app.get("/api/reports/stock-dynamic", async (req, res) => {
  try {
    const { periode } = req.query;
    const cacheKey = `reports:stock:${periode || "harian"}`;

    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    let intervalSql = "1 day";
    if (periode === "mingguan") intervalSql = "7 days";
    if (periode === "bulanan") intervalSql = "30 days";

    const result = await db.query(
      `SELECT s.id, s.nama, s.kategori, s.satuan, 
              s.stok_depok, s.stok_bekasi,
              s.stok_depok + s.stok_bekasi as saldo_akhir,
              s.min_stock, s.reorder_point, s.kapasitas,
              COALESCE(SUM(CASE WHEN sl.tipe = 'masuk' AND sl.lokasi = 'Bekasi' THEN sl.jumlah ELSE 0 END), 0) as penerimaan_bekasi,
              COALESCE(SUM(CASE WHEN sl.tipe = 'keluar' AND sl.lokasi = 'Bekasi' THEN sl.jumlah ELSE 0 END), 0) as penggunaan_bekasi,
              COALESCE(SUM(CASE WHEN sl.tipe = 'masuk' AND sl.lokasi = 'Depok' THEN sl.jumlah ELSE 0 END), 0) as penerimaan_depok,
              COALESCE(SUM(CASE WHEN sl.tipe = 'keluar' AND sl.lokasi = 'Depok' THEN sl.jumlah ELSE 0 END), 0) as penggunaan_depok,
              -- STATUS: Ambil kondisi terburuk dari kedua lokasi
              CASE 
                WHEN s.stok_depok <= s.min_stock OR s.stok_bekasi <= s.min_stock THEN 'Kritis'
                WHEN s.stok_depok <= s.reorder_point OR s.stok_bekasi <= s.reorder_point THEN 'Waspada'
                ELSE 'Aman'
              END as status
       FROM stocks s
       LEFT JOIN stock_log sl ON s.id = sl.stock_id 
         AND sl.created_at >= CURRENT_DATE - INTERVAL '${intervalSql}'
       GROUP BY s.id
       ORDER BY s.nama`,
    );

    const responseData = {
      periode: periode || "harian",
      tanggal: new Date().toISOString().slice(0, 10),
      data: result.rows,
    };

    await setCache(cacheKey, responseData, 1800);

    res.json(responseData);
  } catch (error) {
    console.error("Stock report error:", error);
    res.status(500).json({ message: "Gagal mengambil laporan stok" });
  }
});

// REQ-R03: Laporan Logistik Dinamis
app.get("/api/reports/logistics-dynamic", async (req, res) => {
  try {
    const cacheKey = "reports:logistics:all";
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const result = await db.query(
      `SELECT 
       COUNT(*) as total_pengiriman,
       COUNT(CASE WHEN status = 'Diterima' THEN 1 END) as diterima,
       COUNT(CASE WHEN status = 'Dalam Perjalanan' THEN 1 END) as dalam_perjalanan,
       COUNT(CASE WHEN status = 'Disiapkan' THEN 1 END) as disiapkan,
       ROUND(
         (COUNT(CASE WHEN status = 'Diterima' THEN 1 END)::NUMERIC / 
         NULLIF(COUNT(*), 0)::NUMERIC) * 100, 1
       ) as persentase_tepat_waktu,
       ROUND(AVG(EXTRACT(EPOCH FROM (diterima_at - validated_at))/3600), 1) as rata_rata_jam_siklus
       FROM shipments`,
    );

    const responseData = {
      periode: "all",
      stats: result.rows[0],
    };

    await setCache(cacheKey, responseData, 1800);

    res.json(responseData);
  } catch (error) {
    console.error("Logistics report error:", error);
    res.status(500).json({ message: "Gagal mengambil laporan logistik" });
  }
});

// REQ-R05: Laporan Kedaluwarsa
app.get("/api/reports/expired", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT nama, kategori, satuan, stok_depok, stok_bekasi, tanggal_kedaluwarsa,
       (tanggal_kedaluwarsa - CURRENT_DATE) as sisa_hari
       FROM stocks 
       WHERE tanggal_kedaluwarsa IS NOT NULL 
       AND tanggal_kedaluwarsa <= CURRENT_DATE + INTERVAL '30 days'
       ORDER BY tanggal_kedaluwarsa ASC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Expired report error:", error);
    res.status(500).json({ message: "Gagal mengambil data kedaluwarsa" });
  }
});

// Notifikasi stok kritis (REQ-S03)
app.get("/api/notifications", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, nama, stok_depok, stok_bekasi, min_stock, reorder_point,
       CASE 
         WHEN stok_depok <= min_stock OR stok_bekasi <= min_stock THEN 'critical'
         WHEN stok_depok <= reorder_point OR stok_bekasi <= reorder_point THEN 'warning'
         ELSE 'info'
       END as type
       FROM stocks
       WHERE stok_depok <= reorder_point OR stok_bekasi <= reorder_point`,
    );

    const notifications = result.rows.map((stock) => ({
      id: stock.id,
      type: stock.type,
      message: `Stok ${stock.nama} ${
        stock.type === "critical" ? "kritis" : "menipis"
      }! Depok: ${stock.stok_depok}, Bekasi: ${stock.stok_bekasi}`,
      timestamp: new Date().toISOString(),
    }));

    res.json(notifications);
  } catch (error) {
    console.error("Notifications error:", error);
    res.status(500).json({ message: "Gagal mengambil notifikasi" });
  }
});

// ============================================================
// MONGODB ROUTES - SUPPLIER MANAGEMENT
// ============================================================
app.get("/api/suppliers", async (req, res) => {
  try {
    const mongoDB = getDB();
    const suppliers = await mongoDB.collection("suppliers").find({}).toArray();
    res.json(suppliers);
  } catch (error) {
    console.error("Get suppliers error:", error);
    res.status(500).json({ message: "Gagal mengambil data supplier" });
  }
});

app.post("/api/suppliers", async (req, res) => {
  try {
    const { nama, kontak, alamat, telepon, email, kategori_bahan } = req.body;

    const mongoDB = getDB();
    const result = await mongoDB.collection("suppliers").insertOne({
      nama,
      kontak,
      alamat,
      telepon,
      email,
      kategori_bahan,
      created_at: new Date(),
      updated_at: new Date(),
    });

    res.json({
      message: "Supplier berhasil ditambahkan",
      id: result.insertedId,
    });
  } catch (error) {
    console.error("Create supplier error:", error);
    res.status(500).json({ message: "Gagal menambah supplier" });
  }
});

app.put("/api/suppliers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    updateData.updated_at = new Date();

    const mongoDB = getDB();
    const { ObjectId } = require("mongodb");
    await mongoDB
      .collection("suppliers")
      .updateOne({ _id: new ObjectId(id) }, { $set: updateData });

    res.json({ message: "Supplier berhasil diupdate" });
  } catch (error) {
    console.error("Update supplier error:", error);
    res.status(500).json({ message: "Gagal update supplier" });
  }
});

// Endpoint untuk Tren Stok (7 hari terakhir)
app.get("/api/reports/stock-trend", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
       DATE(sl.created_at) as tanggal,
       SUM(CASE WHEN sl.lokasi = 'Depok' AND sl.tipe = 'masuk' THEN sl.jumlah ELSE 0 END) as masuk_depok,
       SUM(CASE WHEN sl.lokasi = 'Depok' AND sl.tipe = 'keluar' THEN sl.jumlah ELSE 0 END) as keluar_depok,
       SUM(CASE WHEN sl.lokasi = 'Bekasi' AND sl.tipe = 'masuk' THEN sl.jumlah ELSE 0 END) as masuk_bekasi,
       SUM(CASE WHEN sl.lokasi = 'Bekasi' AND sl.tipe = 'keluar' THEN sl.jumlah ELSE 0 END) as keluar_bekasi,
       (SELECT SUM(stok_depok + stok_bekasi) FROM stocks) as total_stok
       FROM stock_log sl
       WHERE sl.created_at >= CURRENT_DATE - INTERVAL '7 days'
       GROUP BY DATE(sl.created_at)
       ORDER BY tanggal ASC`,
    );

    // Jika tidak ada data, buat data dummy untuk demo
    if (result.rows.length === 0) {
      const dummyData = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        dummyData.push({
          tanggal: date.toISOString().split("T")[0],
          total_stok: Math.floor(Math.random() * 1000) + 500,
        });
      }
      return res.json(dummyData);
    }

    res.json(result.rows);
  } catch (error) {
    console.error("Stock trend error:", error);
    res.status(500).json({ message: "Gagal mengambil data tren stok" });
  }
});

// ============================================================
// START SERVER (HARUS DI PALING BAWAH!)
// ============================================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server Warung Taburai berjalan di port ${PORT}`);
  console.log(`📦 Database: PostgreSQL + MongoDB + Redis`);
  console.log(`🤖 Auto Restock: ACTIVE`);
});
