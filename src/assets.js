import * as THREE from 'three';

// Texture Loader & Sprites
export const textureLoader = new THREE.TextureLoader();

// Generate realistic glass building textures
function createBuildingTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#1e272e'; // Dark glass
    ctx.fillRect(0, 0, 512, 512);
    
    // Window frames
    ctx.strokeStyle = '#576574';
    ctx.lineWidth = 4;
    for(let y = 0; y <= 512; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    }
    for(let x = 0; x <= 512; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    }
    
    // Subtle reflections/blinds
    for(let y = 0; y < 512; y += 32) {
        for(let x = 0; x < 512; x += 32) {
            if (Math.random() > 0.8) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                ctx.fillRect(x + 2, y + 2, 28, Math.random() * 28);
            }
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 16;
    return texture;
}

export const buildingTextures = [createBuildingTexture(), createBuildingTexture(), createBuildingTexture()];

// Generate asphalt noise texture
function createAsphaltTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1e272e';
    ctx.fillRect(0,0,256,256);
    for(let i=0; i<10000; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#2f3640' : '#111';
        ctx.fillRect(Math.random()*256, Math.random()*256, 2, 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.RepeatWrapping;
    return texture;
}
export const asphaltTex = createAsphaltTexture();

// Geometries
export const boxGeo = new THREE.BoxGeometry(1, 1, 1);
export const cylinderGeo = new THREE.CylinderGeometry(1, 1, 1, 16);
export const trunkGeo = new THREE.CylinderGeometry(2, 3, 20, 8);
export const leafGeo = new THREE.ConeGeometry(15, 40, 8);

// Materials
export const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.9, metalness: 0.1 });
export const grassMat = new THREE.MeshLambertMaterial({ color: 0x27ae60 });
export const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
export const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d, roughness: 1.0 });
export const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
export const leafMat = new THREE.MeshLambertMaterial({ color: 0x2d5a27 });
