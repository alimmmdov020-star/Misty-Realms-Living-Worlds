/**
 * diceFx.ts — GPU-friendly particle pool + crackle bolts used for impact sparks,
 * rising star embers, smoke puffs and the crimson / violet arcane crackle.
 * Plain three.js classes (no React) so they can be driven from useFrame without allocations.
 */
import * as THREE from 'three';
import { createParticleUniforms, particleFragment, particleVertex, type ParticleUniforms } from './diceShaders';
import { mulberry32 } from './diceMath';

export interface ParticleSpawn {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  size: number;
  sizeEnd: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  /** Downward acceleration (negative floats up). */
  gravity: number;
  drag: number;
}

export interface ParticlePoolOptions {
  capacity: number;
  blending: THREE.Blending;
  star?: boolean;
  soft?: boolean;
}

export class ParticlePool {
  readonly points: THREE.Points;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly uniforms: ParticleUniforms;
  private readonly capacity: number;

  private readonly pos: Float32Array;
  private readonly col: Float32Array;
  private readonly size: Float32Array;
  private readonly alpha: Float32Array;
  private readonly vel: Float32Array;
  private readonly age: Float32Array;
  private readonly life: Float32Array;
  private readonly grav: Float32Array;
  private readonly drag: Float32Array;
  private readonly size0: Float32Array;
  private readonly size1: Float32Array;
  private readonly alpha0: Float32Array;
  private cursor = 0;

  constructor(opts: ParticlePoolOptions) {
    const n = opts.capacity;
    this.capacity = n;
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.size = new Float32Array(n);
    this.alpha = new Float32Array(n);
    this.vel = new Float32Array(n * 3);
    this.age = new Float32Array(n).fill(1);
    this.life = new Float32Array(n).fill(1);
    this.grav = new Float32Array(n);
    this.drag = new Float32Array(n);
    this.size0 = new Float32Array(n);
    this.size1 = new Float32Array(n);
    this.alpha0 = new Float32Array(n);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));

    this.uniforms = createParticleUniforms(Boolean(opts.star), Boolean(opts.soft));
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      transparent: true,
      depthWrite: false,
      blending: opts.blending,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 20;
  }

  setViewScale(pixelsPerUnitAtOne: number): void {
    this.uniforms.uScale.value = pixelsPerUnitAtOne;
  }

  emit(s: ParticleSpawn): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.capacity;
    this.pos[i * 3] = s.x;
    this.pos[i * 3 + 1] = s.y;
    this.pos[i * 3 + 2] = s.z;
    this.vel[i * 3] = s.vx;
    this.vel[i * 3 + 1] = s.vy;
    this.vel[i * 3 + 2] = s.vz;
    this.col[i * 3] = s.r;
    this.col[i * 3 + 1] = s.g;
    this.col[i * 3 + 2] = s.b;
    this.age[i] = 0;
    this.life[i] = s.life;
    this.size0[i] = s.size;
    this.size1[i] = s.sizeEnd;
    this.alpha0[i] = s.alpha;
    this.grav[i] = s.gravity;
    this.drag[i] = s.drag;
    this.size[i] = s.size;
    this.alpha[i] = s.alpha;
  }

  update(dt: number, tableY: number): void {
    for (let i = 0; i < this.capacity; i++) {
      if (this.age[i] >= this.life[i]) {
        this.alpha[i] = 0;
        this.size[i] = 0;
        continue;
      }
      this.age[i] += dt;
      const t = Math.min(this.age[i] / this.life[i], 1);
      const damp = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i * 3] *= damp;
      this.vel[i * 3 + 1] = (this.vel[i * 3 + 1] - this.grav[i] * dt) * damp;
      this.vel[i * 3 + 2] *= damp;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      // sparks bounce a little on the oak
      if (this.grav[i] > 0 && this.pos[i * 3 + 1] < tableY + 0.001 && this.vel[i * 3 + 1] < 0) {
        this.pos[i * 3 + 1] = tableY + 0.001;
        this.vel[i * 3 + 1] *= -0.35;
      }
      this.size[i] = this.size0[i] + (this.size1[i] - this.size0[i]) * t;
      const fadeIn = Math.min(1, t * 12);
      this.alpha[i] = this.alpha0[i] * (1 - t) * (1 - t) * fadeIn;
    }
    (this.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.getAttribute('aSize') as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.getAttribute('aAlpha') as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.getAttribute('aColor') as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

/* -------------------------------------------------------------------------- */
/* Crackle bolts                                                               */
/* -------------------------------------------------------------------------- */

export class CrackleBolts {
  readonly lines: THREE.LineSegments;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.LineBasicMaterial;
  private readonly positions: Float32Array;
  private readonly bolts: number;
  private readonly segments: number;
  private seedCounter = 1;

  constructor(color: THREE.ColorRepresentation, bolts = 8, segments = 9) {
    this.bolts = bolts;
    this.segments = segments;
    this.positions = new Float32Array(bolts * segments * 2 * 3);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    this.material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.lines = new THREE.LineSegments(this.geometry, this.material);
    this.lines.frustumCulled = false;
    this.lines.visible = false;
    this.lines.renderOrder = 21;
  }

  setColor(color: THREE.ColorRepresentation): void {
    this.material.color.set(color);
  }

  setOpacity(o: number): void {
    this.material.opacity = o;
    this.lines.visible = o > 0.01;
  }

  /** Regenerates jagged bolts radiating around `centre` (call at ~25 Hz). */
  regenerate(cx: number, cy: number, cz: number, radius: number): void {
    const rand = mulberry32(this.seedCounter++ * 2654435761);
    let o = 0;
    for (let b = 0; b < this.bolts; b++) {
      // start on a sphere shell and drift outward / downward to the table
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(rand() * 1.4 - 0.5);
      let x = cx + Math.sin(ph) * Math.cos(th) * radius * 0.6;
      let y = cy + Math.cos(ph) * radius * 0.6;
      let z = cz + Math.sin(ph) * Math.sin(th) * radius * 0.6;
      const dx = Math.sin(ph) * Math.cos(th);
      const dy = Math.cos(ph) * 0.6 - 0.15;
      const dz = Math.sin(ph) * Math.sin(th);
      const step = (radius * (1.2 + rand() * 1.4)) / this.segments;
      for (let s = 0; s < this.segments; s++) {
        const nx = x + dx * step + (rand() - 0.5) * step * 1.1;
        const ny = y + dy * step + (rand() - 0.5) * step * 1.1;
        const nz = z + dz * step + (rand() - 0.5) * step * 1.1;
        this.positions[o++] = x;
        this.positions[o++] = y;
        this.positions[o++] = z;
        this.positions[o++] = nx;
        this.positions[o++] = ny;
        this.positions[o++] = nz;
        x = nx;
        y = ny;
        z = nz;
      }
    }
    (this.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
