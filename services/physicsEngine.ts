
import { SimulationConfig, Particle } from '../types';

export class PhysicsEngine {
  private particles: Particle[] = [];
  private config: SimulationConfig;
  private width: number;
  private height: number;

  constructor(config: SimulationConfig, width: number, height: number) {
    this.config = config;
    this.width = width;
    this.height = height;
    this.init();
  }

  private init() {
    this.particles = [];
    for (let i = 0; i < this.config.particleCount; i++) {
      const mass = Math.random() * 5 + 2;
      const hue = Math.floor(Math.random() * 40 + 190); // Blue to Cyan range
      this.particles.push({
        id: i,
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        mass: mass,
        radius: Math.sqrt(mass) * 1.5,
        color: `hsla(${hue}, 80%, 60%, 0.8)`
      });
    }
  }

  public setConfig(config: SimulationConfig) {
    this.config = config;
    if (this.particles.length !== config.particleCount) {
      this.init();
    }
  }

  public updateDimensions(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  public reset() {
    this.init();
  }

  public step() {
    if (this.config.paused) return;

    const n = this.particles.length;
    const G = this.config.G;
    const friction = 1 - this.config.friction;
    const elasticity = this.config.collisionElasticity;

    // Force Calculation (O(n^2))
    for (let i = 0; i < n; i++) {
      const p1 = this.particles[i];
      let fx = 0;
      let fy = 0;

      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const p2 = this.particles[j];
        
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const distSq = dx * dx + dy * dy + 100; // Softening factor
        const dist = Math.sqrt(distSq);
        
        // Newton's Universal Law of Gravitation: F = G * (m1 * m2) / r^2
        const force = (G * p1.mass * p2.mass) / distSq;
        
        fx += (force * dx) / dist;
        fy += (force * dy) / dist;
      }

      // Update acceleration (a = F / m)
      p1.vx += fx / p1.mass;
      p1.vy += fy / p1.mass;
    }

    // Apply movement and boundaries
    for (const p of this.particles) {
      p.vx *= friction;
      p.vy *= friction;
      
      p.x += p.vx;
      p.y += p.vy;

      // Bounce boundaries
      if (p.x < p.radius) {
        p.x = p.radius;
        p.vx *= -elasticity;
      } else if (p.x > this.width - p.radius) {
        p.x = this.width - p.radius;
        p.vx *= -elasticity;
      }

      if (p.y < p.radius) {
        p.y = p.radius;
        p.vy *= -elasticity;
      } else if (p.y > this.height - p.radius) {
        p.y = this.height - p.radius;
        p.vy *= -elasticity;
      }
    }
  }

  public applyAttractor(x: number, y: number, strength: number) {
    if (this.config.paused) return;
    for (const p of this.particles) {
      const dx = x - p.x;
      const dy = y - p.y;
      const distSq = dx * dx + dy * dy + 400;
      const dist = Math.sqrt(distSq);
      const force = strength / distSq;
      
      p.vx += (force * dx) / dist;
      p.vy += (force * dy) / dist;
    }
  }

  public getParticles() {
    return this.particles;
  }
}
