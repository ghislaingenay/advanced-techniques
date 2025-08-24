import * as THREE from "three";
import GUI from "lil-gui";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  EXRLoader,
  GLTFLoader,
  GroundedSkybox,
  RGBELoader,
  VerticalBlurShader,
} from "three/examples/jsm/Addons.js";

const gui = new GUI();
gui.hide();
const canvas = document.querySelector<HTMLCanvasElement>("#webgl");
if (!canvas) {
  throw new Error("Canvas element not found");
}

/**
 * Loaders
 */
const gltfLoader = new GLTFLoader();
// const cubeTextureLoader = new THREE.CubeTextureLoader();
const textureLoader = new THREE.TextureLoader();
/**
 * Environment map
 */
// LDR cube texture
const envFolder = "2";
// const environmentMap = cubeTextureLoader.load([
//   `/env_maps/environmentMaps/${envFolder}/px.png`,
//   `/env_maps/environmentMaps/${envFolder}/nx.png`,
//   `/env_maps/environmentMaps/${envFolder}/py.png`,
//   `/env_maps/environmentMaps/${envFolder}/ny.png`,
//   `/env_maps/environmentMaps/${envFolder}/pz.png`,
//   `/env_maps/environmentMaps/${envFolder}/nz.png`,
// ]);

// Load HDR system
// rgbeLoader.load(
//   `/env_maps/environmentMaps/${envFolder}/2k.hdr`,
//   (environmentMap) => {
//     environmentMap.mapping = THREE.EquirectangularReflectionMapping;

//     const skybox = new GroundedSkybox(environmentMap, 15, 30);
//     // skybox.material.wireframe = true;
//     skybox.position.y = 15;
//     scene.add(skybox);
//     scene.environment = environmentMap;
//   }
// );

// HDR (EXR) equirectangular
// exrLoader.load(
//   "/env_maps/environmentMaps/nvidiaCanvas-4k.exr",
//   (environmentMap) => {
//     environmentMap.mapping = THREE.EquirectangularReflectionMapping;

//     scene.background = environmentMap;
//     scene.environment = environmentMap;
//   }
// );

// const environmentMap = textureLoader.load(
//   "/env_maps/environmentMaps/blockadesLabsSkybox/anime_art_style_japan_streets_with_cherry_blossom_.jpg"
// );
// environmentMap.mapping = THREE.EquirectangularReflectionMapping;
// environmentMap.colorSpace = THREE.SRGBColorSpace;

// Cube render target
// render the scene inside our own environment map texture and that it’s going to be a cube texture.
const cubeRenderTarget = new THREE.WebGLCubeRenderTarget(256, {
  // we want the same behaviour as an HDR with a high range of data, we should use THREE.HalfFloatType or THREE.FloatType.
  type: THREE.FloatType,
});

// Since we need to render one texture for each face of a cube, we need to render 6 square textures
// CubeCamera do it directly
const cubeCamera = new THREE.CubeCamera(0.1, 100, cubeRenderTarget);
// To fix that, we are going to use Layers. Layers work like categories and can be set on any object inheriting from Object3D (like a Mesh).
cubeCamera.layers.set(1);

// Scene
const scene = new THREE.Scene();
scene.environment = cubeRenderTarget.texture;

const environmentMap = textureLoader.load(
  "/env_maps/environmentMaps/blockadesLabsSkybox/interior_views_cozy_wood_cabin_with_cauldron_and_p.jpg"
);
environmentMap.mapping = THREE.EquirectangularReflectionMapping;
environmentMap.colorSpace = THREE.SRGBColorSpace;

scene.background = environmentMap;

// set environment map
// scene.background = environmentMap;
// scene.environment = environmentMap;

// Environment properties and tweaks
scene.environmentIntensity = 1;
// scene.backgroundBlurriness = 0;
// scene.backgroundIntensity = 1;

// scene.background = environmentMap;
// scene.environment = environmentMap;

// gui
//   .add(scene, "environmentIntensity")
//   .min(0)
//   .max(10)
//   .step(0.001)
//   .name("Environment Intensity");
// gui
//   .add(scene, "backgroundBlurriness")
//   .min(0)
//   .max(1)
//   .step(0.001)
//   .name("Background Blurriness");
// control the background brightness
// This technique is useful if the environment resolution is quite low or if you want the user to focus on the object in the foreground.
gui
  .add(scene, "backgroundIntensity")
  .min(0)
  .max(10)
  .step(0.001)
  .name("Background Intensity");

// realistic environment, you usually want to keep the floor bellow, which is why we are going to avoid changing other axes than the y.
// scene.backgroundRotation.x = 1;
// scene.environmentRotation.x = 2;
gui
  .add(scene.backgroundRotation, "y")
  .min(0)
  .max(Math.PI * 2)
  .step(0.001)
  .name("backgroundRotationY")
  .name("Background Rotation Y");
gui
  .add(scene.environmentRotation, "y")
  .min(0)
  .max(Math.PI * 2)
  .step(0.001)
  .name("environmentRotationY")
  .name("Environment Rotation Y");

/**
 * Torus Knot
 */
const torusKnot = new THREE.Mesh(
  new THREE.TorusKnotGeometry(1, 0.4, 100, 16),
  new THREE.MeshStandardMaterial({
    // roughness: 0.3,
    roughness: 0,
    metalness: 1,
    color: 0xaaaaaa,
  })
);
torusKnot.position.x = -4;
torusKnot.position.y = 4;
scene.add(torusKnot);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 3);
scene.add(directionalLight);

gltfLoader.load(
  "/env_maps/models/FlightHelmet/glTF/FlightHelmet.gltf",
  (gltf) => {
    gltf.scene.scale.set(10, 10, 10);
    scene.add(gltf.scene);
    // const children = [...gltf.scene.children];
    // for (const child of children) {
    //   scene.add(child);
    // }
  }
);

// Holy donut
const holyDonut = new THREE.Mesh(
  new THREE.TorusGeometry(8, 0.5),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(10, 4, 2) })
);
holyDonut.position.y = 3.5;
holyDonut.layers.enable(1); // holyDonut to be visible for both the default camera and the cubeCamera.
scene.add(holyDonut);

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
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

/**
 * Animate
 */
const clock = new THREE.Clock();
const tick = () => {
  // Time
  const elapsedTime = clock.getElapsedTime();

  // Real time
  if (holyDonut) {
    holyDonut.rotation.x = Math.sin(elapsedTime) * 2;
    cubeCamera.update(renderer, scene);
  }

  // Update controls
  controls.update();

  // Render
  renderer.render(scene, camera);

  // Call tick again on the next frame
  window.requestAnimationFrame(tick);
};

export default tick;
