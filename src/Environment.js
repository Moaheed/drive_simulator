import * as THREE from 'three';
import { BLOCK_SIZE, ROAD_WIDTH } from './constants.js';
import { 
    roadMat, dashMat, sidewalkMat, trunkGeo, trunkMat, leafGeo, leafMat,
    boxGeo, buildingTextures
} from './assets.js';
import { Minion } from './Minion.js';

export class Environment {
    constructor(scene) {
        this.scene = scene;
        this.blocks = {};
        this.buildingMeshes = [];
        this.activePeds = [];
    }

    createCityTree(x, z, group) {
        const scale = 0.5 + Math.random() * 1.5;
        
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.set(x, 10 * scale, z); 
        trunk.scale.set(scale, scale, scale);
        trunk.castShadow = true;
        
        const leaves = new THREE.Mesh(leafGeo, leafMat);
        leaves.position.set(x, 30 * scale, z);
        leaves.scale.set(scale, scale, scale);
        leaves.castShadow = true;
        
        group.add(trunk);
        group.add(leaves);
    }

    generateBlockEntities(bx, bz) {
        const key = `${bx},${bz}`;
        if (this.blocks[key]) return;
        
        const group = new THREE.Group();
        group.position.set(bx, 0, bz);
        
        // Roads (Centered on the block axes)
        const hRoad = new THREE.Mesh(new THREE.PlaneGeometry(BLOCK_SIZE, ROAD_WIDTH), roadMat);
        hRoad.rotation.x = -Math.PI / 2;
        hRoad.position.set(BLOCK_SIZE/2, 1, 0); 
        hRoad.receiveShadow = true;
        group.add(hRoad);
        
        const vRoad = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, BLOCK_SIZE), roadMat);
        vRoad.rotation.x = -Math.PI / 2;
        vRoad.position.set(0, 1, BLOCK_SIZE/2);
        vRoad.receiveShadow = true;
        group.add(vRoad);
        
        // Sidewalks & Details
        const sidewalkWidth = 40;
        const walkOffset = ROAD_WIDTH/2 + sidewalkWidth/2;
        
        // H Sidewalks
        const hw1 = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_SIZE, 5, sidewalkWidth), sidewalkMat);
        hw1.position.set(BLOCK_SIZE/2, 2.5, walkOffset); hw1.receiveShadow = true; group.add(hw1);
        const hw2 = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_SIZE, 5, sidewalkWidth), sidewalkMat);
        hw2.position.set(BLOCK_SIZE/2, 2.5, -walkOffset); hw2.receiveShadow = true; group.add(hw2);

        // V Sidewalks
        const vwLen = BLOCK_SIZE - 2 * (walkOffset + sidewalkWidth/2);
        if (vwLen > 0) {
            const vw1 = new THREE.Mesh(new THREE.BoxGeometry(sidewalkWidth, 5, vwLen), sidewalkMat);
            vw1.position.set(walkOffset, 2.5, BLOCK_SIZE/2); vw1.receiveShadow = true; group.add(vw1);
            const vw2 = new THREE.Mesh(new THREE.BoxGeometry(sidewalkWidth, 5, vwLen), sidewalkMat);
            vw2.position.set(-walkOffset, 2.5, BLOCK_SIZE/2); vw2.receiveShadow = true; group.add(vw2);
        }
        
        // Dashed lines
        for (let i = 0; i < BLOCK_SIZE; i += 120) {
            if (i > ROAD_WIDTH/2 && i < BLOCK_SIZE - ROAD_WIDTH/2) {
                const dashH = new THREE.Mesh(new THREE.PlaneGeometry(50, 6), dashMat);
                dashH.rotation.x = -Math.PI / 2; dashH.position.set(i + 25, 2, 0); group.add(dashH);
                
                const dashV = new THREE.Mesh(new THREE.PlaneGeometry(6, 50), dashMat);
                dashV.rotation.x = -Math.PI / 2; dashV.position.set(0, 2, i + 25); group.add(dashV);
            }
        }

        // City Trees
        const numTrees = 4 + Math.floor(Math.random() * 2); 
        for(let i = 0; i < numTrees; i++) {
            const side = Math.floor(Math.random() * 4);
            const pos = walkOffset + 50 + Math.random() * (BLOCK_SIZE - 2 * walkOffset - 100);
            
            if (side === 0) this.createCityTree(pos, walkOffset, group);
            else if (side === 1) this.createCityTree(pos, -walkOffset, group);
            else if (side === 2) this.createCityTree(walkOffset, pos, group);
            else if (side === 3) this.createCityTree(-walkOffset, pos, group);
        }
        
        // Buildings
        const bSize = 250;
        const padding = 180; 
        const positions = [
            {x: padding + 50, z: padding + 50},
            {x: BLOCK_SIZE - padding - bSize - 50, z: padding + 50},
            {x: padding + 50, z: BLOCK_SIZE - padding - bSize - 50},
            {x: BLOCK_SIZE - padding - bSize - 50, z: BLOCK_SIZE - padding - bSize - 50}
        ];
        
        for (let pos of positions) {
            if (Math.random() < 0.1) continue;
            const height = 300 + Math.random() * 800; 
            const w = bSize + Math.random() * 50 - 25;
            const d = bSize + Math.random() * 50 - 25;
            
            const bTex = buildingTextures[Math.floor(Math.random() * buildingTextures.length)].clone();
            bTex.repeat.set(Math.floor(w / 80), Math.floor(height / 80));
            
            const bMat = new THREE.MeshStandardMaterial({ 
                map: bTex, 
                metalness: 0.8,
                roughness: 0.2 
            });
            
            const bMesh = new THREE.Mesh(boxGeo, bMat);
            bMesh.scale.set(w, height, d);
            bMesh.position.set(pos.x + w/2, height/2, pos.z + d/2);
            bMesh.castShadow = true;
            bMesh.receiveShadow = true;
            bMesh.blockKey = key; 
            this.buildingMeshes.push(bMesh);
            group.add(bMesh);
        }
        
        // Minions! (Less density, spawned near sidewalks)
        for (let i=0; i<2; i++) {
            const px = bx + walkOffset + Math.random() * (BLOCK_SIZE - 2*walkOffset);
            const pz = bz + walkOffset + Math.random() * (BLOCK_SIZE - 2*walkOffset);
            const ped = new Minion(this.scene, px, pz);
            ped.blockKey = key; 
            this.activePeds.push(ped);
        }
        
        this.scene.add(group);
        this.blocks[key] = group;
    }

    manageChunks(car) {
        const radius = 3000;
        const startX = Math.floor((car.x - radius) / BLOCK_SIZE) * BLOCK_SIZE;
        const endX = Math.floor((car.x + radius) / BLOCK_SIZE) * BLOCK_SIZE;
        const startZ = Math.floor((car.z - radius) / BLOCK_SIZE) * BLOCK_SIZE;
        const endZ = Math.floor((car.z + radius) / BLOCK_SIZE) * BLOCK_SIZE;

        for (let x = startX; x <= endX; x += BLOCK_SIZE) {
            for (let z = startZ; z <= endZ; z += BLOCK_SIZE) {
                this.generateBlockEntities(x, z);
            }
        }

        for (let key in this.blocks) {
            const [bx, bz] = key.split(',').map(Number);
            if (bx < startX || bx > endX || bz < startZ || bz > endZ) {
                this.scene.remove(this.blocks[key]);
                delete this.blocks[key];
                
                for (let i = this.activePeds.length - 1; i >= 0; i--) {
                    if (this.activePeds[i].blockKey === key) {
                        this.scene.remove(this.activePeds[i].mesh);
                        this.activePeds.splice(i, 1);
                    }
                }
                
                for (let i = this.buildingMeshes.length - 1; i >= 0; i--) {
                    if (this.buildingMeshes[i].blockKey === key) {
                        this.buildingMeshes.splice(i, 1);
                    }
                }
            }
        }
    }
}
