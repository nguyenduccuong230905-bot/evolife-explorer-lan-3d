// ============================================================================
// routes/creatures.js — Nguồn dữ liệu chuẩn (Single Source of Truth) cho 93 Thực thể
// Tự động đồng bộ danh sách Sinh vật & Thiên thể Vũ trụ vào MySQL + Bộ đệm RAM,
// cung cấp API đọc danh mục & cập nhật tỷ lệ mô hình 3D (target_scale).
// ============================================================================

const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const db = require('../config/db');

const CATALOG_PATH = path.join(__dirname, '../data/catalog_entities.json');
let catalogCache = [];
let scaleMapCache = {};
let isCatalogSynced = false;

function loadLocalCatalog() {
  if (catalogCache.length > 0) return catalogCache;
  try {
    const raw = fs.readFileSync(CATALOG_PATH, 'utf8');
    catalogCache = JSON.parse(raw);
  } catch (err) {
    console.warn('[Creatures] Không đọc được catalog_entities.json:', err.message);
    catalogCache = [];
  }
  return catalogCache;
}

async function ensureCreaturesSyncedToDb() {
  if (isCatalogSynced) return;
  isCatalogSynced = true;
  const entities = loadLocalCatalog();
  if (entities.length === 0) return;

  try {
    // Đảm bảo bảng creatures có đủ các cột mở rộng
    await db.query(`
      CREATE TABLE IF NOT EXISTS creatures (
        id INT PRIMARY KEY,
        name_vn VARCHAR(150) NOT NULL,
        name_en VARCHAR(150) NOT NULL,
        scale_level INT DEFAULT 3,
        period_name VARCHAR(50) NOT NULL,
        period_mya VARCHAR(50),
        description TEXT,
        model_3d_url VARCHAR(255),
        image_url LONGTEXT,
        target_scale FLOAT DEFAULT 2.0,
        is_vip BOOLEAN DEFAULT FALSE,
        vip_price INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Đồng bộ Batch danh sách 93 thực thể (Sinh vật + Thiên thể Vũ trụ)
    const values = entities.map((e) => [
      e.id,
      e.name_vn,
      e.name_en,
      3,
      e.period,
      String(e.period_mya || ''),
      e.description || '',
      e.modelUrl || null,
      e.image_url && !e.image_url.startsWith('data:') ? e.image_url : null,
      e.scale || 2.0
    ]);

    await db.query(
      `INSERT INTO creatures (id, name_vn, name_en, scale_level, period_name, period_mya, description, model_3d_url, image_url, target_scale)
       VALUES ?
       ON DUPLICATE KEY UPDATE
         name_vn = VALUES(name_vn),
         name_en = VALUES(name_en),
         period_name = VALUES(period_name),
         period_mya = VALUES(period_mya),
         description = VALUES(description),
         model_3d_url = COALESCE(VALUES(model_3d_url), creatures.model_3d_url)`,
      [values]
    );

    const [rows] = await db.query('SELECT id, target_scale FROM creatures');
    for (const r of rows) {
      if (r.target_scale) scaleMapCache[r.id] = r.target_scale;
    }
  } catch (err) {
    console.warn('[Creatures Sync] Chạy ở chế độ RAM Cache:', err.message);
  }
}

// Khởi động đồng bộ ngầm ngay khi bật Server
ensureCreaturesSyncedToDb().catch(() => {});

// GET /api/creatures — Trả về toàn bộ 93 thực thể kèm tỷ lệ scale mới nhất trên RAM
router.get('/', async (req, res) => {
  await ensureCreaturesSyncedToDb();
  const list = loadLocalCatalog().map((e) => ({
    ...e,
    scale: scaleMapCache[e.id] ?? e.scale ?? 2.0
  }));
  res.json(list);
});

// GET /api/creatures/scales — Trả về map tỷ lệ mô hình đã lưu
router.get('/scales', async (req, res) => {
  await ensureCreaturesSyncedToDb();
  res.json(scaleMapCache);
});

// PUT /api/creatures/:id/scale — Cập nhật tỷ lệ mô hình 3D vào RAM + MySQL
router.put('/:id/scale', async (req, res) => {
  const creatureId = Number(req.params.id) || req.params.id;
  const { scale } = req.body;

  if (!scale || isNaN(scale)) {
    return res.status(400).json({ message: 'Scale value is required and must be a number.' });
  }

  const numericScale = Number(scale);
  scaleMapCache[creatureId] = numericScale;

  try {
    await ensureCreaturesSyncedToDb();
    await db.query(
      'INSERT INTO creatures (id, name_vn, name_en, period_name, target_scale) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE target_scale = VALUES(target_scale)',
      [creatureId, `Entity #${creatureId}`, `Entity #${creatureId}`, 'Cambrian', numericScale]
    );
    res.json({ message: 'Scale updated successfully', scale: numericScale });
  } catch (err) {
    // Vẫn lưu thành công trên RAM Cache để không gián đoạn trải nghiệm
    res.json({ message: 'Scale cached in memory', scale: numericScale });
  }
});

module.exports = router;
