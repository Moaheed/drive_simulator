import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { isOnRoad, isBuilding } from './constants.js';
import { boxGeo } from './assets.js';

export class Car {
    constructor(scene, x, z, width, length, controlType="KEYS", maxSpeed=10, colorHex=0xff4757) {
        this.scene = scene;
        this.x = x; this.z = z;
        this.width = width; this.length = length;
        this.controlType = controlType;
        
        this.speed = 0; this.acceleration = 1.0;
        this.maxSpeed = maxSpeed; this.friction = 0.04;
        this.angle = 0; this.turnSpeed = 0.04;
        this.crashed = false;

        this.mesh = new THREE.Group();
        
        if (this.controlType === "KEYS") {
            const fallbackGroup = new THREE.Group();
            
            // Dodge Challenger Design (Yellow with black hood scoop)
            const mainColor = 0xf1c40f; 
            const chassisMat = new THREE.MeshStandardMaterial({ color: mainColor, metalness: 0.6, roughness: 0.4 });
            const chassis = new THREE.Mesh(boxGeo, chassisMat);
            chassis.scale.set(width, 16, length);
            chassis.position.set(0, 14, 0);
            chassis.castShadow = true;
            fallbackGroup.add(chassis);

            // Black Hood Scoop
            const hoodMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8, roughness: 0.2 });
            const hood = new THREE.Mesh(boxGeo, hoodMat);
            hood.scale.set(width - 12, 2, length / 3);
            hood.position.set(0, 23, -length/4);
            hood.castShadow = true;
            fallbackGroup.add(hood);

            // Cabin (Boxy windshield/roof)
            const glassMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 1.0, roughness: 0.0, transparent: true, opacity: 0.9 });
            const cabin = new THREE.Mesh(boxGeo, glassMat);
            cabin.scale.set(width - 4, 12, length / 2);
            cabin.position.set(0, 28, 4);
            cabin.castShadow = true;
            fallbackGroup.add(cabin);

            // Grille (Wide black block at front)
            const grilleMat = new THREE.MeshStandardMaterial({ color: 0x050505 });
            const grille = new THREE.Mesh(boxGeo, grilleMat);
            grille.scale.set(width - 2, 8, 4);
            grille.position.set(0, 14, -length/2 - 1);
            fallbackGroup.add(grille);

            // Headlights (Round circles on the grille)
            const headlightGeo = new THREE.CylinderGeometry(2, 2, 2, 16);
            const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const hlL = new THREE.Mesh(headlightGeo, lightMat);
            hlL.rotation.x = Math.PI / 2;
            hlL.position.set(-width/2 + 8, 14, -length/2 - 2);
            fallbackGroup.add(hlL);
            const hlR = hlL.clone();
            hlR.position.set(width/2 - 8, 14, -length/2 - 2);
            fallbackGroup.add(hlR);

            // Tail light strip (Red across back)
            const tailMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
            const tailLight = new THREE.Mesh(boxGeo, tailMat);
            tailLight.scale.set(width - 4, 4, 2);
            tailLight.position.set(0, 16, length/2 + 1);
            fallbackGroup.add(tailLight);
            
            // Wheels
            const wheelGeo = new THREE.CylinderGeometry(8, 8, 6, 16);
            const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
            const rimMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.8, roughness: 0.2 });
            const wheelPositions = [
                { x: -width/2, z: -length/3 },
                { x: width/2, z: -length/3 },
                { x: -width/2, z: length/3 },
                { x: width/2, z: length/3 }
            ];
            for (let pos of wheelPositions) {
                const wheelGrp = new THREE.Group();
                const tire = new THREE.Mesh(wheelGeo, wheelMat);
                tire.rotation.z = Math.PI / 2;
                const rim = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 6.2, 8), rimMat);
                rim.rotation.z = Math.PI / 2;
                wheelGrp.add(tire);
                wheelGrp.add(rim);
                wheelGrp.position.set(pos.x, 8, pos.z);
                fallbackGroup.add(wheelGrp);
            }
            
            this.mesh.add(fallbackGroup);

            // Asynchronously load the massive Lamborghini!
            const mtlLoader = new MTLLoader();
            mtlLoader.setPath('/lamborghini/');
            mtlLoader.load('Avent_sport.mtl', (materials) => {
                materials.preload();
                const objLoader = new OBJLoader();
                objLoader.setMaterials(materials);
                objLoader.setPath('/lamborghini/');
                objLoader.load('Avent_sport.obj', (object) => {
                    const box = new THREE.Box3().setFromObject(object);
                    const size = box.getSize(new THREE.Vector3());
                    
                    // Scale it so the longest dimension is the same as the car's length (80)
                    const maxDim = Math.max(size.x, size.y, size.z);
                    // Upscale the 3D model by 1.5x so it matches the visual size of NPC cars
                    const scaleFactor = (this.length / maxDim) * 1.5;
                    object.scale.setScalar(scaleFactor);
                    
                    // Recompute box after scaling to find proper center
                    box.setFromObject(object);
                    const center = box.getCenter(new THREE.Vector3());
                    object.position.x = -center.x;
                    object.position.y = -box.min.y; // Pin tires to ground
                    object.position.z = -center.z;
                    
                    object.traverse((child) => {
                        if (child.isMesh) {
                            child.castShadow = true;
                            child.receiveShadow = true;
                        }
                    });
                    
                    const wrapper = new THREE.Group();
                    wrapper.add(object);
                    
                    // Depending on the model orientation, we may need to rotate it
                    // Usually cars in OBJs point along X or Z.
                    wrapper.rotation.y = -Math.PI / 2; 

                    this.mesh.remove(fallbackGroup);
                    this.mesh.add(wrapper);
                }, undefined, (error) => {
                    console.error("Failed to load Lamborghini OBJ:", error);
                });
            }, undefined, (error) => {
                console.error("Failed to load Lamborghini MTL:", error);
            });
            
        } else {
            // Realistic Glossy Paint
            const chassisMat = new THREE.MeshStandardMaterial({ 
                color: colorHex, 
                metalness: 0.7, 
                roughness: 0.2 
            });
            const chassis = new THREE.Mesh(boxGeo, chassisMat);
            chassis.scale.set(width, 20, length);
            chassis.position.y = 15;
            chassis.castShadow = true;
            this.mesh.add(chassis);
            
            const roofMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8, roughness: 0.1 });
            const roof = new THREE.Mesh(boxGeo, roofMat);
            roof.scale.set(width - 4, 15, length - 20);
            roof.position.set(0, 30, -5);
            roof.castShadow = true;
            this.mesh.add(roof);

            const glassMat = new THREE.MeshStandardMaterial({ color: 0x0984e3, metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.8 });
            const windshield = new THREE.Mesh(boxGeo, glassMat);
            windshield.scale.set(width - 6, 12, 5);
            windshield.position.set(0, 28, - (length - 20)/2 - 3);
            windshield.rotation.x = Math.PI / 4;
            this.mesh.add(windshield);
            
            // Neon Headlights
            const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const hlL = new THREE.Mesh(boxGeo, lightMat);
            hlL.scale.set(8, 6, 2);
            hlL.position.set(-width/2 + 6, 15, -length/2 - 1);
            this.mesh.add(hlL);
            const hlR = hlL.clone();
            hlR.position.set(width/2 - 6, 15, -length/2 - 1);
            this.mesh.add(hlR);

            const tailMat = new THREE.MeshBasicMaterial({ color: 0xff4757 });
            const tlL = new THREE.Mesh(boxGeo, tailMat);
            tlL.scale.set(8, 6, 2);
            tlL.position.set(-width/2 + 6, 15, length/2 + 1);
            this.mesh.add(tlL);
            const tlR = tlL.clone();
            tlR.position.set(width/2 - 6, 15, length/2 + 1);
            this.mesh.add(tlR);
        }

        this.mesh.position.set(this.x, 0, this.z);
        this.scene.add(this.mesh);
    }

    update(keys) {
        if (this.velocityX === undefined) {
            this.velocityX = 0;
            this.velocityZ = 0;
        }

        const onRoad = isOnRoad(this.x, this.z, 0);
        const currentFriction = onRoad ? this.friction : this.friction * 2.5;

        if (this.crashed) {
            this.speed = 0;
            this.velocityX = 0;
            this.velocityZ = 0;
            return;
        }

        if (this.controlType === "KEYS") {
            let accel = 0;
            if (keys.ArrowUp || keys.w) accel = this.acceleration;
            if (keys.ArrowDown || keys.s) accel = -this.acceleration;

            this.velocityX += Math.sin(this.angle) * accel;
            this.velocityZ -= Math.cos(this.angle) * accel;

            this.velocityX *= (1 - currentFriction);
            this.velocityZ *= (1 - currentFriction);

            const currentSpeed = Math.hypot(this.velocityX, this.velocityZ);

            if (currentSpeed > 0.1) {
                const forwardDot = this.velocityX * Math.sin(this.angle) - this.velocityZ * Math.cos(this.angle);
                const flip = forwardDot >= 0 ? 1 : -1;
                const turnAmount = this.turnSpeed * Math.min(currentSpeed / 5, 1) * flip;
                if (keys.ArrowLeft || keys.a) this.angle -= turnAmount;
                if (keys.ArrowRight || keys.d) this.angle += turnAmount;
            }

            const currentMax = onRoad ? this.maxSpeed : this.maxSpeed * 0.6;
            if (currentSpeed > currentMax) {
                const ratio = currentMax / currentSpeed;
                this.velocityX *= ratio;
                this.velocityZ *= ratio;
            }

            const forwardX = Math.sin(this.angle);
            const forwardZ = -Math.cos(this.angle);
            const dot = this.velocityX * forwardX + this.velocityZ * forwardZ;
            
            const grip = onRoad ? 0.15 : 0.05;
            this.velocityX = this.velocityX * (1 - grip) + forwardX * dot * grip;
            this.velocityZ = this.velocityZ * (1 - grip) + forwardZ * dot * grip;

            this.speed = Math.hypot(this.velocityX, this.velocityZ) * (dot >= 0 ? 1 : -1);

            const nextX = this.x + this.velocityX;
            const nextZ = this.z + this.velocityZ;

            if (!isBuilding(nextX, this.z, 20)) {
                this.x = nextX;
            } else {
                this.velocityX *= -0.5;
            }

            if (!isBuilding(this.x, nextZ, 20)) {
                this.z = nextZ;
            } else {
                this.velocityZ *= -0.5;
            }

        } else {
            // Only bypass the player if they are completely stopped AND very close.
            // No lane-keeping — car drives straight at all other times.
            if (this._playerCar) {
                const px = this._playerCar.x, pz = this._playerCar.z;
                const dx = px - this.x, dz = pz - this.z;
                const distToPlayer = Math.hypot(dx, dz);
                const playerSpeed  = Math.abs(this._playerCar.speed);

                // Only react when player is fully stopped and we are very close
                if (playerSpeed < 0.1 && distToPlayer < 110) {
                    const forwardX = Math.sin(this.angle);
                    const forwardZ = -Math.cos(this.angle);
                    const dotToPlayer = forwardX * dx + forwardZ * dz;

                    if (dotToPlayer > 0) {
                        // Player is ahead of us — nudge sideways to pass
                        const cross    = forwardX * dz - forwardZ * dx;
                        const steerDir = cross > 0 ? -1 : 1;

                        if (distToPlayer < 70) {
                            // Emergency brake + hard steer
                            this.speed = 0;
                            this.angle += steerDir * 0.15;
                        } else {
                            // Slow slightly and gently steer past
                            this.speed = this.maxSpeed * 0.4;
                            this.angle += steerDir * 0.05;
                        }
                    } else {
                        // Already past the player — resume full speed, drive straight
                        this.speed = this.maxSpeed;
                    }
                } else {
                    this.speed = this.maxSpeed;
                }
            } else {
                this.speed = this.maxSpeed;
            }

            const moveX = Math.sin(this.angle) * this.speed;
            const moveZ = -Math.cos(this.angle) * this.speed;

            if (!isBuilding(this.x + moveX, this.z, 20)) this.x += moveX;
            if (!isBuilding(this.x, this.z + moveZ, 20)) this.z += moveZ;
        }

        this.mesh.position.set(this.x, 0, this.z);
        this.mesh.rotation.y = -this.angle;
    }
}
