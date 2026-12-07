// Where each person is right now, in world coordinates, for the camera that follows one of them.
export const positions = new Map();

// How far each chair is pulled out from its table, 0 pushed in to 1 pulled out; the person using it sets it.
export const chairOut = new Map();

// Where each vehicle is right now, so that vehicles keep clear of each other as well as of people.
export const vehiclePositions = new Map();

// How long each vehicle has stood still for someone, by vehicle id; its owner's day is that much later too.
export const vehicleHolds = new Map();
