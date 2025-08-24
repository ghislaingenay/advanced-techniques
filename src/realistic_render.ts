import GUI from "lil-gui";
import {
  GLTFLoader,
  OrbitControls,
  RGBELoader,
} from "three/examples/jsm/Addons.js";
import * as THREE from "three";
/**
 * Loaders
 */
const gltfLoader = new GLTFLoader();
const rgbeLoader = new RGBELoader();
const textureLoader = new THREE.TextureLoader();

const normalCastleBrickTexture = textureLoader.load(
  "/real_render/textures/castle_brick_broken_06/castle_brick_broken_06_nor_gl_1k.jpg"
);
const aoMapCastleBrickTexture = textureLoader.load(
  "/real_render/textures/castle_brick_broken_06/castle_brick_broken_06_arm_1k.jpg"
);
const colorCastleBrickTexture = textureLoader.load(
  "/real_render/textures/castle_brick_broken_06/castle_brick_broken_06_diff_1k.jpg"
);
colorCastleBrickTexture.colorSpace = THREE.SRGBColorSpace;

const normalWoodCabinetWornLongTexture = textureLoader.load(
  "/real_render/textures/wood_cabinet_worn_long/wood_cabinet_worn_long_nor_gl_1k.jpg"
);
const aoMapWoodCabinetWornTexture = textureLoader.load(
  "/real_render/textures/wood_cabinet_worn_long/wood_cabinet_worn_long_arm_1k.jpg"
);
const colorWoodCabinetWornTexture = textureLoader.load(
  "/real_render/textures/wood_cabinet_worn_long/wood_cabinet_worn_long_diff_1k.jpg"
);
colorWoodCabinetWornTexture.colorSpace = THREE.SRGBColorSpace;

const gui = new GUI();
const canvas = document.querySelector<HTMLCanvasElement>("#webgl");
if (!canvas) {
  throw new Error("Canvas element not found");
}

// Scene
const scene = new THREE.Scene();

/**
 * Update all materials
 */
const updateAllMaterials = () => {
  scene.traverse((child) => {
    const meshChild = child as unknown as THREE.Mesh;
    if (meshChild.isMesh) {
      // Activate shadow here
      meshChild.castShadow = true;
      meshChild.receiveShadow = true;
    }
  });
};

/** Wood floor */
const floorGeometry = new THREE.PlaneGeometry(8, 8, 16, 16);
const floorMaterial = new THREE.MeshStandardMaterial({
  map: colorWoodCabinetWornTexture,
  normalMap: normalWoodCabinetWornLongTexture,
  aoMap: aoMapWoodCabinetWornTexture,
  roughnessMap: aoMapWoodCabinetWornTexture,
  metalnessMap: aoMapWoodCabinetWornTexture,
});
const floor = new THREE.Mesh(floorGeometry, floorMaterial);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

/** Brick wall */
const wallGeometry = new THREE.PlaneGeometry(8, 8, 16, 16);
const wallMaterial = new THREE.MeshStandardMaterial({
  map: colorCastleBrickTexture,
  normalMap: normalCastleBrickTexture,
  aoMap: aoMapCastleBrickTexture,
  roughnessMap: aoMapCastleBrickTexture,
  metalnessMap: aoMapCastleBrickTexture,
});
const wall = new THREE.Mesh(wallGeometry, wallMaterial);
wall.position.z = -4;
wall.position.y = 4;
scene.add(wall);

/**
 * Environment map
 */
// Intensity
scene.environmentIntensity = 1;
gui.add(scene, "environmentIntensity").min(0).max(10).step(0.001);

// HDR (RGBE) equirectangular
rgbeLoader.load("/real_render/environmentMaps/0/2k.hdr", (environmentMap) => {
  environmentMap.mapping = THREE.EquirectangularReflectionMapping;

  scene.background = environmentMap;
  scene.environment = environmentMap;
});

/**
 * Directional Light
 */
const directionalLight = new THREE.DirectionalLight(0xffffff, 6);
directionalLight.position.set(-6, 7, 3);
directionalLight.castShadow = true;

directionalLight.shadow.bias = -0.0001;

scene.add(directionalLight);

const directionalLightHelper = new THREE.DirectionalLightHelper(
  directionalLight
);
scene.add(directionalLightHelper);

const sunGUI = gui.addFolder("Sunlight");
sunGUI.add(directionalLight.shadow, "bias").min(-0.05).max(0.05).step(0.001);
sunGUI
  .add(directionalLight.shadow, "normalBias")
  .min(-0.05)
  .max(0.05)
  .step(0.001);
sunGUI
  .add(directionalLight, "intensity")
  .min(0)
  .max(10)
  .step(0.001)
  .name("sun intensity");
sunGUI
  .add(directionalLight.position, "x")
  .min(-10)
  .max(10)
  .step(0.001)
  .name("sun x");
sunGUI
  .add(directionalLight.position, "y")
  .min(-10)
  .max(10)
  .step(0.001)
  .name("sun y");
sunGUI
  .add(directionalLight.position, "z")
  .min(-10)
  .max(10)
  .step(0.001)
  .name("sun z");
sunGUI.add(directionalLight, "castShadow");

// helper
const directionalCameraLightHelper = new THREE.CameraHelper(
  directionalLight.shadow.camera
);
scene.add(directionalCameraLightHelper);

// target
directionalLight.target.position.set(0, 4, 0);
directionalLight.target.updateMatrixWorld();
directionalLight.shadow.camera.far = 15;
directionalLight.shadow.mapSize.set(512, 512);
/**
 * Models
 */
// Helmet
gltfLoader.load(
  "/real_render/models/FlightHelmet/glTF/FlightHelmet.gltf",
  (gltf) => {
    gltf.scene.scale.set(10, 10, 10);
    scene.add(gltf.scene);

    updateAllMaterials();
  }
);

/**
 * Sizes
 */
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};

window.addEventListener("resize", () => {
  // Update sizes
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  // Update camera
  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  // Update renderer
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(
  75,
  sizes.width / sizes.height,
  0.1,
  100
);
camera.position.set(4, 5, 4);
scene.add(camera);

// Controls
const controls = new OrbitControls(camera, canvas);
controls.target.y = 3.5;
controls.enableDamping = true;

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  // Antialiasing
  // artifact that might appear in some situations where we can see a stair-like effect
  antialias: true,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

renderer.toneMapping = THREE.ReinhardToneMapping;
gui
  .add(renderer, "toneMapping", {
    No: THREE.NoToneMapping,
    Linear: THREE.LinearToneMapping,
    Reinhard: THREE.ReinhardToneMapping,
    Cineon: THREE.CineonToneMapping,
    ACESFilmic: THREE.ACESFilmicToneMapping,
  })
  .name("Tone Mapping");

renderer.toneMappingExposure = 3;
gui
  .add(renderer, "toneMappingExposure")
  .min(0)
  .max(10)
  .step(0.001)
  .name("Tone Exposure");

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

/**
 * Animate
 */
const tick = () => {
  // Update controls
  controls.update();

  // Render
  renderer.render(scene, camera);

  // Call tick again on the next frame
  window.requestAnimationFrame(tick);
};

export default tick;
