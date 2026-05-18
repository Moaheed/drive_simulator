import * as THREE from 'three';
import { BLOCK_SIZE, LANE_OFFSET, isOnRoad } from './constants.js';
import { grassMat } from './assets.js';
import { Car } from './Car.js';
import { Environment } from './Environment.js';
import { GameManager } from './GameManager.js';

// ── Setup ─────────────────────────────────────────────────────────────────────
const container = document.getElementById('game-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); 
scene.fog = new THREE.FogExp2(0x87CEEB, 0.00015); 

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 8000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const raycaster = new THREE.Raycaster();
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6); 
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfff5b6, 1.2); 
dirLight.position.set(1000, 2000, 1000); 
dirLight.castShadow = true;
dirLight.shadow.camera.top = 2000;
dirLight.shadow.camera.bottom = -2000;
dirLight.shadow.camera.left = -2000;
dirLight.shadow.camera.right = 2000;
dirLight.shadow.camera.near = 100;
dirLight.shadow.camera.far = 5000;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
scene.add(dirLight);

const groundGeo = new THREE.PlaneGeometry(100000, 100000);
const ground = new THREE.Mesh(groundGeo, grassMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ── Inputs ────────────────────────────────────────────────────────────────────
const keys = { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false, w: false, a: false, s: false, d: false };
window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = true;
    if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = true;
});
window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = false;
    if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false;
});

// ── Game Entities ─────────────────────────────────────────────────────────────
const env = new Environment(scene);
const gameManager = new GameManager();
let car = new Car(scene, 0, 0, 40, 80, "KEYS", 18, 0x0984e3);

const traffic = [];
const trafficColors = [0x3498db, 0x9b59b6, 0xf1c40f, 0xe67e22, 0x1abc9c, 0xecf0f1];

// ── Game State ────────────────────────────────────────────────────────────────
// 'MENU' | 'PLAYING'
let gameState = 'MENU';

function spawnTraffic() {
    if (traffic.length >= 15) return;
    const gridX = Math.round(car.x / BLOCK_SIZE) * BLOCK_SIZE;
    const gridZ = Math.round(car.z / BLOCK_SIZE) * BLOCK_SIZE;
    const isVertical = Math.random() > 0.5;
    const direction = Math.random() > 0.5 ? 1 : -1;
    let spawnX, spawnZ, angle;
    const spawnDist = 4000; 
    
    // Pakistan is left-hand traffic: drive on LEFT side of road.
    // Left of travel direction for each case:
    //   Southbound (angle=PI, +Z): left = +X  → offset +LANE_OFFSET
    //   Northbound (angle=0,  -Z): left = -X  → offset -LANE_OFFSET
    //   Eastbound  (angle=PI/2, +X): left = -Z → offset -LANE_OFFSET
    //   Westbound  (angle=-PI/2,-X): left = +Z → offset +LANE_OFFSET
    if (isVertical) {
        const roadX = gridX + (Math.floor(Math.random() * 3) - 1) * BLOCK_SIZE;
        angle  = direction === 1 ? Math.PI : 0;
        spawnX = roadX + LANE_OFFSET * (direction === 1 ? 1 : -1); // LEFT-hand
        spawnZ = car.z - spawnDist * direction;
    } else {
        const roadZ = gridZ + (Math.floor(Math.random() * 3) - 1) * BLOCK_SIZE;
        angle  = direction === 1 ? Math.PI/2 : -Math.PI/2;
        spawnZ = roadZ + LANE_OFFSET * (direction === 1 ? -1 : 1); // LEFT-hand
        spawnX = car.x - spawnDist * direction;
    }
    
    const color = trafficColors[Math.floor(Math.random() * trafficColors.length)];
    const speed = 2 + Math.random() * 3; 
    const tCar = new Car(scene, spawnX, spawnZ, 40, 80, "NPC", speed, color);
    tCar.angle = angle;
    tCar._playerCar = car;                    // avoidance reference
    tCar._homeLane  = { x: spawnX, z: spawnZ }; // lane-keeping anchor
    traffic.push(tCar);
}

function resetGame() {
    // Reset car position
    car.x = 0; car.z = 0;
    car.speed = 0;
    car.velocityX = 0; car.velocityZ = 0;
    car.angle = 0;
    car.crashed = false;
    car.mesh.position.set(0, 0, 0);
    car.mesh.rotation.y = 0;

    // Remove all traffic
    for (const t of traffic) scene.remove(t.mesh);
    traffic.length = 0;

    // Reset minion hits
    for (const p of env.activePeds) p.hit = false;

    gameManager.resetGame();
    gameState = 'PLAYING';
}

// ── Menu Button ───────────────────────────────────────────────────────────────
document.getElementById('menu-btn').addEventListener('click', () => {
    document.getElementById('main-menu').style.display = 'none';
    resetGame();
});

// Show start menu on load
gameManager.showStartMenu();

// ── Main Loop ─────────────────────────────────────────────────────────────────
function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);

    // Always update the environment chunks so the world is visible even in menu
    env.manageChunks(car);

    if (gameState !== 'PLAYING') return;

    gameManager.tick();
    car.update(keys);
    gameManager.updateScore(car.speed);
    gameManager.updateSpeedElement(car);

    // Off-road penalty
    if (!isOnRoad(car.x, car.z, 0)) {
        gameManager.triggerOffRoadPenalty();
    }

    // Lighting follows car 
    dirLight.position.set(car.x + 1000, 2000, car.z + 1000);
    dirLight.target.position.set(car.x, 0, car.z);
    dirLight.target.updateMatrixWorld();

    // Traffic Update
    if (Math.random() < 0.05) spawnTraffic();
    for (let i = traffic.length - 1; i >= 0; i--) {
        const t = traffic[i];
        t.update(keys);
        if (Math.hypot(car.x - t.x, car.z - t.z) > 5000) {
            scene.remove(t.mesh);
            traffic.splice(i, 1);
        }
    }
    
    // Car-Car Collisions (only triggers crash menu)
    const threshold = 60; 
    for (let i = 0; i < traffic.length; i++) {
        const t = traffic[i];
        const dist = Math.hypot(car.x - t.x, car.z - t.z);
        if (dist < threshold && !car.crashed && !gameManager.isCrashed) {
            car.crashed = true;
            t.crashed = true;
            gameManager.triggerCrash();
        }
    }

    // Pedestrian (Minion) Update & Collisions
    for (let i = env.activePeds.length - 1; i >= 0; i--) {
        const p = env.activePeds[i];
        p.update(car); // pass player car for avoidance
        if (!p.hit) {
            const dist = Math.hypot(car.x - p.x, car.z - p.z);
            if (dist < 40) {
                p.hit = true;
                // Fling minion away
                const angle = Math.atan2(p.z - car.z, p.x - car.x);
                p.velocity = { x: Math.cos(angle) * 15, z: Math.sin(angle) * 15 };
                
                // Turn the 3D Minion red when hit
                p.mesh.traverse((child) => {
                    if (child.isMesh) {
                        child.material = child.material.clone();
                        child.material.color.setHex(0xc0392b);
                    }
                });
                
                // Penalty — car does NOT stop
                gameManager.triggerMinionCrash();
            }
        }
    }

    // 3D Chase Camera
    const camDist = 250;
    const camHeight = 120;
    const idealCamX = car.x - Math.sin(car.angle) * camDist;
    const idealCamZ = car.z + Math.cos(car.angle) * camDist;
    const idealCamY = camHeight;

    const carPos = new THREE.Vector3(car.x, 20, car.z);
    const idealPos = new THREE.Vector3(idealCamX, idealCamY, idealCamZ);
    const rayDir = new THREE.Vector3().subVectors(idealPos, carPos);
    const rayDist = rayDir.length();
    rayDir.normalize();
    
    raycaster.set(carPos, rayDir);
    const intersects = raycaster.intersectObjects(env.buildingMeshes);
    
    let targetPos = idealPos;
    if (intersects.length > 0 && intersects[0].distance < rayDist) {
        targetPos = intersects[0].point;
        targetPos.sub(rayDir.clone().multiplyScalar(10)); 
    }
    
    camera.position.x += (targetPos.x - camera.position.x) * 0.1;
    camera.position.z += (targetPos.z - camera.position.z) * 0.1;
    camera.position.y += (targetPos.y - camera.position.y) * 0.1;
    
    const lookTargetX = car.x + Math.sin(car.angle) * 100;
    const lookTargetZ = car.z - Math.cos(car.angle) * 100;
    camera.lookAt(lookTargetX, 10, lookTargetZ);
}

animate();
