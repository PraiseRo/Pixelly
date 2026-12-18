import type { Collectible, Obstacle, RunnerSkin } from './types';

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

const glowCache = new Map<string, HTMLCanvasElement>();
let glowEnabled = true;

export function setGlowEnabled(enabled: boolean): void {
  glowEnabled = enabled;
}

function getGlowCanvas(r: number, g: number, b: number): HTMLCanvasElement {
  const qr = Math.min(255, Math.round(r / 8) * 8);
  const qg = Math.min(255, Math.round(g / 8) * 8);
  const qb = Math.min(255, Math.round(b / 8) * 8);
  const key = `${qr},${qg},${qb}`;
  const cached = glowCache.get(key);
  if (cached) return cached;
  if (glowCache.size > 64) {
    const oldest = glowCache.keys().next().value;
    if (oldest !== undefined) glowCache.delete(oldest);
  }

  const size = 64;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (gctx) {
    const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grad.addColorStop(0.45, `rgba(${r},${g},${b},0.42)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
  }
  glowCache.set(key, c);
  return c;
}

export function drawAdditiveGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  r: number,
  g: number,
  b: number,
  alpha: number
): void {
  if (!glowEnabled || alpha <= 0.01 || radius <= 0.5) return;
  const sprite = getGlowCanvas(r, g, b);
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * Math.min(1, alpha);
  const d = radius * 2;
  ctx.drawImage(sprite, Math.round(x - radius), Math.round(y - radius), d, d);
  ctx.globalAlpha = prevAlpha;
}

export interface RunnerPose {
  x: number;
  y: number; // bottom-center of runner feet
  vy: number;
  grounded: boolean;
  sliding: boolean;
  dashing: boolean;
  runTime: number;
  doubleJumping: boolean;
  hurtFlash: boolean;
  hasShield: boolean;
  magnetActive: boolean;
  scaleX: number;
  scaleY: number;
  time: number;
  rimColor: string;
  burrowed?: boolean;
  sandShieldActive?: boolean;
}

export function drawScarfTrail(
  ctx: CanvasRenderingContext2D,
  points: { x: number; y: number }[],
  secondaryPoints: { x: number; y: number }[],
  skin: RunnerSkin,
  dashing: boolean
): void {
  const drawRibbon = (
    pts: { x: number; y: number }[],
    main: string,
    dark: string,
    thickBase: number
  ) => {
    if (pts.length < 2) return;
    // Deep ink silhouette
    for (let i = pts.length - 1; i >= 1; i--) {
      const a = pts[i - 1];
      const b = pts[i];
      const t = Math.max(1, Math.round(thickBase - i * 0.45));
      ctx.strokeStyle = '#120b12';
      ctx.lineWidth = t + 2;
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(Math.round(a.x), Math.round(a.y));
      ctx.lineTo(Math.round(b.x), Math.round(b.y));
      ctx.stroke();
    }
    // Layered scarf fabric + bright rim highlight
    for (let i = pts.length - 1; i >= 1; i--) {
      const a = pts[i - 1];
      const b = pts[i];
      const t = Math.max(1, Math.round(thickBase - i * 0.45));
      ctx.strokeStyle = i >= pts.length - 2 ? dark : main;
      ctx.lineWidth = t;
      ctx.beginPath();
      ctx.moveTo(Math.round(a.x), Math.round(a.y));
      ctx.lineTo(Math.round(b.x), Math.round(b.y));
      ctx.stroke();

      // Sun/dash highlight thread on top edge
      if (i <= 4) {
        ctx.strokeStyle = dashing ? '#fff8d6' : 'rgba(255, 232, 184, 0.52)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(a.x), Math.round(a.y - t * 0.45));
        ctx.lineTo(Math.round(b.x), Math.round(b.y - t * 0.45));
        ctx.stroke();
      }
    }
  };

  drawRibbon(secondaryPoints, skin.scarfDark, '#4a1214', 2.6);
  drawRibbon(points, skin.scarfMain, skin.scarfDark, 4.4);
}

export function drawRunner(
  ctx: CanvasRenderingContext2D,
  pose: RunnerPose,
  skin: RunnerSkin
): void {
  const ox = Math.round(pose.x);
  const oy = Math.round(pose.y);
  const ink = '#140c14';

  // Grounded luminous dash wind cone behind & around runner
  if (pose.dashing) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, ox + 2, oy - 14, 30, 255, 200, 88, 0.34);
    ctx.fillStyle = 'rgba(255, 238, 173, 0.72)';
    ctx.fillRect(ox - 20, oy - 24, 32, 2);
    ctx.fillRect(ox - 28, oy - 14, 42, 3);
    ctx.fillRect(ox - 16, oy - 5, 28, 2);
    // Razor crescent arc leading the dash
    ctx.strokeStyle = '#fff5c2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox + 2, oy - 13, 14, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  // Magnet field pulsing arcs
  if (pose.magnetActive) {
    const r = 16 + Math.sin(pose.time * 9) * 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 214, 102, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ox, oy - 14, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Hurt white flash
  if (pose.hurtFlash && Math.floor(pose.time * 24) % 2 === 0) {
    const h = pose.sliding ? 13 : 27;
    px(ctx, ox - 8, oy - h, pose.sliding ? 22 : 16, h, '#fff7e6');
    return;
  }

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(pose.scaleX, pose.scaleY);

  if (pose.sliding) {
    // Low aggressive Dead Cells power-slide!
    // Dust/sparks kicked by front boot
    // Trailing leg tucked
    px(ctx, -11, -5, 11, 5, ink);
    px(ctx, -10, -4, 8, 3, skin.pants);
    // Forward boot stretched out
    px(ctx, 2, -6, 12, 6, ink);
    px(ctx, 3, -5, 7, 3, skin.pants);
    px(ctx, 9, -6, 5, 5, skin.boots);
    px(ctx, 11, -5, 2, 2, '#695248'); // metallic boot cap glint

    // Flowing low cloak with tattered hem
    px(ctx, -13, -12, 18, 8, ink);
    px(ctx, -12, -11, 16, 6, skin.cloakMain);
    px(ctx, -12, -11, 15, 2, skin.cloakLight);
    px(ctx, -12, -11, 12, 1, pose.rimColor);
    px(ctx, -12, -7, 13, 2, skin.cloakDark);
    px(ctx, -11, -6, 12, 1, skin.cloakTrim);
    // Brass shoulder pauldron
    px(ctx, -2, -12, 5, 4, ink);
    px(ctx, -1, -11, 3, 2, skin.cloakTrim);
    // Trailing scarf wrap
    px(ctx, -7, -12, 9, 4, ink);
    px(ctx, -6, -11, 7, 2, skin.scarfMain);

    // Tucked hooded head
    px(ctx, -7, -17, 12, 9, ink);
    px(ctx, -10, -15, 4, 3, ink);
    px(ctx, -9, -14, 3, 1, skin.cloakMain);
    px(ctx, -6, -16, 10, 7, skin.cloakMain);
    px(ctx, -5, -16, 8, 2, skin.cloakLight);
    px(ctx, -4, -16, 7, 1, pose.rimColor);
    px(ctx, -1, -14, 5, 4, '#1b111a'); // deep shadowed hood interior
    px(ctx, 1, -13, 3, 2, skin.eyeGlow); // glowing eye slit
  } else {
    // Rich articulated 8-frame Dead Cells athletic runner silhouette
    const frame = Math.floor(pose.runTime * 16) % 8;
    const isRunning = pose.grounded && !pose.dashing;
    const bob = isRunning ? (frame % 4 === 0 ? -2 : frame % 4 === 1 ? -1 : 0) : 0;
    const lean = pose.dashing ? 5 : !pose.grounded ? 2 : 3;
    const top = -28 + bob;

    // 1. Back billowing cloak tail (reacts to vertical velocity!)
    const billow = pose.dashing ? -8 : Math.max(-5, Math.min(7, pose.vy * 0.02));
    px(ctx, -10 + lean * 0.3, top + 12 + billow * 0.3, 9, 10, ink);
    px(ctx, -9 + lean * 0.3, top + 13 + billow * 0.3, 7, 8, skin.cloakDark);
    px(ctx, -11, top + 18 + billow * 0.5, 5, 4, ink);
    px(ctx, -10, top + 18 + billow * 0.5, 3, 3, skin.cloakMain);

    // 2. Articulated legs + knee bends + armored boots
    const drawLeg = (
      hipX: number,
      hipY: number,
      kneeX: number,
      kneeY: number,
      footX: number,
      footY: number,
      shade: string
    ) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.strokeStyle = shade;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.stroke();

      // Armored boot shin
      ctx.strokeStyle = skin.boots;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      // Boot toe highlight
      px(ctx, footX - 1, footY - 1, 4, 2, skin.boots);
      px(ctx, footX + 1, footY - 1, 2, 1, '#786259');
    };

    if (pose.dashing) {
      drawLeg(-2, -10, -8, -7, -14, -4, '#1d1924');
      drawLeg(1, -10, 8, -9, 4, -2, skin.pants);
    } else if (!pose.grounded) {
      if (pose.vy < -40) {
        // Heroic upward launch leap!
        drawLeg(-1, -10, -5, -5, -8, -1, '#1d1924');
        drawLeg(2, -10, 7, -11, 5, -5, skin.pants);
      } else if (pose.doubleJumping) {
        // Mid-air nimble tuck flip!
        drawLeg(-2, -12, 3, -9, -2, -4, '#1d1924');
        drawLeg(1, -12, 7, -11, 3, -5, skin.pants);
      } else {
        // Ready descent stance
        drawLeg(-2, -10, -6, -6, -4, -1, '#1d1924');
        drawLeg(2, -10, 6, -7, 8, -1, skin.pants);
      }
    } else {
      // Smooth 8-frame athletic run stride
      const angles = [
        [-6, -2, 8, -1],
        [-3, -3, 6, -3],
        [0, -4, 3, -5],
        [4, -2, -2, -4],
        [7, -1, -6, -2],
        [6, -3, -3, -3],
        [3, -5, 0, -4],
        [-2, -4, 4, -2],
      ];
      const [bFx, bFy, fFx, fFy] = angles[frame];
      drawLeg(0, -10 + bob, bFx * 0.6 + 1, -6 + bob * 0.5, bFx, bFy, '#1d1924');
      drawLeg(1, -10 + bob, fFx * 0.55 + 2, -6 + bob * 0.5, fFx, fFy, skin.pants);
    }

    // 3. Back arm pumping with fluttering bandage wrist wrap
    const armSwing = isRunning ? Math.sin(pose.runTime * 16) * 4 : -3;
    px(ctx, -6 + lean * 0.5 + armSwing * 0.4, top + 12, 5, 5, ink);
    px(ctx, -5 + lean * 0.5 + armSwing * 0.4, top + 13, 3, 3, '#c9b399');

    // 4. Torso, leather belt & brass buckle
    px(ctx, -4 + lean, top + 14, 10, 6, ink);
    px(ctx, -3 + lean, top + 15, 8, 4, skin.pants);
    px(ctx, -3 + lean, top + 15, 8, 2, '#5e3722'); // leather belt
    px(ctx, 2 + lean, top + 15, 2, 2, skin.cloakTrim); // brass buckle
    // Satchel pouch on hip
    px(ctx, -5 + lean, top + 15, 4, 4, ink);
    px(ctx, -4 + lean, top + 16, 2, 2, '#7d4627');

    // 5. Layered desert poncho / mantle with directional rim light!
    px(ctx, -8 + lean, top + 7, 16, 10, ink);
    px(ctx, -7 + lean, top + 8, 14, 8, skin.cloakMain);
    // Mid-tone folds
    px(ctx, -7 + lean, top + 11, 5, 5, skin.cloakDark);
    px(ctx, -3 + lean, top + 12, 2, 4, skin.cloakDark);
    // Sun/moon rim light on top & leading shoulder
    px(ctx, -5 + lean, top + 8, 12, 2, skin.cloakLight);
    px(ctx, 0 + lean, top + 8, 7, 1, pose.rimColor);
    // Golden geometric desert trim along diagonal hem
    px(ctx, -6 + lean, top + 15, 12, 1, skin.cloakTrim);
    px(ctx, -2 + lean, top + 14, 8, 1, skin.cloakTrim);
    // Brass shoulder pauldron
    px(ctx, -2 + lean, top + 8, 6, 4, ink);
    px(ctx, -1 + lean, top + 9, 4, 2, skin.cloakTrim);
    px(ctx, 0 + lean, top + 9, 2, 1, '#fff6cc');

    // 6. Neck scarf collar
    px(ctx, -5 + lean, top + 6, 12, 4, ink);
    px(ctx, -4 + lean, top + 7, 10, 2, skin.scarfMain);
    px(ctx, -4 + lean, top + 8, 6, 1, skin.scarfDark);

    // 7. Forward swinging gloved hand & brass bracer
    const fArm = isRunning ? -armSwing * 0.5 : 2;
    px(ctx, 3 + lean + fArm * 0.3, top + 12, 5, 4, ink);
    px(ctx, 4 + lean + fArm * 0.3, top + 13, 3, 2, '#916342');
    px(ctx, 5 + lean + fArm * 0.3, top + 13, 1, 1, skin.cloakTrim);

    // 8. Dramatic hooded silhouette with glowing Dead Cells eye slit!
    px(ctx, -6 + lean, top - 1, 13, 10, ink);
    // Pointed wind-swept hood peak
    px(ctx, -9 + lean, top + 2, 4, 4, ink);
    px(ctx, -8 + lean, top + 3, 3, 2, skin.cloakMain);
    px(ctx, -8 + lean, top + 3, 2, 1, skin.cloakLight);
    // Main hood shell
    px(ctx, -5 + lean, top, 11, 8, skin.cloakMain);
    px(ctx, -4 + lean, top, 9, 2, skin.cloakLight);
    px(ctx, -2 + lean, top, 7, 1, pose.rimColor); // crisp top rim highlight!
    px(ctx, -5 + lean, top + 5, 4, 3, skin.cloakDark);
    // Deep mysterious hood interior shadow
    px(ctx, 0 + lean, top + 2, 6, 6, '#150d17');
    // Subtle gold hood trim
    px(ctx, 4 + lean, top + 2, 1, 5, skin.cloakTrim);
    // Subtle shadowed jawline
    px(ctx, 2 + lean, top + 5, 3, 2, skin.skin);
    // Iconic luminous eye gleam!
    px(ctx, 2 + lean, top + 3, 3, 2, skin.eyeGlow);
    px(ctx, 3 + lean, top + 3, 2, 1, '#ffffff');
  }

  ctx.restore();

  // Subtle luminous eye halo (additive!)
  if (!pose.hurtFlash) {
    const eyeX = pose.sliding ? ox + 2 : ox + (pose.dashing ? 8 : 6);
    const eyeY = pose.sliding ? oy - 12 : oy - 24;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (pose.burrowed) {
      drawAdditiveGlow(ctx, ox + 2, oy - 14, 24, 96, 224, 240, 0.28);
      drawAdditiveGlow(ctx, eyeX, eyeY, 8, 180, 248, 255, 0.5);
    } else {
      drawAdditiveGlow(ctx, eyeX, eyeY, 6, 255, 224, 130, 0.36);
    }
    ctx.restore();
  }

  // Ornate Amber Energy Shield hexagon/aura
  if (pose.hasShield) {
    const sy = pose.sliding ? oy - 9 : oy - 15;
    const r = pose.sliding ? 15 : 17;
    const pulse = Math.sin(pose.time * 7) * 0.12 + 0.72;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, ox, sy, r + 6, 255, 196, 56, 0.24 * pulse);
    ctx.strokeStyle = `rgba(255, 232, 128, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + pose.time * 1.4;
      const hx = ox + Math.cos(a) * r;
      const hy = sy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // Swirling Sand Shield ring when armed (glows strongest while underground!)
  if (pose.sandShieldActive) {
    const sy = pose.sliding ? oy - 9 : oy - 15;
    const r = pose.burrowed ? 19 : 15;
    const pulse = pose.burrowed
      ? Math.sin(pose.time * 9) * 0.14 + 0.78
      : Math.sin(pose.time * 4) * 0.08 + 0.34;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (pose.burrowed) {
      drawAdditiveGlow(ctx, ox, sy, r + 5, 224, 178, 102, 0.24 * pulse);
    }
    ctx.strokeStyle = pose.burrowed
      ? `rgba(255, 224, 150, ${pulse.toFixed(2)})`
      : `rgba(218, 172, 112, ${pulse.toFixed(2)})`;
    ctx.lineWidth = pose.burrowed ? 1.5 : 1;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i - pose.time * (pose.burrowed ? 3.2 : 1.2);
      ctx.moveTo(ox + Math.cos(a) * r, sy + Math.sin(a) * r);
      ctx.arc(ox, sy, r, a, a + 0.78);
    }
    ctx.stroke();
    ctx.restore();
  }
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  time: number
): void {
  const x = Math.round(obs.x);
  const y = Math.round(obs.y);
  const ink = '#140c14';

  switch (obs.kind) {
    case 'cactus_small': {
      // Crisp bright outline for readability against dark dusk/night skies
      const hi = '#ccf7c6';
      px(ctx, x + 2, y - 1, 8, 23, hi);
      px(ctx, x - 1, y + 5, 5, 9, hi);
      px(ctx, x + 8, y + 8, 5, 8, hi);
      // Richly shaded ribbed saguaro with sunlit rim highlight
      px(ctx, x + 3, y, 6, 22, ink);
      px(ctx, x + 4, y + 1, 4, 20, '#32824d');
      px(ctx, x + 4, y + 1, 2, 20, '#5ec478');
      px(ctx, x + 4, y + 1, 1, 18, '#a7f0aa'); // sunlit rib edge
      px(ctx, x + 7, y + 2, 1, 19, '#1f5734');
      // Arms
      px(ctx, x, y + 6, 4, 7, ink);
      px(ctx, x + 1, y + 7, 2, 5, '#5ec478');
      px(ctx, x + 1, y + 7, 1, 4, '#a7f0aa');
      px(ctx, x + 8, y + 9, 4, 6, ink);
      px(ctx, x + 9, y + 10, 2, 4, '#32824d');
      // Glowing desert blossom
      px(ctx, x + 5, y - 2, 3, 2, ink);
      px(ctx, x + 5, y - 1, 2, 2, '#ff8a6e');
      px(ctx, x + 5, y - 1, 1, 1, '#ffe0b8');
      // Tiny thorns
      px(ctx, x + 2, y + 3, 1, 1, '#f2ffd9');
      px(ctx, x + 9, y + 6, 1, 1, '#f2ffd9');
      px(ctx, x + 2, y + 15, 1, 1, '#f2ffd9');
      break;
    }

    case 'cactus_tall': {
      // Crisp bright outline for readability against dark dusk/night skies
      const hi = '#ccf7c6';
      px(ctx, x + 5, y - 1, 9, 33, hi);
      px(ctx, x - 1, y + 7, 8, 12, hi);
      px(ctx, x + 11, y + 11, 8, 21, hi);
      // Dramatic twin desert saguaro
      px(ctx, x + 6, y, 7, 32, ink);
      px(ctx, x + 7, y + 1, 5, 30, '#2e7849');
      px(ctx, x + 7, y + 1, 2, 30, '#62c77c');
      px(ctx, x + 7, y + 1, 1, 28, '#a7f0aa');
      px(ctx, x + 11, y + 2, 1, 29, '#1b4a2d');
      // Left sweeping arm
      px(ctx, x, y + 8, 7, 10, ink);
      px(ctx, x + 1, y + 9, 5, 8, '#46a163');
      px(ctx, x + 1, y + 9, 2, 6, '#96e89b');
      // Secondary cactus
      px(ctx, x + 12, y + 12, 6, 20, ink);
      px(ctx, x + 13, y + 13, 4, 18, '#368753');
      px(ctx, x + 13, y + 13, 2, 18, '#68cc81');
      // Flowers
      px(ctx, x + 8, y - 2, 3, 2, '#ffe066');
      px(ctx, x + 14, y + 10, 2, 2, '#ff8a6e');
      break;
    }

    case 'crate': {
      // Ornate iron-bound reliquary crate pulsing with molten smashable amber runes!
      const pulse = 0.55 + 0.45 * Math.sin(time * 7 + obs.phase);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawAdditiveGlow(ctx, x + obs.w / 2, y + obs.h / 2, 18, 255, 168, 48, 0.25 * pulse);
      ctx.restore();

      px(ctx, x, y, obs.w, obs.h, ink);
      px(ctx, x + 1, y + 1, obs.w - 2, obs.h - 2, '#5e2e1d');
      px(ctx, x + 2, y + 2, obs.w - 4, obs.h - 4, '#8f4b2c');
      // Wood plank bevels & sunlit top lip
      px(ctx, x + 2, y + 2, obs.w - 4, 2, '#cc7b47');
      px(ctx, x + 2, y + 6, obs.w - 4, 1, '#4a2114');
      px(ctx, x + 2, y + 13, obs.w - 4, 1, '#4a2114');
      // Forged iron corner brackets
      px(ctx, x + 1, y + 1, 4, 4, '#362d38');
      px(ctx, x + obs.w - 5, y + 1, 4, 4, '#362d38');
      px(ctx, x + 1, y + obs.h - 5, 4, 4, '#362d38');
      px(ctx, x + obs.w - 5, y + obs.h - 5, 4, 4, '#362d38');
      px(ctx, x + 2, y + 2, 1, 1, '#9c92a3');
      px(ctx, x + obs.w - 3, y + 2, 1, 1, '#9c92a3');
      // Glowing molten fracture crack signaling DASH SMASH!
      const glow = pulse > 0.55 ? '#fff3a8' : '#ff9924';
      px(ctx, x + 7, y + 3, 2, 4, glow);
      px(ctx, x + 9, y + 6, 2, 4, '#fff3a8');
      px(ctx, x + 8, y + 10, 3, 4, glow);
      px(ctx, x + 11, y + 14, 2, 4, glow);
      break;
    }

    case 'boulder': {
      // Magma-veined rolling obsidian stone orb with crisp light outline
      const spin = time * 8 + obs.phase;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawAdditiveGlow(ctx, x + 9, y + 9, 16, 255, 130, 56, 0.3);
      ctx.restore();

      const rim = '#f5dec9';
      px(ctx, x + 2, y - 1, 14, 20, rim);
      px(ctx, x - 1, y + 2, 20, 14, rim);
      px(ctx, x + 3, y, 12, 18, ink);
      px(ctx, x, y + 3, 18, 12, ink);
      px(ctx, x + 1, y + 1, 16, 16, ink);
      px(ctx, x + 2, y + 2, 14, 14, '#5e4e58');
      px(ctx, x + 3, y + 2, 9, 6, '#96818c'); // top specular rim
      px(ctx, x + 4, y + 11, 10, 5, '#3b2e37');
      // Rotating glowing magma veins
      const vx = Math.round(Math.cos(spin) * 3);
      const vy = Math.round(Math.sin(spin) * 3);
      px(ctx, x + 8 + vx, y + 6 + vy, 2, 4, '#ff8e33');
      px(ctx, x + 6 - vx, y + 10 - vy, 4, 2, '#ffe066');
      break;
    }

    case 'totem': {
      // Weathered obsidian & sandstone obelisk crowned with live roaring brazier fire!
      const flicker = Math.sin(time * 16 + obs.phase);
      const flameH = 6 + Math.round((flicker + 1) * 2.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawAdditiveGlow(ctx, x + 7, y - 2, 26, 255, 146, 43, 0.34 + flicker * 0.06);
      ctx.restore();

      // Roaring pixel flame crown
      px(ctx, x + 3, y - flameH, 8, flameH + 2, '#ff6b1f');
      px(ctx, x + 4, y - flameH + 2, 6, flameH - 1, '#ffd43b');
      px(ctx, x + 6, y - flameH + 4, 2, Math.max(2, flameH - 4), '#fff9db');

      // Stone pillar body
      px(ctx, x, y, 14, 36, ink);
      px(ctx, x + 1, y + 1, 12, 34, '#593632');
      px(ctx, x + 2, y + 1, 4, 34, '#8f594d'); // lit side
      px(ctx, x + 2, y + 1, 1, 34, '#cc896a'); // edge rim
      px(ctx, x + 10, y + 1, 3, 34, '#361e21'); // deep shadow side
      // Carved bands
      px(ctx, x, y + 11, 14, 2, ink);
      px(ctx, x, y + 23, 14, 2, ink);
      // Glowing runes
      const runeColor = flicker > 0 ? '#ffe066' : '#ff8c24';
      px(ctx, x + 4, y + 5, 2, 2, runeColor);
      px(ctx, x + 8, y + 5, 2, 2, runeColor);
      px(ctx, x + 4, y + 16, 6, 2, '#1f1014');
      px(ctx, x + 5, y + 17, 4, 1, runeColor);
      px(ctx, x + 4, y + 28, 2, 2, runeColor);
      px(ctx, x + 8, y + 28, 2, 2, runeColor);
      // Metal brazier horns
      px(ctx, x - 1, y - 3, 3, 6, ink);
      px(ctx, x + 12, y - 3, 3, 6, ink);
      break;
    }

    case 'hawk_low':
    case 'hawk_high': {
      // Fierce Dead Cells shadowed predator hawk with crimson feather tips & glowing amber eye
      const wingPhase = Math.sin(time * 14 + obs.phase);
      const wingLift = Math.round(wingPhase * 7);

      // Subtle trailing feather wisps
      ctx.fillStyle = 'rgba(235, 76, 66, 0.35)';
      ctx.fillRect(x + 22, y + 5, 6, 2);
      ctx.fillRect(x + 26, y + 6, 4, 1);

      // Far wing (darker)
      px(ctx, x + 9, y + 1 - Math.round(wingLift * 0.6), 9, 5, '#1f1119');
      // Body
      px(ctx, x + 5, y + 3, 15, 7, ink);
      px(ctx, x + 6, y + 4, 13, 5, '#3b1d26');
      px(ctx, x + 8, y + 6, 9, 2, '#693236');
      // Head & hooked gold beak
      px(ctx, x + 1, y + 2, 7, 6, ink);
      px(ctx, x + 2, y + 3, 5, 4, '#4d2630');
      px(ctx, x - 1, y + 4, 4, 3, '#f7b93e');
      px(ctx, x + 3, y + 4, 2, 2, '#ffe066'); // fierce glowing eye
      // Crimson tail feathers
      px(ctx, x + 19, y + 2, 6, 6, ink);
      px(ctx, x + 20, y + 3, 4, 4, '#c9302c');
      // Sweeping articulated main wing
      px(ctx, x + 7, y + 2 + wingLift, 11, 6, ink);
      px(ctx, x + 8, y + 3 + wingLift, 9, 4, '#6b323b');
      px(ctx, x + 9, y + 3 + wingLift, 6, 1, '#c46458'); // sunlit wing rim
      px(ctx, x + 15, y + 4 + wingLift, 3, 3, '#e04238'); // crimson tip
      break;
    }

    case 'rock_ug': {
      // Subterranean jagged rock with crisp bright outline & glowing mineral crystals
      const pulse = 0.6 + 0.4 * Math.sin(time * 5 + obs.phase);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawAdditiveGlow(ctx, x + obs.w / 2, y + obs.h / 2 - 2, 18, 130, 224, 255, 0.28 * pulse);
      ctx.restore();

      // Light outer outline so buried rocks pop sharply in the dark cavern!
      const rim = '#c9f2ff';
      px(ctx, x, y + 7, 18, 13, rim);
      px(ctx, x + 2, y + 3, 14, 17, rim);
      px(ctx, x + 5, y - 1, 8, 11, rim);

      // Base crag silhouette
      px(ctx, x + 1, y + 8, 16, 12, ink);
      px(ctx, x + 3, y + 4, 12, 16, ink);
      px(ctx, x + 6, y, 6, 10, ink);
      // Brightened granite stone body
      px(ctx, x + 2, y + 9, 14, 10, '#554761');
      px(ctx, x + 4, y + 5, 10, 14, '#705e7d');
      px(ctx, x + 7, y + 2, 4, 8, '#8d789c');
      // Sharp sunlit / crystal rim edges
      px(ctx, x + 4, y + 6, 2, 10, '#b39ec2');
      px(ctx, x + 12, y + 10, 3, 8, '#382c42');
      // Glowing cyan-teal buried crystal shards
      px(ctx, x + 7, y + 1, 2, 5, '#72eaff');
      px(ctx, x + 7, y + 1, 1, 3, '#f0fdff');
      px(ctx, x + 11, y + 6, 3, 5, '#42c9eb');
      px(ctx, x + 12, y + 6, 1, 3, '#b8f6ff');
      px(ctx, x + 3, y + 11, 2, 4, '#42c9eb');
      break;
    }

    case 'scorpion': {
      // Animated scuttling sand scorpion with pincers & venomous glowing stinger tail!
      const scuttle = Math.sin(time * 18 + obs.phase);
      const tailBob = Math.round(Math.sin(time * 7 + obs.phase) * 1.5);
      const legA = scuttle > 0 ? 1 : 0;
      const legB = scuttle > 0 ? 0 : 1;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawAdditiveGlow(ctx, x + 12, y + 2 + tailBob, 10, 180, 255, 72, 0.36);
      ctx.restore();

      // Animated scurrying legs underneath carapace
      px(ctx, x + 5, y + 11 + legA, 2, 4, ink);
      px(ctx, x + 8, y + 11 + legB, 2, 4, ink);
      px(ctx, x + 11, y + 11 + legA, 2, 4, ink);
      px(ctx, x + 14, y + 11 + legB, 2, 4, ink);

      // Segmented chitin body
      px(ctx, x + 4, y + 7, 13, 6, ink);
      px(ctx, x + 5, y + 8, 11, 4, '#8c3b27');
      px(ctx, x + 6, y + 8, 8, 2, '#d46b3e');
      px(ctx, x + 8, y + 8, 1, 4, '#541e15');
      px(ctx, x + 11, y + 8, 1, 4, '#541e15');
      px(ctx, x + 14, y + 8, 1, 4, '#541e15');

      // Snapping front pincers (facing left toward runner!)
      const clawSnap = Math.sin(time * 12 + obs.phase) > 0.2 ? -1 : 0;
      px(ctx, x, y + 6 + clawSnap, 5, 4, ink);
      px(ctx, x + 1, y + 7 + clawSnap, 3, 2, '#bf502e');
      px(ctx, x, y + 6 + clawSnap, 2, 1, '#f2945a');
      px(ctx, x + 1, y + 10, 4, 3, ink);
      px(ctx, x + 2, y + 11, 2, 1, '#bf502e');

      // Beady glowing amber eye
      px(ctx, x + 5, y + 8, 2, 2, '#ffe066');

      // Arched segmented scorpion tail + glowing toxic stinger!
      px(ctx, x + 16, y + 4 + tailBob, 4, 7, ink);
      px(ctx, x + 17, y + 5 + tailBob, 2, 5, '#b0482b');
      px(ctx, x + 14, y + 1 + tailBob, 6, 4, ink);
      px(ctx, x + 15, y + 2 + tailBob, 4, 2, '#d46b3e');
      // Glowing venomous barb
      px(ctx, x + 11, y + 1 + tailBob, 4, 3, '#a6ff2e');
      px(ctx, x + 11, y + 2 + tailBob, 2, 1, '#f4ffdb');
      break;
    }
  }
}

export function drawCollectible(
  ctx: CanvasRenderingContext2D,
  item: Collectible,
  time: number
): void {
  const cx = item.x + 5.5;
  const cy = item.y + 5.5;

  if (item.kind === 'relic') {
    // Luminous Dead Cells-style radiant Sun Soul Relic with halo & orbiting motes!
    const pulse = 0.78 + 0.22 * Math.sin(time * 7 + item.phase);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, cx, cy, 13 * pulse, 255, 208, 72, 0.36 * pulse);
    ctx.restore();

    const ox = Math.round(cx);
    const oy = Math.round(cy);
    // Diamond soul silhouette
    px(ctx, ox - 3, oy - 4, 6, 8, '#140c14');
    px(ctx, ox - 4, oy - 3, 8, 6, '#140c14');
    px(ctx, ox - 2, oy - 3, 4, 6, '#ffaa1d');
    px(ctx, ox - 3, oy - 2, 6, 4, '#ffd94a');
    px(ctx, ox - 1, oy - 2, 2, 4, '#fffce6'); // blazing white core

    // Tiny orbiting spark mote
    const ma = time * 5 + item.phase;
    px(ctx, ox + Math.cos(ma) * 6, oy + Math.sin(ma) * 5, 1, 1, '#fff8c4');
    return;
  }

  if (item.kind === 'shield') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, cx, cy, 16, 255, 208, 72, 0.42);
    ctx.restore();
    const ox = Math.round(cx);
    const oy = Math.round(cy);
    px(ctx, ox - 4, oy - 6, 8, 12, '#140c14');
    px(ctx, ox - 5, oy - 4, 10, 7, '#140c14');
    px(ctx, ox - 3, oy - 5, 6, 10, '#f59f00');
    px(ctx, ox - 4, oy - 3, 8, 5, '#ffe066');
    px(ctx, ox - 2, oy - 4, 3, 5, '#fffce6');
    return;
  }

  if (item.kind === 'magnet') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, cx, cy, 16, 255, 96, 88, 0.36);
    ctx.restore();
    const x = Math.round(item.x);
    const y = Math.round(item.y);
    px(ctx, x, y, 12, 11, '#140c14');
    px(ctx, x + 1, y + 1, 10, 9, '#e03e3e');
    px(ctx, x + 4, y + 1, 4, 6, '#151c2e');
    px(ctx, x + 1, y + 1, 3, 3, '#f1f3f5');
    px(ctx, x + 8, y + 1, 3, 3, '#f1f3f5');
    return;
  }

  if (item.kind === 'air') {
    // Luminous cyan subterranean Air Bubble / Glow Spore!
    const pulse = 0.8 + 0.2 * Math.sin(time * 8 + item.phase);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, cx, cy, 14 * pulse, 72, 232, 255, 0.42 * pulse);
    ctx.restore();
    const ox = Math.round(cx);
    const oy = Math.round(cy);
    px(ctx, ox - 4, oy - 4, 8, 8, '#0b2f45');
    px(ctx, ox - 5, oy - 3, 10, 6, '#0b2f45');
    px(ctx, ox - 3, oy - 3, 6, 6, '#36c9f0');
    px(ctx, ox - 4, oy - 2, 8, 4, '#36c9f0');
    px(ctx, ox - 2, oy - 2, 4, 4, '#9bf2ff');
    px(ctx, ox - 2, oy - 2, 2, 2, '#ffffff');
    return;
  }

  if (item.kind === 'sand_shield') {
    // Swirling sandy-amber shield with cyan underground core!
    const pulse = 0.8 + 0.2 * Math.sin(time * 7 + item.phase);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, cx, cy, 16 * pulse, 238, 186, 104, 0.4 * pulse);
    ctx.restore();
    const ox = Math.round(cx);
    const oy = Math.round(cy);
    px(ctx, ox - 5, oy - 5, 10, 8, '#140c14');
    px(ctx, ox - 4, oy + 3, 8, 2, '#140c14');
    px(ctx, ox - 2, oy + 5, 4, 1, '#140c14');
    px(ctx, ox - 4, oy - 4, 8, 6, '#c9803c');
    px(ctx, ox - 3, oy + 2, 6, 2, '#9e5c29');
    px(ctx, ox - 3, oy - 3, 6, 4, '#ffe29a');
    px(ctx, ox - 1, oy - 2, 2, 3, '#5de6ff');
    px(ctx, ox - 1, oy - 2, 1, 1, '#ffffff');
    // Small orbiting sand grain
    const a = -time * 5 + item.phase;
    px(ctx, ox + Math.cos(a) * 7, oy + Math.sin(a) * 6, 2, 1, '#ffe29a');
    return;
  }

  if (item.kind === 'dust_devil') {
    // Swirling golden mini-cyclone pickup!
    const sway = Math.round(Math.sin(time * 12 + item.phase));
    const pulse = 0.8 + 0.2 * Math.sin(time * 8 + item.phase);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawAdditiveGlow(ctx, cx, cy, 16 * pulse, 255, 212, 128, 0.38 * pulse);
    ctx.restore();
    const ox = Math.round(cx);
    const oy = Math.round(cy);
    px(ctx, ox - 5 + sway, oy - 5, 10, 3, '#140c14');
    px(ctx, ox - 4, oy - 2, 8, 2, '#140c14');
    px(ctx, ox - 3 - sway, oy, 6, 2, '#140c14');
    px(ctx, ox - 2, oy + 2, 4, 2, '#140c14');
    px(ctx, ox - 1 + sway, oy + 4, 2, 2, '#140c14');
    px(ctx, ox - 4 + sway, oy - 4, 8, 1, '#fff3cc');
    px(ctx, ox - 3 + sway, oy - 3, 6, 1, '#d9944e');
    px(ctx, ox - 3, oy - 1, 6, 1, '#ffe6a3');
    px(ctx, ox - 2 - sway, oy + 1, 4, 1, '#c97d3c');
    px(ctx, ox - 1, oy + 3, 2, 1, '#ffe6a3');
    return;
  }

  // Glowing Heart Fruit
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawAdditiveGlow(ctx, cx, cy, 15, 255, 76, 98, 0.4);
  ctx.restore();
  const x = Math.round(item.x);
  const y = Math.round(item.y);
  px(ctx, x + 1, y + 1, 4, 4, '#140c14');
  px(ctx, x + 6, y + 1, 4, 4, '#140c14');
  px(ctx, x + 1, y + 4, 9, 4, '#140c14');
  px(ctx, x + 3, y + 7, 5, 3, '#140c14');
  px(ctx, x + 2, y + 2, 3, 3, '#ff2e4c');
  px(ctx, x + 6, y + 2, 3, 3, '#ff2e4c');
  px(ctx, x + 2, y + 4, 7, 3, '#ff2e4c');
  px(ctx, x + 4, y + 7, 3, 2, '#ff2e4c');
  px(ctx, x + 3, y + 2, 2, 2, '#ffc2cb');
}

export function drawWarningSign(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  time: number
): void {
  const sx = Math.round(x);
  const sy = Math.round(groundY - 19);
  const blink = Math.sin(time * 12) > 0;
  px(ctx, sx + 4, sy + 10, 2, 9, '#2e1d19');
  px(ctx, sx, sy, 10, 10, '#140c14');
  px(ctx, sx + 1, sy + 1, 8, 8, blink ? '#ff9924' : '#c96a24');
  px(ctx, sx + 4, sy + 2, 2, 4, '#140c14');
  px(ctx, sx + 4, sy + 7, 2, 1, '#140c14');
}
