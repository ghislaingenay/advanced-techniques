import * as THREE from "three";
import GUI from "lil-gui";
import RAPIER, { ActiveEvents, ColliderSet } from "@dimforge/rapier3d";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { exp, materialSheen } from "three/tsl";

const hitSound = new Audio("/physics/sounds/hit.mp3");

const playHitSound = () => {
  hitSound.currentTime = 0;
  hitSound.play();
};

const dynamicBodies: { mesh: THREE.Object3D; body: RAPIER.RigidBody }[] = [];
const fixedBodies: { mesh: THREE.Object3D; body: RAPIER.RigidBody }[] = [];
const gui = new GUI();
const canvas = document.querySelector<HTMLCanvasElement>("#webgl");
if (!canvas) {
  throw new Error("Canvas element not found");
}

// Scene
const scene = new THREE.Scene();

/**
 * Physics
 */
const gravity = { x: 0.0, y: -9.81, z: 0.0 };
const world = new RAPIER.World(gravity);

const eventQueue = new RAPIER.EventQueue(true);

const physicsFolder = gui.addFolder("Physics");
physicsFolder.add(gravity, "x").min(-20).max(20).step(0.01);
physicsFolder.add(gravity, "y").min(-20).max(20).step(0.01);
physicsFolder.add(gravity, "z").min(-20).max(20).step(0.01);

/**
 * Utils
 */

const createSphere = (radius: number, position: THREE.Vector3) => {
  // Three JS Mesh
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 32),
    new THREE.MeshStandardMaterial({
      metalness: 0.3,
      roughness: 0.4,
      envMap: environmentMapTexture,
      envMapIntensity: 0.5,
    })
  );
  mesh.castShadow = true;
  mesh.position.copy(position);

  scene.add(mesh);

  const shape = RAPIER.ColliderDesc.ball(radius).setRestitution(0.7).setMass(1);
  const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(position.x, position.y, position.z)
    .setCanSleep(false);
  const body = world.createRigidBody(bodyDesc);

  world.createCollider(shape, body);
  return [mesh, body] as [THREE.Object3D, RAPIER.RigidBody];
};

/**
 * Textures
 */
const textureLoader = new THREE.TextureLoader();
const cubeTextureLoader = new THREE.CubeTextureLoader();

const environmentMapTexture = cubeTextureLoader.load([
  "/physics/textures/environmentMaps/0/px.png",
  "/physics/textures/environmentMaps/0/nx.png",
  "/physics/textures/environmentMaps/0/py.png",
  "/physics/textures/environmentMaps/0/ny.png",
  "/physics/textures/environmentMaps/0/pz.png",
  "/physics/textures/environmentMaps/0/nz.png",
]);

/**
 * Test sphere
 */
const sphere = new THREE.Mesh(
  new THREE.SphereGeometry(0.5, 32, 32),
  new THREE.MeshStandardMaterial({
    metalness: 0.3,
    roughness: 0.4,
    envMap: environmentMapTexture,
    envMapIntensity: 0.5,
  })
);
sphere.castShadow = true;
sphere.position.y = 2;

// use collider radius 0.5 to match Three.SphereGeometry(0.5,...)
const sphereBody = world.createRigidBody(
  RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 2, 0).setCanSleep(false)
);
const sphereShape = RAPIER.ColliderDesc.ball(0.5).setMass(1).setRestitution(1);
sphereShape.setActiveEvents(ActiveEvents["COLLISION_EVENTS"]);
sphereShape.setActiveCollisionTypes(RAPIER.ActiveCollisionTypes.DEFAULT);

sphereShape
  .setFriction(0.3)
  .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min);

// Applies a persistent force => Continuous push—eg, wind, motor thrust
sphereBody.resetForces(true);
sphereBody.addForce(new RAPIER.Vector3(20, 0, 0), true);
world.createCollider(sphereShape, sphereBody);
scene.add(sphere);
dynamicBodies.push({ mesh: sphere, body: sphereBody });

/**
 * Box
 */

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const boxMaterial = new THREE.MeshStandardMaterial({
  metalness: 0.3,
  roughness: 0.4,
  envMap: environmentMapTexture,
  envMapIntensity: 0.5,
});

const box = new THREE.Mesh(boxGeometry, boxMaterial);

const cuboidShape = RAPIER.ColliderDesc.cuboid(0.5, 0.5, 0.5)
  .setMass(10)
  .setRestitution(0.7);
const boxBody = world.createRigidBody(
  RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 1, 0).setCanSleep(false)
);
cuboidShape.setActiveEvents(ActiveEvents["COLLISION_EVENTS"]);
cuboidShape.setActiveCollisionTypes(RAPIER.ActiveCollisionTypes.DEFAULT);

world.createCollider(cuboidShape, boxBody);
scene.add(box);
dynamicBodies.push({ mesh: box, body: boxBody });
/**
 * Floor
 */
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(10, 10),
  new THREE.MeshStandardMaterial({
    color: "#777777",
    metalness: 0.3,
    roughness: 0.4,
    envMap: environmentMapTexture,
    envMapIntensity: 0.5,
  })
);
floor.receiveShadow = true;
floor.rotation.x = -Math.PI * 0.5;
scene.add(floor);

const floorBody = world.createRigidBody(
  RAPIER.RigidBodyDesc.fixed().setTranslation(0, 0, 0)
);

const planeVector = new RAPIER.Vector3(0, 1, 0); // normal pointing up -> horizontal floor
const baseFloorShape = new RAPIER.HalfSpace(planeVector);
const floorShape = new RAPIER.ColliderDesc(baseFloorShape);
floorShape.setActiveEvents(ActiveEvents["NONE"]);
floorShape.setActiveCollisionTypes(RAPIER.ActiveCollisionTypes.DYNAMIC_FIXED);

floorShape.setMass(0);

floorShape.setRestitution(0);
// floorShape.setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min);

world.createCollider(floorShape, floorBody);
fixedBodies.push({ mesh: floor, body: floorBody });

/**
 * Lights
 */
const ambientLight = new THREE.AmbientLight(0xffffff, 2.1);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.set(1024, 1024);
directionalLight.shadow.camera.far = 15;
directionalLight.shadow.camera.left = -7;
directionalLight.shadow.camera.top = 7;
directionalLight.shadow.camera.right = 7;
directionalLight.shadow.camera.bottom = -7;
directionalLight.position.set(5, 5, 5);
scene.add(directionalLight);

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
camera.position.set(-3, 3, 3);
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
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

/**
 * Animate
 */
const clock = new THREE.Clock();
let oldElapsedTime = 0;

const colliderSet = new ColliderSet();
const tick = () => {
  const elapsedTime = clock.getElapsedTime();
  const deltaTime = elapsedTime - oldElapsedTime;
  oldElapsedTime = elapsedTime;

  sphereBody.addForce(new RAPIER.Vector3(-0.25, 0, 0), true);

  // Update controls
  controls.update();

  // world.timestep = deltaTime;
  world.step(eventQueue);

  for (const { mesh, body } of dynamicBodies) {
    const position = body.translation();
    const rotation = body.rotation();
    mesh.position.set(position.x, position.y, position.z);
    mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  }

  eventQueue.drainCollisionEvents((handle1, handle2, started) => {
    if (started) {
      const [bodyOne, bodyTwo] = [
        colliderSet.get(handle1),
        colliderSet.get(handle2),
      ];
      if (!bodyOne || !bodyTwo) return;
      playHitSound();

      // const velocity1 = bodyOne.linvel();
      // const velocity2 = bodyTwo
    }
  });

  // Render
  renderer.render(scene, camera);

  // Call tick again on the next frame
  window.requestAnimationFrame(tick);
};

export default tick;
