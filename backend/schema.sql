-- Tabel Users
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nama VARCHAR(100) NOT NULL,
    role VARCHAR(30) NOT NULL,
    lokasi VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Bahan Baku (Stock)
CREATE TABLE IF NOT EXISTS bahan_baku (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    kategori VARCHAR(50) NOT NULL,
    satuan VARCHAR(20) NOT NULL,
    kapasitas INTEGER NOT NULL,
    min_stock INTEGER NOT NULL,
    reorder_point INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Stok per Lokasi
CREATE TABLE IF NOT EXISTS stok_lokasi (
    id SERIAL PRIMARY KEY,
    bahan_baku_id INTEGER REFERENCES bahan_baku(id),
    lokasi VARCHAR(50) NOT NULL,
    jumlah INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(bahan_baku_id, lokasi)
);

-- Tabel Pengiriman/Shipments
CREATE TABLE IF NOT EXISTS pengiriman (
    id SERIAL PRIMARY KEY,
    kode_pengiriman VARCHAR(20) UNIQUE NOT NULL,
    tanggal DATE NOT NULL,
    status VARCHAR(30) NOT NULL,
    pengirim VARCHAR(100),
    penerima VARCHAR(100),
    catatan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Detail Pengiriman
CREATE TABLE IF NOT EXISTS pengiriman_detail (
    id SERIAL PRIMARY KEY,
    pengiriman_id INTEGER REFERENCES pengiriman(id),
    bahan_baku_id INTEGER REFERENCES bahan_baku(id),
    qty INTEGER NOT NULL,
    qty_diterima INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Log Aktivitas
CREATE TABLE IF NOT EXISTS log_aktivitas (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    aktivitas VARCHAR(255) NOT NULL,
    tabel_affected VARCHAR(50),
    record_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert Default Users (password: admin123, manajer123, staf123)
-- Hash bcrypt untuk password
INSERT INTO users (username, password_hash, nama, role, lokasi) VALUES
('admin', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYuJ0u.5jIy', 'Budi Santoso', 'admin_pusat', 'Depok'),
('manajer', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYuJ0u.5jIy', 'Siti Rahayu', 'manajer_cabang', 'Bekasi'),
('staf', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYuJ0u.5jIy', 'Ahmad Wijaya', 'staf_inventaris', 'Gudang Bekasi');

-- Insert Bahan Baku Default
INSERT INTO bahan_baku (nama, kategori, satuan, kapasitas, min_stock, reorder_point) VALUES
('Beras Premium', 'Bahan Pokok', 'kg', 500, 100, 150),
('Minyak Goreng', 'Bahan Pokok', 'liter', 300, 50, 80),
('Gula Pasir', 'Bahan Pokok', 'kg', 250, 40, 70),
('Telur Ayam', 'Protein', 'butir', 1000, 200, 300),
('Kecap Manis', 'Bumbu', 'botol', 100, 20, 30),
('Cabai Merah', 'Bumbu', 'kg', 50, 10, 15),
('Tepung Terigu', 'Bahan Pokok', 'kg', 400, 80, 120),
('Susu UHT', 'Minuman', 'liter', 200, 40, 60);

-- Insert Stok Awal (Depok penuh, Bekasi kosong)
INSERT INTO stok_lokasi (bahan_baku_id, lokasi, jumlah) VALUES
(1, 'Depok', 500), (1, 'Bekasi', 0),
(2, 'Depok', 300), (2, 'Bekasi', 0),
(3, 'Depok', 250), (3, 'Bekasi', 0),
(4, 'Depok', 1000), (4, 'Bekasi', 0),
(5, 'Depok', 100), (5, 'Bekasi', 0),
(6, 'Depok', 50), (6, 'Bekasi', 0),
(7, 'Depok', 400), (7, 'Bekasi', 0),
(8, 'Depok', 200), (8, 'Bekasi', 0);