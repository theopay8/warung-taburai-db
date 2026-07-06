const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: process.env.PG_HOST || "localhost",
  port: process.env.PG_PORT || 15432,
  database: process.env.PG_DB || "warung_taburai",
  user: process.env.PG_USER || "admin",
  password: process.env.PG_PASS || "taburai2026",
});

async function initDB() {
  const client = await pool.connect();
  try {
    console.log("🔄 Memulai inisialisasi database...");

    // 1. Buat Tabel
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY, username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL, nama VARCHAR(100) NOT NULL,
        role VARCHAR(50) NOT NULL, lokasi VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS stocks (
        id SERIAL PRIMARY KEY, nama VARCHAR(100) NOT NULL, kategori VARCHAR(50) NOT NULL,
        satuan VARCHAR(20) NOT NULL, stok_depok INTEGER DEFAULT 0 NOT NULL,
        stok_bekasi INTEGER DEFAULT 0 NOT NULL, kapasitas INTEGER NOT NULL,
        min_stock INTEGER NOT NULL, reorder_point INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS shipments (
        id SERIAL PRIMARY KEY, kode_pengiriman VARCHAR(50) UNIQUE NOT NULL,
        tanggal DATE NOT NULL, status VARCHAR(50) NOT NULL DEFAULT 'Disiapkan',
        pengirim VARCHAR(100) NOT NULL, penerima VARCHAR(100) NOT NULL,
        catatan TEXT, validated_at TIMESTAMP, diterima_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS shipment_items (
        id SERIAL PRIMARY KEY, shipment_id INTEGER REFERENCES shipments(id) ON DELETE CASCADE,
        nama_bahan VARCHAR(100) NOT NULL, qty INTEGER NOT NULL, satuan VARCHAR(20) NOT NULL,
        qty_diterima INTEGER, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS stock_log (
        id SERIAL PRIMARY KEY, stock_id INTEGER REFERENCES stocks(id) ON DELETE CASCADE,
        lokasi VARCHAR(50) NOT NULL, tipe VARCHAR(20) NOT NULL, jumlah INTEGER NOT NULL,
        saldo_sebelum INTEGER NOT NULL, saldo_sesudah INTEGER NOT NULL,
        keterangan TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✅ Tabel berhasil dibuat!");

    // 2. Insert Default Users
    const users = [
      ["admin", "admin123", "Budi Santoso", "admin_pusat", "Depok"],
      ["manajer", "manajer123", "Siti Rahayu", "manajer_cabang", "Bekasi"],
      ["staf", "staf123", "Ahmad Wijaya", "staf_inventaris", "Gudang Bekasi"],
    ];
    for (const u of users) {
      await client.query(
        `INSERT INTO users (username, password, nama, role, lokasi) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (username) DO NOTHING`,
        u,
      );
    }
    console.log("✅ Default users berhasil ditambahkan!");

    // 3. Insert Default Stocks (Stok Awal Kosong)
    const stocks = [
      ["Beras Premium", "Bahan Pokok", "kg", 0, 0, 500, 100, 150],
      ["Minyak Goreng", "Bahan Pokok", "liter", 0, 0, 300, 50, 80],
      ["Gula Pasir", "Bahan Pokok", "kg", 0, 0, 250, 40, 70],
      ["Telur Ayam", "Protein", "butir", 0, 0, 1000, 200, 300],
      ["Kecap Manis", "Bumbu", "botol", 0, 0, 100, 20, 30],
      ["Cabai Merah", "Bumbu", "kg", 0, 0, 50, 10, 15],
      ["Tepung Terigu", "Bahan Pokok", "kg", 0, 0, 400, 80, 120],
      ["Susu UHT", "Minuman", "liter", 0, 0, 200, 40, 60],
    ];
    for (const s of stocks) {
      await client.query(
        `INSERT INTO stocks (nama, kategori, satuan, stok_depok, stok_bekasi, kapasitas, min_stock, reorder_point) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING`,
        s,
      );
    }
    console.log("✅ Default stocks berhasil ditambahkan!");
    console.log(
      "🎉 Inisialisasi database selesai! Silakan jalankan npm run dev.",
    );
  } catch (err) {
    console.error("❌ Error inisialisasi database:", err);
  } finally {
    client.release();
    process.exit(0);
  }
}

initDB();
