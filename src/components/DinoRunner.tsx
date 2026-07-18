"use client";

import { useEffect, useRef, useState } from "react";

const WIDTH = 800;
const HEIGHT = 260;
const GROUND_Y = HEIGHT - 40;
const GRAVITY = 0.9;
const JUMP_VELOCITY = -14;
const DINO_SIZE = 44;
const DINO_X = 60;

interface Obstacle {
  x: number;
  width: number;
  height: number;
}

// Pixel-block silhouette of a T-Rex on a 16x16 grid, "1" = filled. Two
// running frames (legs alternate) plus a tucked-legs jump frame -- drawn
// as blocks instead of a plain fillRect square, which read as a dino
// only in name, not shape.
const DINO_RUN_A = [
  "................",
  "..........####..",
  ".........######.",
  ".........######.",
  "............##..",
  "..###########...",
  ".#############..",
  ".#############..",
  "##############..",
  "##############..",
  "##############..",
  "..###...####....",
  "..###....##.....",
  "..##.....##.....",
  "................",
  "................",
];
const DINO_RUN_B = [
  "................",
  "..........####..",
  ".........######.",
  ".........######.",
  "............##..",
  "..###########...",
  ".#############..",
  ".#############..",
  "##############..",
  "##############..",
  "##############..",
  ".####...###.....",
  "..##....###.....",
  "..##.....##.....",
  "................",
  "................",
];
const DINO_JUMP = [
  "................",
  "..........####..",
  ".........######.",
  ".........######.",
  "............##..",
  "..###########...",
  ".#############..",
  ".#############..",
  "##############..",
  "##############..",
  "##############..",
  "..####..####....",
  "................",
  "................",
  "................",
  "................",
];
const DINO_EYE = { row: 2, col: 12 };

// The sprite's filled pixels only occupy rows 1-13 / cols 0-14 of its
// 16x16 grid -- there's empty margin on every side (most of all below
// the legs and past the tail). Using the full 44x44 box for collision
// made the dino "die" while it still had a visible gap from the
// obstacle, which read as getting stuck on nothing. Inset the hitbox to
// roughly match the visible silhouette instead.
const HITBOX_INSET_TOP = 1;
const HITBOX_INSET_BOTTOM = 2;
const HITBOX_INSET_LEFT = 0.5;
const HITBOX_INSET_RIGHT = 1.5;

function drawDino(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, frameToggle: boolean, jumping: boolean) {
  const grid = jumping ? DINO_JUMP : frameToggle ? DINO_RUN_A : DINO_RUN_B;
  const unit = size / 16;

  // The glow is drawn once, as a single soft rect behind the sprite --
  // NOT via ctx.shadowBlur on every individual pixel-block fillRect.
  // Canvas 2D re-runs the shadow's blur pass per draw call, and this grid
  // does ~190 of them a frame; at shadowBlur > 0 that was expensive
  // enough to tank the framerate, which made jumping feel unresponsive
  // even though the input itself was registering fine.
  ctx.fillStyle = "rgba(124,77,255,0.35)";
  ctx.fillRect(x - 3, y - 3, size + 6, size + 6);

  ctx.fillStyle = "#7c4dff";
  for (let row = 0; row < grid.length; row++) {
    const line = grid[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === "#") {
        ctx.fillRect(x + col * unit, y + row * unit, unit + 0.5, unit + 0.5);
      }
    }
  }
  ctx.fillStyle = "#0a0018";
  ctx.fillRect(x + DINO_EYE.col * unit, y + DINO_EYE.row * unit, unit, unit);
}

/**
 * A dinosaur runner drawn entirely on canvas -- the Chrome offline-game
 * pattern, recolored to the site's own brand purple instead of the
 * grayscale original. Space / ArrowUp / click / tap all jump, matching
 * keyboard, mouse, and touch the same way the reference component does.
 */
export function DinoRunner() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  // Mutable game state lives in refs so the render loop doesn't fight
  // React's render cycle -- only score/gameOver need to trigger re-renders.
  const dinoY = useRef(GROUND_Y - DINO_SIZE);
  const velocity = useRef(0);
  const isJumping = useRef(false);
  const obstacles = useRef<Obstacle[]>([]);
  const speed = useRef(6);
  const frame = useRef(0);
  const runningRef = useRef(true);
  const scoreRef = useRef(0);

  const reset = () => {
    dinoY.current = GROUND_Y - DINO_SIZE;
    velocity.current = 0;
    isJumping.current = false;
    obstacles.current = [];
    speed.current = 6;
    frame.current = 0;
    scoreRef.current = 0;
    runningRef.current = true;
    setScore(0);
    setGameOver(false);
  };

  const jump = () => {
    if (!runningRef.current) {
      reset();
      return;
    }
    if (!isJumping.current) {
      isJumping.current = true;
      velocity.current = JUMP_VELOCITY;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf: number;

    const step = () => {
      frame.current++;

      if (runningRef.current) {
        // Physics
        velocity.current += GRAVITY;
        dinoY.current += velocity.current;
        if (dinoY.current > GROUND_Y - DINO_SIZE) {
          dinoY.current = GROUND_Y - DINO_SIZE;
          velocity.current = 0;
          isJumping.current = false;
        }

        // Spawn obstacles
        if (frame.current % Math.max(50, 90 - Math.floor(speed.current * 3)) === 0) {
          const h = 24 + Math.random() * 20;
          obstacles.current.push({ x: WIDTH + 20, width: 16 + Math.random() * 10, height: h });
        }

        // Move + collide
        for (const ob of obstacles.current) {
          ob.x -= speed.current;
        }
        obstacles.current = obstacles.current.filter((ob) => ob.x + ob.width > -10);

        const unit = DINO_SIZE / 16;
        const dinoBox = {
          x: DINO_X + HITBOX_INSET_LEFT * unit,
          y: dinoY.current + HITBOX_INSET_TOP * unit,
          w: DINO_SIZE - (HITBOX_INSET_LEFT + HITBOX_INSET_RIGHT) * unit,
          h: DINO_SIZE - (HITBOX_INSET_TOP + HITBOX_INSET_BOTTOM) * unit,
        };
        for (const ob of obstacles.current) {
          const obY = GROUND_Y - ob.height;
          const hit =
            dinoBox.x < ob.x + ob.width &&
            dinoBox.x + dinoBox.w > ob.x &&
            dinoBox.y < obY + ob.height &&
            dinoBox.y + dinoBox.h > obY;
          if (hit) {
            runningRef.current = false;
            setGameOver(true);
            setBest((b) => Math.max(b, scoreRef.current));
          }
        }

        if (frame.current % 6 === 0) {
          scoreRef.current += 1;
          setScore(scoreRef.current);
          speed.current = Math.min(14, 6 + scoreRef.current / 80);
        }
      }

      // Draw
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Ground
      ctx.strokeStyle = "rgba(255,255,255,0.15)";
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(WIDTH, GROUND_Y);
      ctx.stroke();

      // Dino
      drawDino(ctx, DINO_X, dinoY.current, DINO_SIZE, Math.floor(frame.current / 8) % 2 === 0, isJumping.current);

      // Obstacles
      ctx.fillStyle = "#c9a8ff";
      for (const ob of obstacles.current) {
        ctx.fillRect(ob.x, GROUND_Y - ob.height, ob.width, ob.height);
      }

      if (!runningRef.current) {
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="w-full">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        onClick={jump}
        onTouchStart={(e) => {
          e.preventDefault();
          jump();
        }}
        className="block w-full cursor-pointer rounded-lg border border-white/10"
        style={{ height: "auto" }}
      />
      <div className="mt-2 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-white/40">
        <span>{gameOver ? "Game over — click to retry" : "Space · ↑ · Click · Tap — to jump"}</span>
        <span>
          Score {score}
          {best > 0 && ` · Best ${best}`}
        </span>
      </div>
    </div>
  );
}
