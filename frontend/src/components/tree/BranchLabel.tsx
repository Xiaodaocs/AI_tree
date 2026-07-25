'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  CanvasTexture,
  LinearFilter,
  SRGBColorSpace,
  Sprite,
} from 'three';

import type { TreePoint } from '@/types/tree';

type BranchLabelLevel = 'modality' | 'group' | 'concept';

interface BranchLabelProps {
  text: string;
  position: TreePoint;
  color: string;
  level: BranchLabelLevel;
  isDarkMode: boolean;
}

const LABEL_SCALE: Record<
  BranchLabelLevel,
  [number, number, number]
> = {
  modality: [9.6, 2.4, 1],
  group: [8.4, 2.1, 1],
  concept: [7.4, 1.8, 1],
};

function roundedRectangle(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(
    x + width,
    y + height,
    x + width - radius,
    y + height,
  );
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function fitLabel(
  context: CanvasRenderingContext2D,
  value: string,
  maxWidth: number,
): string {
  if (context.measureText(value).width <= maxWidth) return value;
  let result = value;
  while (
    result.length > 2 &&
    context.measureText(`${result}…`).width > maxWidth
  ) {
    result = result.slice(0, -1);
  }
  return `${result}…`;
}

function createLabelTexture(
  text: string,
  color: string,
  level: BranchLabelLevel,
  isDarkMode: boolean,
): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 160;
  const context = canvas.getContext('2d');
  if (!context) return null;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.shadowColor = isDarkMode ? 'rgba(0, 0, 0, .58)' : 'rgba(34, 56, 43, .22)';
  context.shadowBlur = 18;
  roundedRectangle(context, 18, 22, 604, 116, 52);
  context.fillStyle = isDarkMode
    ? 'rgba(7, 19, 24, .88)'
    : 'rgba(247, 249, 245, .94)';
  context.fill();
  context.shadowBlur = 0;
  context.lineWidth = level === 'modality' ? 5 : 3;
  context.strokeStyle = color;
  context.stroke();

  context.beginPath();
  context.arc(62, 80, level === 'modality' ? 13 : 10, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();

  const fontSize =
    level === 'modality' ? 48 : level === 'group' ? 42 : 36;
  context.font = `600 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  context.textBaseline = 'middle';
  context.textAlign = 'left';
  context.fillStyle = isDarkMode ? '#F3FAF6' : '#173429';
  context.fillText(fitLabel(context, text, 500), 92, 82);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export default function BranchLabel({
  text,
  position,
  color,
  level,
  isDarkMode,
}: BranchLabelProps) {
  const spriteRef = useRef<Sprite>(null);
  const texture = useMemo(
    () => createLabelTexture(text, color, level, isDarkMode),
    [color, isDarkMode, level, text],
  );

  useEffect(() => () => texture?.dispose(), [texture]);
  useFrame(({ camera }) => {
    const sprite = spriteRef.current;
    if (!sprite) return;
    const distance = camera.position.distanceTo(sprite.position);
    const scaleFactor = Math.min(1.08, Math.max(0.22, distance / 88));
    const baseScale = LABEL_SCALE[level];
    sprite.scale.set(
      baseScale[0] * scaleFactor,
      baseScale[1] * scaleFactor,
      1,
    );
  });
  if (!texture) return null;

  return (
    <sprite
      ref={spriteRef}
      position={position}
      scale={LABEL_SCALE[level]}
      renderOrder={8}
    >
      <spriteMaterial
        map={texture}
        transparent
        depthWrite={false}
        depthTest={false}
        toneMapped={false}
      />
    </sprite>
  );
}
