// ============================================================================
// frontend/src/utils/creature3dSizing.js
// Bộ hàm dùng chung cho cả Đấu Trường LAN 3D (LanBattleArena3D.jsx) và
// Sa Bàn Đảo 3D (GroundEnvironment.jsx):
//   1. Tự phát hiện hướng xương head / tail: nếu head.z < tail.z thì xoay
//      modelRoot.rotation.y = Math.PI và ghi console.info.
//   2. Chuẩn hóa kích thước theo chiều dài thật thang logarit:
//        L_base = clamp(1.5 + log10(lengthM), 0.9, 3.2)
//        L = L_base * multiplier  (Phe A/B = 1.0, Boss = 1.15, Sa bàn = 5.2)
//   3. Scale theo chiều ngang lớn nhất max(size.x, size.z) kết hợp giới hạn
//      chiều cao theo tỉ lệ thật heightM / lengthM:
//        sc = Math.min(L / Math.max(size.x, size.z), (L * heightM / lengthM * 1.3) / size.y)
//      Riêng các thực thể mọc/đứng thẳng ở sa bàn (allowUprightY) xử lý theo trục Y.
//   4. Đặt chân chạm đất: modelRoot.position.y = -groundedBox.min.y.
// ============================================================================

import * as THREE from 'three';
import { creaturesData } from '../data/creatures.js';

export const BOSS_SCALE_MULT = 1.15;
export const DIORAMA_LOG_MULT = 5.2;
// Với thực thể mọc/đứng thẳng (length_m === height_m theo trục Y, không có đuôi nằm ngang),
// quy đổi L (vốn là thang chiều dài đầu-đuôi) sang thang chiều cao đứng để cân đối với cây cối & khung camera.
export const UPRIGHT_HEIGHT_RATIO = 0.58;

// Lập chỉ mục kích thước thật (length_m, height_m) từ kho dữ liệu dùng chung
const CREATURE_DIMENSIONS_BY_ID = (() => {
  const map = new Map();
  for (const periodGroup of creaturesData || []) {
    for (const c of periodGroup.creatures || []) {
      if (c && c.id != null) {
        map.set(Number(c.id), {
          id: Number(c.id),
          nameEn: c.name_en || '',
          nameVn: c.name_vn || '',
          lengthM: Number(c.size?.length_m) || 0,
          heightM: Number(c.size?.height_m) || 0
        });
      }
    }
  }
  return map;
})();

export function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

export function resolveCreatureDimensions(creatureInfo) {
  if (creatureInfo == null) {
    return { id: null, label: '', lengthM: 0, heightM: 0 };
  }

  const isPrimitive = typeof creatureInfo !== 'object';
  const rawId = isPrimitive
    ? creatureInfo
    : creatureInfo.creatureId ?? creatureInfo.maDaiDien ?? creatureInfo.id;
  const numId = Number(rawId);
  const fromCatalog = !Number.isNaN(numId) ? CREATURE_DIMENSIONS_BY_ID.get(numId) : null;

  const lengthM = Number(
    (!isPrimitive ? creatureInfo.lengthM ?? creatureInfo.size?.length_m : undefined) ??
      fromCatalog?.lengthM ??
      0
  );
  const heightM = Number(
    (!isPrimitive ? creatureInfo.heightM ?? creatureInfo.size?.height_m : undefined) ??
      fromCatalog?.heightM ??
      0
  );

  const label = !isPrimitive
    ? creatureInfo.tenDaiDien || creatureInfo.name || creatureInfo.name_en || fromCatalog?.nameEn || ''
    : fromCatalog?.nameEn || `Creature #${rawId}`;

  return {
    id: Number.isNaN(numId) ? null : numId,
    label,
    lengthM: Number.isFinite(lengthM) && lengthM > 0 ? lengthM : 0,
    heightM: Number.isFinite(heightM) && heightM > 0 ? heightM : 0
  };
}

export function computeBaseLogLength(lengthM) {
  const safeLen = Number.isFinite(lengthM) && lengthM > 0 ? lengthM : 1;
  return clamp(1.5 + Math.log10(safeLen), 0.9, 3.2);
}

export function computeArenaTargetLength(creatureInfo, isBoss = false) {
  const { lengthM } = resolveCreatureDimensions(creatureInfo);
  const baseL = computeBaseLogLength(lengthM);
  return isBoss ? baseL * BOSS_SCALE_MULT : baseL;
}

export function computeDioramaTargetLength(creatureInfo) {
  const { lengthM } = resolveCreatureDimensions(creatureInfo);
  return computeBaseLogLength(lengthM) * DIORAMA_LOG_MULT;
}

/**
 * Hàm dùng chung cho cả Đấu trường 3D và Sa bàn 3D:
 * - Tự phát hiện hướng xương head / tail và xoay 180° nếu head.z < tail.z
 * - Scale theo max(size.x, size.z) có giới hạn chiều cao theo tỉ lệ thật heightM / lengthM
 *   (hoặc trục Y cho thực thể mọc/đứng thẳng ở sa bàn)
 * - Đặt chân chạm đất (y = 0 trong hệ quy chiếu của cha)
 */
export function normalizeAndOrientCreatureModel(modelRoot, options = {}) {
  if (!modelRoot) return null;

  const {
    creatureInfo = null,
    modelUrl = '',
    multiplier = 1.0,
    targetLengthOverride = null,
    useMaxDim3D = false,
    allowUprightY = false,
    logFlip = true
  } = options;

  const dims = resolveCreatureDimensions(creatureInfo);
  const resolvedUrl =
    modelUrl || (typeof creatureInfo === 'object' && creatureInfo?.modelUrl) || '';

  // Tách tạm thời khỏi parent (nếu đang nằm trong R3F <group> có offset/rotation)
  // để mọi phép đo getWorldPosition và Box3 diễn ra trong hệ quy chiếu gốc chuẩn xác 100%.
  const savedParent = modelRoot.parent;
  let savedChildIdx = -1;
  if (savedParent) {
    savedChildIdx = savedParent.children.indexOf(modelRoot);
    if (savedChildIdx !== -1) {
      savedParent.children.splice(savedChildIdx, 1);
    }
    modelRoot.parent = null;
  }

  let result = null;
  try {
    modelRoot.scale.set(1, 1, 1);
    modelRoot.position.set(0, 0, 0);
    modelRoot.rotation.set(0, 0, 0);
    modelRoot.updateMatrixWorld(true);

    // 1. Tự xác định hướng mặt qua bone "head" và "tail"
    let headBone = null;
    let tailBone = null;
    modelRoot.traverse((node) => {
      if (!node.isBone) return;
      const lower = (node.name || '').toLowerCase();
      if (!headBone && lower.includes('head')) headBone = node;
      if (!tailBone && lower.includes('tail')) tailBone = node;
    });

    let flipped = false;
    let headZ = null;
    let tailZ = null;
    if (headBone && tailBone) {
      const headPos = new THREE.Vector3();
      const tailPos = new THREE.Vector3();
      headBone.getWorldPosition(headPos);
      tailBone.getWorldPosition(tailPos);
      headZ = headPos.z;
      tailZ = tailPos.z;

      if (headPos.z < tailPos.z) {
        modelRoot.rotation.y = Math.PI;
        modelRoot.updateMatrixWorld(true);
        flipped = true;
        if (logFlip && !modelRoot.userData?.__orientationLogged) {
          modelRoot.userData = { ...modelRoot.userData, __orientationLogged: true };
          const displayName = dims.label || resolvedUrl || 'Unknown model';
          console.info(
            `[Creature3D] Đã xoay 180° model quay ngược (-Z -> +Z): ${displayName}${
              resolvedUrl ? ` (${resolvedUrl})` : ''
            } [head.z=${headZ.toFixed(2)} < tail.z=${tailZ.toFixed(2)}]`
          );
        }
      }
    }

    // 2. Đo hộp bao (sau khi đã xoay hướng mặt) và tính hệ số scale sc
    const rawBox = new THREE.Box3().setFromObject(modelRoot);
    const size = rawBox.getSize(new THREE.Vector3());

    const hasOverride =
      Number.isFinite(targetLengthOverride) && Number(targetLengthOverride) > 0;
    const L = hasOverride
      ? Number(targetLengthOverride)
      : computeBaseLogLength(dims.lengthM) * multiplier;

    const horizSpan = Math.max(size.x, size.z);
    const isUprightEntity =
      allowUprightY &&
      size.y > horizSpan &&
      (!dims.lengthM || !dims.heightM || dims.heightM >= dims.lengthM * 0.95);

    let sc = 1;
    let cappedByHeight = false;

    if (useMaxDim3D) {
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 1e-5) sc = L / maxDim;
    } else if (isUprightEntity && size.y > 1e-5) {
      sc = (L * UPRIGHT_HEIGHT_RATIO) / size.y;
    } else if (horizSpan > 1e-5) {
      const scHoriz = L / horizSpan;
      if (dims.lengthM > 0 && dims.heightM > 0 && size.y > 1e-5) {
        const scVert = (L * (dims.heightM / dims.lengthM) * 1.3) / size.y;
        cappedByHeight = scVert < scHoriz;
        sc = Math.min(scHoriz, scVert);
      } else {
        sc = scHoriz;
      }
    }

    // 3. Áp dụng scale và đặt chân chạm đất
    let groundedBox = rawBox;
    if (sc > 0 && Number.isFinite(sc)) {
      modelRoot.scale.setScalar(sc);
      modelRoot.updateMatrixWorld(true);
      groundedBox = new THREE.Box3().setFromObject(modelRoot);
      modelRoot.position.y = -groundedBox.min.y;
      modelRoot.updateMatrixWorld(true);
    }

    const scaledSize = groundedBox.getSize(new THREE.Vector3());
    result = {
      flipped,
      headBoneName: headBone?.name || null,
      tailBoneName: tailBone?.name || null,
      headZ,
      tailZ,
      lengthM: dims.lengthM,
      heightM: dims.heightM,
      targetL: L,
      scale: sc,
      isUprightEntity,
      cappedByHeight,
      rawSize: size,
      scaledSize
    };
  } finally {
    if (savedParent) {
      if (savedChildIdx >= 0 && savedChildIdx <= savedParent.children.length) {
        savedParent.children.splice(savedChildIdx, 0, modelRoot);
      } else {
        savedParent.children.push(modelRoot);
      }
      modelRoot.parent = savedParent;
      modelRoot.updateMatrixWorld(true);
    }
  }

  return result;
}
