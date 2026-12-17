// ============================================================================
// backend/scripts/check-models.mjs
// Kiểm tra toàn vẹn tệp .glb và ánh xạ ID của:
//   1. REPRESENTATIVE_CREATURES (8 chiến thần đấu trường LAN)
//   2. EXPEDITION_BOARD_20      (20 boss bàn cờ viễn chinh A.I)
//   3. catalog_entities.json    (93 thực thể trong bách khoa toàn thư)
// Quy tắc:
//   - Mọi modelUrl đều phải có tệp thật trong frontend/public.
//   - creatureId (và maDaiDien nếu có) phải khớp với số <id> trong tên tệp
//     creature_<id>.glb (in cảnh báo nếu lệch, trừ ngoại lệ T-rex PS1 id=8
//     và các thiên thể Cosmos /models/planets/*.glb trong catalog).
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import lanCreaturesData from '../lan/lanCreaturesData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const FRONTEND_PUBLIC_DIR = path.join(REPO_ROOT, 'frontend', 'public');
const CATALOG_PATH = path.join(REPO_ROOT, 'backend', 'data', 'catalog_entities.json');

const TREX_PS1_ID = 8;
const TREX_PS1_URL = '/models/T-rex/ps1low_poly_t-rex.glb';

const { REPRESENTATIVE_CREATURES, EXPEDITION_BOARD_20 } = lanCreaturesData;
const catalogEntities = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

let missingCount = 0;
let mismatchCount = 0;

function verifyGroup(groupName, items, opts = {}) {
  const { allowCosmosPlanets = false } = opts;
  let groupOk = 0;

  console.log(`\n=== [${groupName}] (${items.length} mục) ===`);

  for (const item of items) {
    const entityId = Number(item.creatureId ?? item.id);
    const label =
      item.tenDaiDien ||
      (item.tileIndex ? `Ô #${item.tileIndex} ${item.name}` : item.name_en || item.name_vn || `#${entityId}`);
    const modelUrl = String(item.modelUrl || '').trim();

    if (!modelUrl) {
      console.warn(`  [CẢNH BÁO - THIẾU URL] ${label} (id=${entityId}): không có modelUrl`);
      missingCount += 1;
      continue;
    }

    // 1. Kiểm tra file thật trong frontend/public
    const relPath = modelUrl.replace(/^\/+/, '');
    const fullPath = path.join(FRONTEND_PUBLIC_DIR, relPath);
    const fileExists = fs.existsSync(fullPath) && fs.statSync(fullPath).isFile();

    if (!fileExists) {
      console.warn(
        `  [CẢNH BÁO - KHÔNG TỒN TẠI FILE] ${label} (id=${entityId}): ${modelUrl} -> không tìm thấy tại ${fullPath}`
      );
      missingCount += 1;
    }

    // 2. Kiểm tra maDaiDien khớp creatureId (nếu có cả hai)
    let idOk = true;
    if (item.maDaiDien != null && item.creatureId != null && Number(item.maDaiDien) !== Number(item.creatureId)) {
      console.warn(
        `  [CẢNH BÁO - LỆCH MÃ ĐẠI DIỆN] ${label}: maDaiDien=${item.maDaiDien} != creatureId=${item.creatureId}`
      );
      mismatchCount += 1;
      idOk = false;
    }

    // 3. Kiểm tra số <id> trong creature_<id>.glb (trừ T-rex PS1 và thiên thể Cosmos)
    const isTrexPs1 = entityId === TREX_PS1_ID && modelUrl === TREX_PS1_URL;
    const isCosmosPlanet =
      allowCosmosPlanets && item.period === 'Cosmos' && /^\/models\/planets\/[^/]+\.glb$/i.test(modelUrl);

    if (!isTrexPs1 && !isCosmosPlanet) {
      const match = path.basename(modelUrl).match(/^creature_(\d+)\.glb$/i);
      if (!match) {
        console.warn(
          `  [CẢNH BÁO - TÊN FILE KHÔNG THEO MẪU creature_<id>.glb] ${label} (id=${entityId}): ${modelUrl}`
        );
        mismatchCount += 1;
        idOk = false;
      } else {
        const fileId = Number(match[1]);
        if (fileId !== entityId) {
          console.warn(
            `  [CẢNH BÁO - LỆCH ID] ${label}: creatureId=${entityId} nhưng đang trỏ tới ${path.basename(modelUrl)} (id=${fileId})`
          );
          mismatchCount += 1;
          idOk = false;
        }
      }
    }

    if (fileExists && idOk) {
      groupOk += 1;
    }
  }

  console.log(`  -> Đạt chuẩn: ${groupOk}/${items.length}`);
}

verifyGroup('REPRESENTATIVE_CREATURES', REPRESENTATIVE_CREATURES);
verifyGroup('EXPEDITION_BOARD_20', EXPEDITION_BOARD_20);
verifyGroup('catalog_entities.json', catalogEntities, { allowCosmosPlanets: true });

const totalChecked =
  REPRESENTATIVE_CREATURES.length + EXPEDITION_BOARD_20.length + catalogEntities.length;

console.log('\n============================================================');
console.log(`TỔNG KẾT KIỂM TRA MODEL (${totalChecked} mục):`);
console.log(`  - Tệp .glb bị thiếu : ${missingCount}`);
console.log(`  - Cảnh báo lệch ID  : ${mismatchCount}`);

if (missingCount === 0 && mismatchCount === 0) {
  console.log('  => PASS 100%: Tất cả modelUrl tồn tại thật và khớp đúng creatureId!');
  console.log('============================================================');
} else {
  console.warn('  => PHÁT HIỆN LỖI: Vui lòng xem chi tiết cảnh báo ở trên.');
  console.log('============================================================');
  process.exitCode = 1;
}
