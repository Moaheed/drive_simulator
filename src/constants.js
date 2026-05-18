export const BLOCK_SIZE = 1000;
export const ROAD_WIDTH = 240;
export const LANE_OFFSET = 60;

export function isOnRoad(x, z, padding = 0) {
    const localX = (x % BLOCK_SIZE + BLOCK_SIZE) % BLOCK_SIZE;
    const localZ = (z % BLOCK_SIZE + BLOCK_SIZE) % BLOCK_SIZE;
    const distFromX = Math.min(localX, BLOCK_SIZE - localX);
    const distFromZ = Math.min(localZ, BLOCK_SIZE - localZ);
    const maxAllowedDist = ROAD_WIDTH / 2 - padding;
    return distFromX <= maxAllowedDist || distFromZ <= maxAllowedDist;
}

export function isBuilding(x, z, padding = 0) {
    const localX = (x % BLOCK_SIZE + BLOCK_SIZE) % BLOCK_SIZE;
    const localZ = (z % BLOCK_SIZE + BLOCK_SIZE) % BLOCK_SIZE;
    const distFromX = Math.min(localX, BLOCK_SIZE - localX);
    const distFromZ = Math.min(localZ, BLOCK_SIZE - localZ);
    
    // Buildings are located in the corners of the block intersections.
    // Road center is at 0/1000. Road width is 240 (120 dist).
    // Sidewalk is 40 width (160 dist).
    // Trees start around 190. Buildings start around 230.
    const buildingThreshold = 220 - padding;
    return distFromX > buildingThreshold && distFromZ > buildingThreshold;
}
