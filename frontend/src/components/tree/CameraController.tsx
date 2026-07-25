'use client';

import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import gsap from 'gsap';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ElementRef,
} from 'react';
import { Box3, MathUtils, Vector3 } from 'three';

import { useTreeStore } from '@/store/treeStore';
import { useUIStore } from '@/store/uiStore';
import type { TreeLayout } from '@/types/tree';

import { useSceneLOD } from './LODManager';

interface CameraControllerProps {
  layout: TreeLayout;
}

interface CameraPose {
  position: Vector3;
  target: Vector3;
}

function computeOverviewPose(
  layout: TreeLayout,
  aspect: number,
  verticalFovDegrees: number,
): CameraPose {
  const points = [
    ...layout.branches
      .filter((branch) => branch.kind !== 'twig')
      .flatMap((branch) =>
        branch.points.map((point) => new Vector3(...point)),
      ),
    // 产品叶端会伸出结构树冠；它们必须真实参与总览包围盒，
    // 否则最外侧节点会被顶栏或左右面板裁掉。
    ...layout.placements.map(
      (placement) => new Vector3(...placement.position),
    ),
  ];
  const bounds = new Box3().setFromPoints(
    points.length > 0 ? points : [new Vector3(-30, -10, -14), new Vector3(30, 10, 48)],
  );
  const size = bounds.getSize(new Vector3());
  const target = new Vector3(...layout.center);
  const verticalFov = MathUtils.degToRad(verticalFovDegrees);
  const horizontalFov =
    2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(aspect, 0.55));
  // 产品叶端会在概念枝之外继续扇形展开；为节点和标签预留树冠边距。
  const widthDistance =
    Math.max(size.x + 24, 76) / (2 * Math.tan(horizontalFov / 2));
  // 顶栏和时间轴会占据垂直空间，因此给高度拟合预留 18% 安全区。
  const heightDistance =
    Math.max(size.z + 20, 68) / (2 * Math.tan(verticalFov / 2) * 0.82);
  const distance = Math.max(widthDistance, heightDistance, 82) * 1.08;

  return {
    target,
    position: target.clone().add(new Vector3(0, -distance, distance * 0.18)),
  };
}

export default function CameraController({
  layout,
}: CameraControllerProps) {
  const controlsRef = useRef<ElementRef<typeof OrbitControls>>(null);
  const lastViewUpdateRef = useRef(0);
  const { camera, size } = useThree();
  const { reducedMotion } = useSceneLOD();
  const cameraResetToken = useTreeStore((state) => state.cameraResetToken);
  const setCameraView = useTreeStore((state) => state.setCameraView);
  const previousResetToken = useRef(cameraResetToken);
  const selectedEventId = useUIStore((state) => state.selectedEventId);
  const selectedPlacement = useMemo(
    () =>
      layout.placements.find(
        (placement) => placement.event_id === selectedEventId,
      ) ?? null,
    [layout.placements, selectedEventId],
  );
  const overviewPose = useMemo(
    () => computeOverviewPose(layout, size.width / size.height, 40),
    [layout, size.height, size.width],
  );

  const publishCameraView = useCallback(
    (force = false) => {
      const controls = controlsRef.current;
      if (!controls) return;
      const now = globalThis.performance?.now?.() ?? Date.now();
      if (!force && now - lastViewUpdateRef.current < 120) return;
      lastViewUpdateRef.current = now;
      const distance = camera.position.distanceTo(controls.target);
      setCameraView(distance, [
        controls.target.x,
        controls.target.y,
        controls.target.z,
      ]);
    },
    [camera.position, setCameraView],
  );

  useEffect(() => {
    camera.up.set(0, 0, 1);
    camera.updateProjectionMatrix();
  }, [camera]);

  useEffect(() => {
    const controls = controlsRef.current;
    const isForcedReset = previousResetToken.current !== cameraResetToken;
    previousResetToken.current = cameraResetToken;
    if (!controls || (selectedPlacement && !isForcedReset)) return;

    const positionTween = gsap.to(camera.position, {
      x: overviewPose.position.x,
      y: overviewPose.position.y,
      z: overviewPose.position.z,
      duration: reducedMotion ? 0 : 1.15,
      ease: 'power3.inOut',
      overwrite: true,
      onStart: () => {
        controls.enabled = false;
      },
      onUpdate: () => {
        camera.updateProjectionMatrix();
        controls.update();
      },
      onComplete: () => {
        controls.enabled = true;
        publishCameraView(true);
      },
    });
    const targetTween = gsap.to(controls.target, {
      x: overviewPose.target.x,
      y: overviewPose.target.y,
      z: overviewPose.target.z,
      duration: reducedMotion ? 0 : 1.15,
      ease: 'power3.inOut',
      overwrite: true,
      onUpdate: () => controls.update(),
    });

    return () => {
      positionTween.kill();
      targetTween.kill();
      controls.enabled = true;
    };
  }, [
    camera,
    cameraResetToken,
    overviewPose.position.x,
    overviewPose.position.y,
    overviewPose.position.z,
    overviewPose.target.x,
    overviewPose.target.y,
    overviewPose.target.z,
    publishCameraView,
    reducedMotion,
    selectedPlacement,
  ]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !selectedPlacement) return;
    const target = new Vector3(...selectedPlacement.position);
    const direction = camera.position
      .clone()
      .sub(controls.target)
      .normalize();
    if (direction.lengthSq() < 0.1) direction.set(0, -1, 0.2);
    const nextPosition = target
      .clone()
      .addScaledVector(direction, 22)
      .add(new Vector3(0, 0, 1.8));

    const positionTween = gsap.to(camera.position, {
      x: nextPosition.x,
      y: nextPosition.y,
      z: nextPosition.z,
      duration: reducedMotion ? 0 : 0.86,
      ease: 'power3.inOut',
      overwrite: true,
      onStart: () => {
        controls.enabled = false;
      },
      onUpdate: () => {
        camera.updateProjectionMatrix();
        controls.update();
      },
      onComplete: () => {
        controls.enabled = true;
        publishCameraView(true);
      },
    });
    const targetTween = gsap.to(controls.target, {
      x: target.x,
      y: target.y,
      z: target.z,
      duration: reducedMotion ? 0 : 0.86,
      ease: 'power3.inOut',
      overwrite: true,
      onUpdate: () => controls.update(),
    });

    return () => {
      positionTween.kill();
      targetTween.kill();
      controls.enabled = true;
    };
  }, [camera, publishCameraView, reducedMotion, selectedPlacement]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={overviewPose.target}
      enableDamping
      dampingFactor={0.075}
      enablePan
      panSpeed={0.52}
      rotateSpeed={0.42}
      zoomSpeed={0.72}
      zoomToCursor
      minDistance={16}
      maxDistance={180}
      minPolarAngle={0.18}
      maxPolarAngle={Math.PI * 0.49}
      onChange={() => publishCameraView()}
      onEnd={() => publishCameraView(true)}
    />
  );
}
