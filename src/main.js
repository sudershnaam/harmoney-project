
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import './style.css';

// ==========================================
// 1. SCENE
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color('#101713');

// ==========================================
// 2. CAMERA
// ==========================================

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  5000
);

// ==========================================
// 3. RENDERER
// ==========================================

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// NATURAL COLOUR SETTINGS
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.toneMappingExposure = 1;

document
  .getElementById('scene-container')
  .appendChild(renderer.domElement);

// ==========================================
// 4. LIGHTING
// ==========================================

// Soft natural ambient light
const ambient = new THREE.AmbientLight(0xffffff, 1);
scene.add(ambient);

// Sunlight
const sunlight = new THREE.DirectionalLight(0xffffff, 1.5);
sunlight.position.set(100, 150, 100);
sunlight.castShadow = true;

scene.add(sunlight);

// ==========================================
// 5. CONTROLS
// ==========================================


const controls = new OrbitControls(camera, renderer.domElement);

controls.enableDamping = true;
controls.dampingFactor = 0.05;

// ROTATION
controls.enableRotate = true;
controls.rotateSpeed = 0.8;

// ZOOM
controls.enableZoom = true;
controls.zoomSpeed = 1.2;

// ZOOM TOWARDS MOUSE POINTER
controls.zoomToCursor = true;

// PAN / MOVE
controls.enablePan = true;
controls.panSpeed = 1.2;
controls.screenSpacePanning = true;

// DISTANCE
controls.minDistance = 1;
controls.maxDistance = 5000;

// ROTATION LIMITS
controls.minPolarAngle = 0;
controls.maxPolarAngle = Math.PI;


// ==========================================
// FIRST PERSON WALKING SYSTEM
// ==========================================

const walkControls = new PointerLockControls(
  camera,
  renderer.domElement
);

const keys = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  up: false,
  down: false,
  shift: false
};

const walkSpeed = 15;
const runSpeed = 35;

let walkMode = false;

const walkBtn = document.getElementById('walkBtn');
const walkInfo = document.getElementById('walkInfo');

// ENTER WALK MODE
walkBtn.addEventListener('click', () => {
  walkMode = true;
  controls.enabled = false;
  walkControls.lock();
});

// POINTER LOCK
walkControls.addEventListener('lock', () => {
  walkBtn.style.display = 'none';
  walkInfo.style.display = 'block';
});

// EXIT WALK MODE
walkControls.addEventListener('unlock', () => {
  walkMode = false;

  controls.enabled = true;

  walkBtn.style.display = 'block';
  walkInfo.style.display = 'none';

  Object.keys(keys).forEach(key => {
    keys[key] = false;
  });
});

// KEYBOARD INPUT
document.addEventListener('keydown', (event) => {

  switch (event.code) {
    case 'KeyW': keys.forward = true; break;
    case 'KeyS': keys.backward = true; break;
    case 'KeyA': keys.left = true; break;
    case 'KeyD': keys.right = true; break;
    case 'KeyQ': keys.down = true; break;
    case 'KeyE': keys.up = true; break;
    case 'ShiftLeft':
    case 'ShiftRight':
      keys.shift = true;
      break;
  }

});

document.addEventListener('keyup', (event) => {

  switch (event.code) {
    case 'KeyW': keys.forward = false; break;
    case 'KeyS': keys.backward = false; break;
    case 'KeyA': keys.left = false; break;
    case 'KeyD': keys.right = false; break;
    case 'KeyQ': keys.down = false; break;
    case 'KeyE': keys.up = false; break;
    case 'ShiftLeft':
    case 'ShiftRight':
      keys.shift = false;
      break;
  }

});

// MOVEMENT
const clock = new THREE.Clock();

function updateWalking() {

  const delta = Math.min(clock.getDelta(), 0.05);

  if (walkMode && walkControls.isLocked) {

    const speed = (keys.shift ? runSpeed : walkSpeed) * delta;

    if (keys.forward) walkControls.moveForward(speed);
    if (keys.backward) walkControls.moveForward(-speed);

    if (keys.left) walkControls.moveRight(-speed);
    if (keys.right) walkControls.moveRight(speed);

    if (keys.up) camera.position.y += speed;
    if (keys.down) camera.position.y -= speed;

  }

}


// ==========================================
// 6. LOAD GLB MODEL
// ==========================================

const loader = new GLTFLoader();

loader.load(
  '/harmony-township.glb',

  (gltf) => {

    const model = gltf.scene;

    // Preserve original GLB materials and textures
    model.traverse((child) => {

      if (child.isMesh) {

        child.castShadow = true;
        child.receiveShadow = true;

        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material];

        materials.forEach((material) => {

          if (!material) return;

          // Keep original material properties
          material.needsUpdate = true;

        });
      }
    });

    scene.add(model);

    // ======================================
    // MODEL CENTERING
    // ======================================

    const box = new THREE.Box3().setFromObject(model);

    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    model.position.sub(center);

    // ======================================
    // CAMERA AUTO POSITION
    // ======================================

    const maxSize = Math.max(size.x, size.y, size.z);

    const distance = maxSize / (
      2 * Math.tan(
        THREE.MathUtils.degToRad(camera.fov / 2)
      )
    );

    camera.position.set(
      distance * 1.2,
      distance * 0.8,
      distance * 1.2
    );

    camera.near = Math.max(0.1, maxSize / 1000);
    camera.far = maxSize * 100;

    camera.updateProjectionMatrix();

    controls.target.set(0, 0, 0);

    controls.minDistance = maxSize * 0.01;
    controls.maxDistance = maxSize * 5;

    controls.update();

    console.log('Harmony Township Loaded Successfully!');
    console.log('Model Size:', size);

  },

  (progress) => {
    if (progress.total > 0) {
      console.log(
        'Loading:',
        Math.round((progress.loaded / progress.total) * 100),
        '%'
      );
    }
  },

  (error) => {
    console.error('Model loading error:', error);
  }
);

// ==========================================
// 7. EXPLORE BUTTON
// ==========================================

document.getElementById('exploreBtn').addEventListener('click', () => {

  document.querySelector('.hero-text').style.display = 'none';

});

// ==========================================
// 8. RESPONSIVE
// ==========================================

window.addEventListener('resize', () => {

  camera.aspect = window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

});

// ==========================================
// 9. ANIMATION
// ==========================================

function animate() {

  requestAnimationFrame(animate);
  updateWalking();

if (!walkMode) {
  controls.update();
}

renderer.render(scene, camera);

  controls.update();

  renderer.render(scene, camera);

}

animate();
