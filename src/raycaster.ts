import * as THREE from "three";
import GUI from "lil-gui";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DRACOLoader, GLTFLoader } from "three/examples/jsm/Addons.js";
const gui = new GUI();
gui.hide();
const canvas = document.querySelector<HTMLCanvasElement>("#webgl");
if (!canvas) {
  throw new Error("Canvas element not found");
}

// Scene
const scene = new THREE.Scene();

const ambientLight = new THREE.AmbientLight("#ffffff", 0.9);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight("#ffffff", 2.1);
directionalLight.position.set(1, 1, 1);
scene.add(directionalLight);

let model: THREE.Group<THREE.Object3DEventMap>;
const gltfLoader = new GLTFLoader();
gltfLoader.load("/models/Duck/glTF/Duck.gltf", (gltf) => {
  model = gltf.scene;
  model.position.y = -1.2;
  scene.add(model);
});

/**
 * Objects
 */
const object1 = new THREE.Mesh(
  new THREE.SphereGeometry(0.5, 16, 16),
  new THREE.MeshBasicMaterial({ color: "#ff0000" })
);
object1.position.x = -2;

const object2 = new THREE.Mesh(
  new THREE.SphereGeometry(0.5, 16, 16),
  new THREE.MeshBasicMaterial({ color: "#ff0000" })
);

const object3 = new THREE.Mesh(
  new THREE.SphereGeometry(0.5, 16, 16),
  new THREE.MeshBasicMaterial({ color: "#ff0000" })
);
object3.position.x = 2;

scene.add(object1, object2, object3);

object1.updateMatrixWorld(); // Update the object's world matrix
object2.updateMatrixWorld();
object3.updateMatrixWorld();

/**
 * Raycaster
 *
 * cast a virtual "ray" from a point in a specific direction and detect which objects in the scene intersect with that ray
 */
const rayCaster = new THREE.Raycaster();
const rayOrigin = new THREE.Vector3(-3, 0, 0);
const rayDirection = new THREE.Vector3(10, 0, 0);
rayDirection.normalize(); // Direction needs to be normalized
rayCaster.set(rayOrigin, rayDirection);

const intersects = rayCaster.intersectObjects([object1, object2, object3]);
// Each item of that returned array contains much useful information:

// distance: the distance between the origin of the ray and the collision point.
// face: what face of the geometry was hit by the ray.
// faceIndex: the index of that face.
// object: what object is concerned by the collision.
// point: a Vector3 of the exact position in 3D space of the collision.
// uv: the UV coordinates in that geometry.
console.log(intersects);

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
camera.position.z = 3;
scene.add(camera);

// Controls
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

function setMaterialColor(
  material: THREE.Material | THREE.Material[] | undefined,
  color: THREE.ColorRepresentation
) {
  if (!material) return;
  const materials = Array.isArray(material) ? material : [material];
  for (const mat of materials) {
    // check at runtime that material has a color property with a set method
    if (
      "color" in mat &&
      (mat as any).color &&
      typeof (mat as any).color.set === "function"
    ) {
      (mat as any).color.set(color);
    }
  }
}
/**
 * Animate
 */
const clock = new THREE.Clock();

const mouse = new THREE.Vector2();
window.addEventListener("mousemove", (event) => {
  // Update the raycaster with the mouse position
  mouse.x = (event.clientX / sizes.width) * 2 - 1;
  mouse.y = -(event.clientY / sizes.height) * 2 + 1;
});

window.addEventListener("click", () => {
  if (currentIntersect) {
    console.log("click on", currentIntersect);
    switch (currentIntersect) {
      case object1:
        console.log("clicked on object 1");
        break;
      case object2:
        console.log("clicked on object 2");
        break;
      case object3:
        console.log("clicked on object 3");
        break;
    }
  }
});

let currentIntersect: THREE.Mesh | null = null;
const tick = () => {
  const elapsedTime = clock.getElapsedTime();

  // Animate objects
  object1.position.y = Math.sin(elapsedTime * 0.3) * 1.5;
  object2.position.y = Math.sin(elapsedTime * 0.8) * 1.5;
  object3.position.y = Math.sin(elapsedTime * 1.4) * 1.5;

  // Cast a ray
  rayCaster.setFromCamera(mouse, camera);
  // Cast a ray
  // const rayOrigin = new THREE.Vector3(-3, 0, 0);
  // const rayDirection = new THREE.Vector3(1, 0, 0);
  // rayDirection.normalize();

  // rayCaster.set(rayOrigin, rayDirection);

  const objectsToTest = [object1, object2, object3];
  const intersects = rayCaster.intersectObjects(objectsToTest);

  for (const object of objectsToTest) {
    object.material.color.set("#ff0000");
  }
  for (const intersect of intersects) {
    const obj = intersect.object;
    if ((obj as THREE.Mesh).isMesh) {
      setMaterialColor((obj as THREE.Mesh).material, "#0000ff");
    }
  }

  if (intersects.length) {
    if (currentIntersect === null) {
      console.log("mouse enter");
    }
    currentIntersect = intersects[0].object as THREE.Mesh;
  } else {
    if (currentIntersect !== null) {
      console.log("mouse leave");
    }
    currentIntersect = null;
  }

  if (model) {
    const modelIntesect = rayCaster.intersectObject(model);
    console.log(modelIntesect);
  }
  // Update controls
  controls.update();

  // Render
  renderer.render(scene, camera);

  // Call tick again on the next frame
  window.requestAnimationFrame(tick);
};

export default tick;
