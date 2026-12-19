import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const GLB_URL = '/assets/nautilus.glb';
let cachedScene = null;
let loadPromise = null;
const pending = new Set();

function loadGlb() {
  if (cachedScene) return Promise.resolve(cachedScene);
  if (loadPromise) return loadPromise;

  const loader = new GLTFLoader();
  loadPromise = new Promise((resolve) => {
    loader.load(
      GLB_URL,
      (gltf) => {
        cachedScene = gltf.scene;
        for (const host of pending) {
          host.clear();
          host.add(cachedScene.clone(true));
        }
        pending.clear();
        resolve(cachedScene);
      },
      undefined,
      (err) => {
        console.error('Failed to load', GLB_URL, err);
        pending.clear();
        resolve(null);
      }
    );
  });
  return loadPromise;
}

export function buildNautilusMesh(length = 3) {
  const host = new THREE.Group();
  if (cachedScene) {
    host.add(cachedScene.clone(true));
  } else {
    pending.add(host);
    loadGlb();
  }

  return {
    mesh: host,
    length: Number(length) || 3,
    setDamageState() {},
    applyWaveMotion(sampleWaveHeight, baseX, baseZ, yaw, elapsed, phaseOffset = 0) {
      const waveY = sampleWaveHeight(baseX, baseZ, elapsed);
      host.position.set(baseX, 0.14 + waveY, baseZ);
      host.rotation.y = yaw;
    },
    dispose() {
      pending.delete(host);
      host.parent?.remove(host);
    },
  };
}