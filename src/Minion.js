import * as THREE from 'three';
import { isOnRoad } from './constants.js';

export class Minion {
    constructor(scene, x, z) {
        this.scene = scene;
        this.x = x; this.z = z;
        this.radius = 10;
        this.speed = 0.5 + Math.random() * 0.8; // Slower minions
        this.angle = Math.random() * Math.PI * 2;
        this.hit = false;
        
        // Build a 3D Minion!
        this.mesh = new THREE.Group();
        
        // Yellow Body (Cylinder + spheres for top/bottom)
        const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf1c40f, roughness: 0.7 });
        const bodyGeo = new THREE.CylinderGeometry(8, 8, 16, 16);
        const body = new THREE.Mesh(bodyGeo, yellowMat);
        body.position.y = 12;
        body.castShadow = true;
        this.mesh.add(body);
        
        const headGeo = new THREE.SphereGeometry(8, 16, 16);
        const head = new THREE.Mesh(headGeo, yellowMat);
        head.position.y = 20;
        head.castShadow = true;
        this.mesh.add(head);
        
        // Blue Overalls
        const blueMat = new THREE.MeshStandardMaterial({ color: 0x2980b9, roughness: 0.9 });
        const overallGeo = new THREE.CylinderGeometry(8.2, 8.2, 8, 16);
        const overalls = new THREE.Mesh(overallGeo, blueMat);
        overalls.position.y = 8;
        overalls.castShadow = true;
        this.mesh.add(overalls);

        const bottom = new THREE.Mesh(headGeo, blueMat);
        bottom.position.y = 4;
        bottom.castShadow = true;
        this.mesh.add(bottom);
        
        // Eye & Goggle
        const goggleMat = new THREE.MeshStandardMaterial({ color: 0x95a5a6, metalness: 0.5 });
        const goggleGeo = new THREE.CylinderGeometry(4, 4, 2, 16);
        const goggle = new THREE.Mesh(goggleGeo, goggleMat);
        goggle.rotation.x = Math.PI / 2;
        goggle.position.set(0, 18, 7.5);
        this.mesh.add(goggle);

        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const eyeGeo = new THREE.CylinderGeometry(3, 3, 2.2, 16);
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.rotation.x = Math.PI / 2;
        eye.position.set(0, 18, 7.5);
        this.mesh.add(eye);

        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
        const pupilGeo = new THREE.CylinderGeometry(1, 1, 2.4, 16);
        const pupil = new THREE.Mesh(pupilGeo, pupilMat);
        pupil.rotation.x = Math.PI / 2;
        pupil.position.set(0, 18, 7.5);
        this.mesh.add(pupil);
        
        // Goggle Strap
        const strapMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
        const strapGeo = new THREE.CylinderGeometry(8.1, 8.1, 1.5, 16);
        const strap = new THREE.Mesh(strapGeo, strapMat);
        strap.position.set(0, 18, 0);
        this.mesh.add(strap);
        
        this.mesh.position.set(this.x, 0, this.z);
        this.scene.add(this.mesh);

        // Force minion to head towards the road!
        this.findRoadTarget();
    }

    findRoadTarget() {
        // Look for a direction that points towards the nearest road
        let bestAngle = this.angle;
        for (let i = 0; i < Math.PI * 2; i += Math.PI / 4) {
            const testX = this.x + Math.sin(i) * 100;
            const testZ = this.z - Math.cos(i) * 100;
            if (isOnRoad(testX, testZ, 0)) {
                bestAngle = i;
                break;
            }
        }
        this.angle = bestAngle + (Math.random() * 0.5 - 0.25);
        this.velocity = { x: Math.sin(this.angle) * this.speed, z: -Math.cos(this.angle) * this.speed };
    }
    
    update(playerCar) {
        if (this.hit) {
            this.x += this.velocity.x; this.z += this.velocity.z;
            this.velocity.x *= 0.92; this.velocity.z *= 0.92;
            this.mesh.position.set(this.x, 0, this.z);
            this.mesh.rotation.y += 0.1;
            this.mesh.rotation.z += 0.1;
            return;
        }

        // Avoid the player car when it's stationary or slow
        if (playerCar) {
            const distToPlayer = Math.hypot(this.x - playerCar.x, this.z - playerCar.z);
            const playerSpeed = Math.abs(playerCar.speed);
            const avoidRadius = 80;

            if (distToPlayer < avoidRadius && playerSpeed < 0.5) {
                // Steer directly away from the player
                const awayAngle = Math.atan2(this.z - playerCar.z, this.x - playerCar.x);
                // Blend current angle towards the away angle
                this.angle = awayAngle + Math.PI / 2; // walk perpendicular-ish to avoid
                this.velocity = { x: Math.sin(this.angle) * this.speed, z: -Math.cos(this.angle) * this.speed };
            }
        }
        
        // Randomly change direction slightly
        if (Math.random() < 0.02) {
            this.angle += (Math.random() - 0.5) * 0.5;
            this.velocity = { x: Math.sin(this.angle) * this.speed, z: -Math.cos(this.angle) * this.speed };
        }
        
        this.x += this.velocity.x; this.z += this.velocity.z;
        
        // Point mesh in the direction of movement
        this.mesh.rotation.y = this.angle;
        
        this.mesh.position.set(this.x, 0, this.z);
    }
}
