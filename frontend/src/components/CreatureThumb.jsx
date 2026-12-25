// =========================================================================
// CreatureThumb.jsx — Ảnh đại diện sinh vật
// Ảnh nằm ở public/thumbs/<id>.png, render từ chính model .glb của sinh vật.
// Sinh vật nào chưa có ảnh thì hiện lại emoji cũ (fallback), không để trống.
// =========================================================================
import React, { useState } from 'react';

const CreatureThumb = ({ id, emoji = '', size = 40, alt = '', className = '' }) => {
  const numId = Number(id);
  const [failedId, setFailedId] = useState(null);
  const hasImage = Number.isFinite(numId) && numId > 0 && failedId !== numId;

  if (!hasImage) {
    if (!emoji) return null;
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center shrink-0 ${className}`}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.62), lineHeight: 1 }}
      >
        {emoji}
      </span>
    );
  }

  return (
    <img
      src={`/thumbs/${numId}.png`}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      onError={() => setFailedId(numId)}
      className={`inline-block object-contain shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
};

export default CreatureThumb;
