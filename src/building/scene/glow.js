import * as THREE from "three";

// A soft round glow, bright in the middle and gone at the edge, to be added over a surface where a lamp would light it.
let texture;
export function glowTexture() {
  if (!texture) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, "rgba(255, 255, 255, 1)");
    fade.addColorStop(0.45, "rgba(255, 255, 255, 0.45)");
    fade.addColorStop(1, "rgba(255, 255, 255, 0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
    texture = new THREE.CanvasTexture(canvas);
  }
  return texture;
}
