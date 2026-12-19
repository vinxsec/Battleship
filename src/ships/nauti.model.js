import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function createNautilusController(scene, modelUrl = './assets/nautilus.glb') {
  const loader = new GLTFLoader();
  let nautilus = null;
  let baseDepth = 0;

  // Target position & heading for smooth grid movement
  const targetPos = new THREE.Vector3(0, 0, 0);
  let targetYaw = 0;

  loader.load(
    modelUrl,
    (gltf) => {
      nautilus = gltf.scene;

      // Center & normalize scale if TRELLIS output is huge or chunky.
      // Tweak (1, 0.7, 2.2) to make it longer/sleeker along the Z axis!
      nautilus.scale.set(1.0, 0.7, 2.2);

      // Give it a dark iron hull tint + subtle metallic sheen
      nautilus.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.material = new THREE.MeshStandardMaterial({
            color: 0x262d33,      // dark gunmetal / deep-sea iron
            metalness: 0.75,
            roughness: 0.42,
          });
        }
      });

      scene.add(nautilus);
    },
    undefined,
    (error) => {
      console.error('Failed to load Nautilus GLB:', error);
    }
  );

  return {
    // Call this when a ship moves to a new board coordinate
    moveTo(x, z, yaw = targetYaw, depth = 0) {
      targetPos.set(x, depth, z);
      targetYaw = yaw;
      baseDepth = depth;
    },

    // Call this inside your requestAnimationFrame loop
    update(elapsedSeconds, deltaSeconds = 0.016) {
      if (!nautilus) return;

      // 1. Smoothly glide toward the target tile
      nautilus.position.x = THREE.MathUtils.lerp(nautilus.position.x, targetPos.x, deltaSeconds * 2.5);
      nautilus.position.z = THREE.MathUtils.lerp(nautilus.position.z, targetPos.z, deltaSeconds * 2.5);
      nautilus.rotation.y = THREE.MathUtils.lerp(nautilus.rotation.y, targetYaw, deltaSeconds * 3.0);

      // 2. Heavy underwater buoyancy bob
      nautilus.position.y = baseDepth + Math.sin(elapsedSeconds * 0.7) * 0.14;

      // 3. Subtle bow pitch (breathing with the current)
      nautilus.rotation.x = Math.sin(elapsedSeconds * 0.55) * 0.025;

      // 4. Slow lateral roll (heavy iron stability)
      nautilus.rotation.z = Math.cos(elapsedSeconds * 0.45) * 0.035;
    },
  };
}