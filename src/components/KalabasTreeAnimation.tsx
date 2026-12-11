import React, { useEffect, useRef } from 'react';
import { getCachedKalabasTreeSprite, preloadKalabasTreeSprite } from '../utils/spriteLoader';

const DROP_SEQUENCE = [1, 2, 3, 5, 7, 15];

interface FruitParticle {
  id: number;
  originX: number;
  originY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetGroundY: number;
  rot: number;
  vRot: number;
  scale: number;
  detached: boolean;
  detachDelay: number;
  bounces: number;
  settled: boolean;
  opacity: number;
}

interface LeafParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  opacity: number;
}

export const KalabasTreeAnimation: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    void preloadKalabasTreeSprite();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    let stepIdx = 0;
    let roundPhase: 'GROWING' | 'SHAKING' | 'DROPPING' | 'SETTLED' | 'FADING' = 'GROWING';
    let phaseTimer = 0;
    let activeFruits: FruitParticle[] = [];

    // Ambient floating wind leaves drifting across the entire landscape
    const ambientLeaves: LeafParticle[] = Array.from({ length: 16 }, () => ({
      x: Math.random() * viewW,
      y: Math.random() * viewH * 0.7,
      vx: 16 + Math.random() * 22,
      vy: 18 + Math.random() * 26,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 2.4,
      size: 4.5 + Math.random() * 3.5,
      opacity: 0.35 + Math.random() * 0.45,
    }));

    // Dynamic branch attachment sockets relative to centered tree geometry
    const getBranchSockets = (treeCenterX: number, treeBaseY: number, treeH: number, treeW: number) => {
      // Relative offsets based on the actual fruits hanging on pohon_kalabas_974a3a88.jpg
      const rawOffsets = [
        { rx: -0.26, ry: -0.38 }, // Large bottom-left fruit on sprite
        { rx: -0.01, ry: -0.42 }, // Center fruit
        { rx: +0.25, ry: -0.36 }, // Bottom-right fruit
        { rx: +0.22, ry: -0.27 }, // Lower-right fruit
        { rx: +0.39, ry: -0.46 }, // Far-right fruit
        { rx: -0.23, ry: -0.68 }, // Upper-left fruit
        { rx: +0.24, ry: -0.68 }, // Upper-right fruit
        // Additional realistic branch sockets across the lush canopy
        { rx: -0.14, ry: -0.54 },
        { rx: +0.12, ry: -0.52 },
        { rx: -0.32, ry: -0.56 },
        { rx: +0.34, ry: -0.58 },
        { rx: -0.02, ry: -0.74 },
        { rx: -0.16, ry: -0.72 },
        { rx: +0.15, ry: -0.70 },
        { rx: -0.08, ry: -0.32 },
        { rx: +0.09, ry: -0.33 },
        { rx: -0.35, ry: -0.42 },
        { rx: +0.18, ry: -0.48 },
        { rx: -0.18, ry: -0.46 },
        { rx: +0.02, ry: -0.58 },
      ];

      return rawOffsets.map((o) => ({
        x: treeCenterX + o.rx * treeW,
        y: treeBaseY + o.ry * treeH,
      }));
    };

    const startRound = (count: number) => {
      const treeH = Math.min(viewH * 0.62, Math.max(340, viewW * 0.44));
      const treeSprite = getCachedKalabasTreeSprite();
      const treeRatio = treeSprite ? treeSprite.width / treeSprite.height : 0.88;
      const treeW = treeH * treeRatio;
      const treeCenterX = viewW / 2;
      const treeBaseY = viewH * 0.73;

      const sockets = getBranchSockets(treeCenterX, treeBaseY, treeH, treeW);
      const shuffled = [...sockets].sort(() => Math.random() - 0.5);
      const chosen = shuffled.slice(0, count);

      activeFruits = chosen.map((sock, i) => {
        // Spread landing position under the centered canopy
        const spreadOffset = (Math.random() - 0.5) * (treeW * 0.95);
        const landX = treeCenterX + spreadOffset;
        const moundCurve = Math.sin(((landX - viewW / 2) / (viewW * 0.5)) * (Math.PI / 2)) * 12;
        const groundY = viewH * 0.74 + moundCurve + (Math.random() * 12 - 6);

        return {
          id: i,
          originX: sock.x + (Math.random() * 8 - 4),
          originY: sock.y + (Math.random() * 6 - 3),
          x: sock.x,
          y: sock.y,
          vx: (Math.random() - 0.5) * 32,
          vy: 0,
          targetGroundY: groundY,
          rot: (Math.random() - 0.5) * 0.35,
          vRot: (Math.random() - 0.5) * 3.8,
          scale: 0.95 + Math.random() * 0.16,
          detached: false,
          detachDelay: i * 0.11, // Smooth staggered cascade
          bounces: 0,
          settled: false,
          opacity: 1,
        };
      });

      roundPhase = 'SHAKING';
      phaseTimer = 0.75;
    };

    startRound(DROP_SEQUENCE[stepIdx]);

    // Draw Buah Kalabas identical in shape, size, and coloring to the fruits on the tree sprite
    const drawIdenticalKalabasFruit = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      rot: number,
      scale: number,
      alpha: number,
      isGrounded: boolean,
      groundBob: number,
      fruitRadius: number
    ) => {
      c.save();
      c.translate(x, y + (isGrounded ? groundBob : 0));
      c.rotate(rot);
      c.scale(scale, scale);
      c.globalAlpha = Math.max(0, Math.min(1, alpha));

      const r = fruitRadius;

      // 1. In-game forage halo when grounded
      if (isGrounded) {
        const haloRadius = r * 1.85;
        const haloGrad = c.createRadialGradient(0, r * 0.35, 2, 0, r * 0.35, haloRadius);
        haloGrad.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
        haloGrad.addColorStop(0.55, 'rgba(254, 240, 138, 0.18)');
        haloGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        c.fillStyle = haloGrad;
        c.beginPath();
        c.ellipse(0, r * 0.35, haloRadius, haloRadius * 0.48, 0, 0, Math.PI * 2);
        c.fill();
      } else {
        // Soft airborne shadow
        c.fillStyle = 'rgba(0, 0, 0, 0.16)';
        c.beginPath();
        c.ellipse(0, r * 1.15, r * 0.95, r * 0.35, 0, 0, Math.PI * 2);
        c.fill();
      }

      // 2. Woody curved stalk / stem (identical to tree sprite)
      c.strokeStyle = '#5D4037';
      c.lineWidth = Math.max(2.4, r * 0.14);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -r);
      c.quadraticCurveTo(r * 0.15, -r - r * 0.32, r * 0.32, -r - r * 0.52);
      c.stroke();

      // Stem woody highlight
      c.strokeStyle = 'rgba(188, 143, 107, 0.65)';
      c.lineWidth = Math.max(1.1, r * 0.06);
      c.beginPath();
      c.moveTo(r * 0.05, -r);
      c.quadraticCurveTo(r * 0.18, -r - r * 0.3, r * 0.3, -r - r * 0.48);
      c.stroke();

      // Small green calyx / leaf collar where stem meets fruit
      c.fillStyle = '#2D4A22';
      c.beginPath();
      c.ellipse(0, -r + r * 0.05, r * 0.28, r * 0.12, 0, 0, Math.PI * 2);
      c.fill();

      // 3. Large spherical Kalabas fruit body with authentic tree sprite coloring
      // Base radial gradient with warm sun-kissed pale yellow highlight wash
      const fGrad = c.createRadialGradient(
        r * 0.15,
        -r * 0.15,
        r * 0.08,
        0,
        r * 0.08,
        r * 1.08
      );
      fGrad.addColorStop(0, '#E8EFB2'); // Sunlit golden-lime highlight
      fGrad.addColorStop(0.28, '#D1DC8E'); // Pale yellowish wash
      fGrad.addColorStop(0.62, '#859659'); // Natural olive-green body
      fGrad.addColorStop(0.9, '#566637'); // Shaded rim
      fGrad.addColorStop(1, '#3A4522'); // Dark contour edge

      c.fillStyle = fGrad;
      c.beginPath();
      c.ellipse(0, 0, r, r * 1.04, 0, 0, Math.PI * 2);
      c.fill();

      // Crisp organic edge stroke
      c.strokeStyle = '#273016';
      c.lineWidth = Math.max(1.2, r * 0.06);
      c.stroke();

      // 4. Subtle mottled stippling / skin texture characteristic of Kalabas fruit
      c.fillStyle = 'rgba(212, 224, 142, 0.32)';
      c.beginPath();
      c.arc(r * 0.18, -r * 0.18, r * 0.45, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = 'rgba(255, 255, 230, 0.55)';
      c.beginPath();
      c.ellipse(-r * 0.3, -r * 0.28, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2);
      c.fill();

      c.restore();
    };

    const render = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Serene morning sky spanning entire viewport
      const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
      skyGrad.addColorStop(0, '#EBF2E8');
      skyGrad.addColorStop(0.35, '#DFECE0');
      skyGrad.addColorStop(0.65, '#CADCC8');
      skyGrad.addColorStop(1, '#B0CBB0');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Distant mountain ridge
      ctx.fillStyle = 'rgba(132, 168, 134, 0.38)';
      ctx.beginPath();
      ctx.moveTo(0, viewH * 0.65);
      ctx.bezierCurveTo(
        viewW * 0.25,
        viewH * 0.58,
        viewW * 0.75,
        viewH * 0.62,
        viewW,
        viewH * 0.57
      );
      ctx.lineTo(viewW, viewH);
      ctx.lineTo(0, viewH);
      ctx.closePath();
      ctx.fill();

      // Rolling foreground hill meadow spanning full screen
      const groundGrad = ctx.createLinearGradient(0, viewH * 0.68, 0, viewH);
      groundGrad.addColorStop(0, '#53754A');
      groundGrad.addColorStop(0.25, '#45643D');
      groundGrad.addColorStop(0.7, '#334D2E');
      groundGrad.addColorStop(1, '#23361E');
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.moveTo(0, viewH * 0.75);
      ctx.bezierCurveTo(
        viewW * 0.25,
        viewH * 0.71,
        viewW * 0.75,
        viewH * 0.71,
        viewW,
        viewH * 0.75
      );
      ctx.lineTo(viewW, viewH);
      ctx.lineTo(0, viewH);
      ctx.closePath();
      ctx.fill();

      // Tuft grass accents across landscape
      ctx.strokeStyle = '#688F5D';
      ctx.lineWidth = 1.6;
      const grassStep = Math.max(32, viewW / 36);
      for (let gx = 20; gx < viewW; gx += grassStep) {
        const moundCurve = Math.sin(((gx - viewW / 2) / (viewW * 0.5)) * (Math.PI / 2)) * 12;
        const gy = viewH * 0.73 + moundCurve;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 3.5, gy - 7.5);
        ctx.moveTo(gx + 2.5, gy);
        ctx.lineTo(gx + 4.5, gy - 9.5);
        ctx.stroke();
      }

      // Wind sway for tree
      const swayVal = Math.sin(time * 0.0016) * 3.4;

      // 2. Tree geometry & placement at center
      const treeCenterX = viewW / 2;
      const treeBaseY = viewH * 0.73;
      const treeH = Math.min(viewH * 0.62, Math.max(340, viewW * 0.44));

      // Tree shadow on hill
      const shadowW = treeH * 0.38;
      const shGrad = ctx.createRadialGradient(
        treeCenterX + 10,
        treeBaseY,
        8,
        treeCenterX + 10,
        treeBaseY,
        shadowW
      );
      shGrad.addColorStop(0, 'rgba(8, 16, 10, 0.42)');
      shGrad.addColorStop(0.65, 'rgba(8, 16, 10, 0.18)');
      shGrad.addColorStop(1, 'rgba(8, 16, 10, 0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(treeCenterX + 10, treeBaseY, shadowW, shadowW * 0.26, 0.04, 0, Math.PI * 2);
      ctx.fill();

      // 3. Render the authentic in-game Kalabas tree sprite
      const treeSprite = getCachedKalabasTreeSprite();
      if (treeSprite) {
        const treeRatio = treeSprite.width / treeSprite.height;
        const treeW = treeH * treeRatio;

        ctx.save();
        ctx.translate(treeCenterX, treeBaseY);
        ctx.rotate(swayVal * 0.0075);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(treeSprite, -treeW / 2, -treeH, treeW, treeH);
        ctx.restore();
      } else {
        // Fallback loading silhouette
        ctx.save();
        ctx.translate(treeCenterX, treeBaseY);
        ctx.fillStyle = '#5C3A21';
        ctx.fillRect(-12, -treeH * 0.35, 24, treeH * 0.35);
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.ellipse(0, -treeH * 0.65, treeH * 0.32, treeH * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Fruit radius scaled identically to the fruits on the tree sprite
      const fruitRadius = Math.max(18, Math.min(27, treeH * 0.058));
      const groundBob = Math.sin(time * 0.0028) * 1.6;

      // 4. Update and render active fruits of this round
      if (roundPhase === 'SHAKING') {
        phaseTimer -= dt;
        for (const f of activeFruits) {
          const shakeFactor = Math.sin(time * 0.035 + f.id * 1.8) * 3.8;
          f.x = f.originX + shakeFactor;
          f.y = f.originY + Math.abs(shakeFactor) * 0.4;
          f.rot = shakeFactor / 12 + Math.sin(time * 0.01 + f.id) * 0.15;
        }
        if (phaseTimer <= 0) {
          roundPhase = 'DROPPING';
          phaseTimer = 0;
        }
      } else if (roundPhase === 'DROPPING') {
        phaseTimer += dt;
        let allSettled = true;

        for (const f of activeFruits) {
          if (!f.detached) {
            allSettled = false;
            const shakeFactor = Math.sin(time * 0.04 + f.id) * 2;
            f.x = f.originX + shakeFactor;
            f.y = f.originY;
            if (phaseTimer >= f.detachDelay) {
              f.detached = true;
              f.vy = 45 + Math.random() * 35;
              f.vx = (Math.random() - 0.5) * 38;
            }
          } else if (!f.settled) {
            allSettled = false;
            f.vy += 340 * dt;
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            f.rot += f.vRot * dt;

            if (f.y >= f.targetGroundY) {
              f.y = f.targetGroundY;
              f.bounces += 1;
              if (f.bounces <= 2 && Math.abs(f.vy) > 35) {
                f.vy = -f.vy * 0.38;
                f.vx *= 0.65;
                f.vRot *= 0.6;
              } else {
                f.settled = true;
                f.vy = 0;
                f.vx = 0;
                f.vRot = 0;
              }
            }
          }
        }

        if (allSettled) {
          roundPhase = 'SETTLED';
          phaseTimer = 1.35;
        }
      } else if (roundPhase === 'SETTLED') {
        phaseTimer -= dt;
        if (phaseTimer <= 0) {
          roundPhase = 'FADING';
          phaseTimer = 0.85;
        }
      } else if (roundPhase === 'FADING') {
        phaseTimer -= dt;
        const progress = Math.max(0, phaseTimer / 0.85);
        for (const f of activeFruits) {
          f.opacity = progress;
        }
        if (phaseTimer <= 0) {
          stepIdx = (stepIdx + 1) % DROP_SEQUENCE.length;
          startRound(DROP_SEQUENCE[stepIdx]);
        }
      }

      // Draw all fruits
      for (const f of activeFruits) {
        drawIdenticalKalabasFruit(
          ctx,
          f.x,
          f.y,
          f.rot,
          f.scale,
          f.opacity,
          f.settled,
          groundBob,
          fruitRadius
        );
      }

      // 5. Ambient fluttering wind leaves drifting across the landscape
      for (const leaf of ambientLeaves) {
        leaf.x += leaf.vx * dt;
        leaf.y += leaf.vy * dt;
        leaf.rot += leaf.vRot * dt;

        if (leaf.x > viewW + 30 || leaf.y > viewH) {
          leaf.x = Math.random() * (viewW * 0.6);
          leaf.y = Math.random() * (viewH * 0.4);
        }

        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.rot);
        ctx.globalAlpha = leaf.opacity;
        ctx.fillStyle = '#4ADE80';
        ctx.beginPath();
        ctx.ellipse(0, 0, leaf.size * 1.5, leaf.size * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  return (
    <div className="fixed inset-0 w-full h-full pointer-events-none select-none overflow-hidden z-0">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        aria-label="Animasi Pemandangan Bukit Kalabas Layar Penuh"
      />
    </div>
  );
};
