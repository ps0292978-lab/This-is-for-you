document.addEventListener("DOMContentLoaded", () => {

  const canvas = document.getElementById("fluid-canvas");
  const ctx = canvas.getContext("2d");

  let width = window.innerWidth;
  let height = window.innerHeight;

  canvas.width = width;
  canvas.height = height;

  const PARTICLE_COUNT = 6500;
  const GRID_SPACING = 20;

  const SPRING = 0.038;
  const DAMPING = 0.88;

  const particles = [];
  const dust = [];

  let shapes = {};
  let currentShape = "BE";

  let cols = Math.ceil(width / GRID_SPACING);
  let rows = Math.ceil(height / GRID_SPACING);

  let fluidGrid = [];

  const mouse = {
    x: null,
    y: null,
    px: null,
    py: null,
    active: false,
    radius: 120,
    force: .85
  };

  const colors = {
    BE: {
      h: 340,
      s: 95,
      l: 60
    },

    STRONG: {
      h: 355,
      s: 100,
      l: 52
    },

    LILY: {
      h: 260,
      s: 90,
      l: 65
    }
  };

  const overlay = document.getElementById("letterOverlay");
  const closeBtn = document.getElementById("closeLetter");

  /* INITIALIZE */

  setupGrid();
  generateShapes();
  createParticles();
  createDust();

  /* RESIZE */

  window.addEventListener("resize", () => {

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = width;
    canvas.height = height;

    cols = Math.ceil(width / GRID_SPACING);
    rows = Math.ceil(height / GRID_SPACING);

    setupGrid();
    generateShapes();
    remapParticles();
    createDust();
  });

  /* MOUSE */

  window.addEventListener("mousemove", e => {

    mouse.active = true;

    mouse.px = mouse.x;
    mouse.py = mouse.y;

    mouse.x = e.clientX;
    mouse.y = e.clientY;

    if (mouse.px !== null) {

      applyFluid(
        mouse.x,
        mouse.y,
        mouse.x - mouse.px,
        mouse.y - mouse.py
      );
    }
  });

  window.addEventListener("mouseleave", () => {

    mouse.active = false;

    mouse.x = null;
    mouse.y = null;
    mouse.px = null;
    mouse.py = null;
  });

  /* TOUCH */

  window.addEventListener("touchstart", e => {

    const t = e.touches[0];

    mouse.active = true;

    mouse.x = t.clientX;
    mouse.y = t.clientY;

    mouse.px = null;
    mouse.py = null;
  }, { passive: true });

  window.addEventListener("touchmove", e => {

    const t = e.touches[0];

    mouse.px = mouse.x;
    mouse.py = mouse.y;

    mouse.x = t.clientX;
    mouse.y = t.clientY;

    if (mouse.px !== null) {

      applyFluid(
        mouse.x,
        mouse.y,
        mouse.x - mouse.px,
        mouse.y - mouse.py
      );
    }
  }, { passive: true });

  window.addEventListener("touchend", () => {

    mouse.active = false;

    mouse.x = null;
    mouse.y = null;
    mouse.px = null;
    mouse.py = null;
  });

  /* BUTTONS */

  document.querySelectorAll(".morph-btn").forEach(button => {

    button.addEventListener("click", () => {

      const target = button.dataset.target;

      if (target === "LETTER") {

        overlay.classList.add("show");

        return;
      }

      document.querySelectorAll(".morph-btn")
        .forEach(b => b.classList.remove("active"));

      button.classList.add("active");

      morphTo(target);
    });
  });

  /* CLOSE LETTER */

  closeBtn.addEventListener("click", () => {

    overlay.classList.remove("show");
  });

  overlay.addEventListener("click", e => {

    if (e.target === overlay) {
      overlay.classList.remove("show");
    }
  });

  document.addEventListener("keydown", e => {

    if (e.key === "Escape") {
      overlay.classList.remove("show");
    }
  });

  /* GRID */

  function setupGrid() {

    fluidGrid = [];

    for (let i = 0; i < cols * rows; i++) {

      fluidGrid.push({
        vx: 0,
        vy: 0
      });
    }
  }

  /* SHAPES */

  function generateShapes() {

    const offscreen = document.createElement("canvas");

    offscreen.width = width;
    offscreen.height = height;

    const octx = offscreen.getContext("2d");

    shapes.BE = makeText(
      octx,
      "BE",
      "800 22vw Outfit"
    );

    shapes.STRONG = makeText(
      octx,
      "STRONG ♥",
      "800 10vw Outfit"
    );

    shapes.LILY = makeText(
      octx,
      "LILY",
      "800 18vw Outfit"
    );
  }

  function makeText(octx, text, font) {

    octx.clearRect(
      0,
      0,
      width,
      height
    );

    octx.fillStyle = "#ffffff";

    octx.font = font;
    octx.textAlign = "center";
    octx.textBaseline = "middle";

    octx.fillText(
      text,
      width / 2,
      height / 2
    );

    const image = octx.getImageData(
      0,
      0,
      width,
      height
    );

    const data = image.data;
    const points = [];

    const step = Math.max(
      2,
      Math.floor(
        Math.sqrt(
          (width * height) /
          (PARTICLE_COUNT * 1.5)
        )
      )
    );

    for (
      let y = 0;
      y < height;
      y += step
    ) {

      for (
        let x = 0;
        x < width;
        x += step
      ) {

        const index =
          (y * width + x) * 4;

        if (data[index + 3] > 120) {

          points.push({
            x: x,
            y: y
          });
        }
      }
    }

    if (points.length === 0) {

      for (let i = 0; i < PARTICLE_COUNT; i++) {

        points.push({
          x: width / 2,
          y: height / 2
        });
      }
    }

    for (
      let i = points.length - 1;
      i > 0;
      i--
    ) {

      const j =
        Math.floor(
          Math.random() * (i + 1)
        );

      [points[i], points[j]] =
      [points[j], points[i]];
    }

    const result = [];

    for (
      let i = 0;
      i < PARTICLE_COUNT;
      i++
    ) {

      const p =
        points[i % points.length];

      result.push({
        x: p.x + (Math.random() - .5) * 4,
        y: p.y + (Math.random() - .5) * 4
      });
    }

    return result;
  }

  /* PARTICLES */

  function createParticles() {

    const targets = shapes.BE;

    for (
      let i = 0;
      i < PARTICLE_COUNT;
      i++
    ) {

      const target = targets[i];

      particles.push({

        x:
          target.x +
          (Math.random() - .5) *
          width * .8,

        y:
          target.y +
          (Math.random() - .5) *
          height * .8,

        vx: 0,
        vy: 0,

        hx: target.x,
        hy: target.y,

        size:
          1.2 +
          Math.random() * 1.5,

        shift:
          Math.random() * 20 - 10
      });
    }
  }

  function remapParticles() {

    const targets = shapes[currentShape];

    for (
      let i = 0;
      i < PARTICLE_COUNT;
      i++
    ) {

      particles[i].hx = targets[i].x;
      particles[i].hy = targets[i].y;
    }
  }

  /* MORPH */

  function morphTo(shape) {

    currentShape = shape;

    const targets = shapes[shape];

    const cx = width / 2;
    const cy = height / 2;

    for (
      let i = 0;
      i < PARTICLE_COUNT;
      i++
    ) {

      const p = particles[i];
      const t = targets[i];

      p.hx = t.x;
      p.hy = t.y;

      const angle = Math.atan2(
        p.y - cy,
        p.x - cx
      );

      const force =
        5 +
        Math.random() * 10;

      p.vx +=
        Math.cos(
          angle + Math.PI / 2
        ) * force;

      p.vy +=
        Math.sin(
          angle + Math.PI / 2
        ) * force;
    }
  }

  /* FLUID */

  function applyFluid(mx, my, dx, dy) {

    const speed = Math.hypot(dx, dy);

    if (speed > 80) {

      dx = dx / speed * 80;
      dy = dy / speed * 80;
    }

    for (
      let y = 0;
      y < rows;
      y++
    ) {

      for (
        let x = 0;
        x < cols;
        x++
      ) {

        const cx =
          x * GRID_SPACING +
          GRID_SPACING / 2;

        const cy =
          y * GRID_SPACING +
          GRID_SPACING / 2;

        const distance =
          Math.hypot(
            mx - cx,
            my - cy
          );

        if (distance < mouse.radius) {

          const influence =
            (1 - distance / mouse.radius) *
            mouse.force;

          const index =
            y * cols + x;

          fluidGrid[index].vx +=
            dx * influence;

          fluidGrid[index].vy +=
            dy * influence;
        }
      }
    }
  }

  /* DUST */

  function createDust() {

    dust.length = 0;

    for (let i = 0; i < 120; i++) {

      dust.push({

        x: Math.random() * width,
        y: Math.random() * height,

        vx:
          (Math.random() - .5) * .2,

        vy:
          (Math.random() - .5) * .2,

        size:
          .5 +
          Math.random() * 1.5,

        alpha:
          .15 +
          Math.random() * .3
      });
    }
  }

  /* PHYSICS */

  function update() {

    for (let i = 0; i < fluidGrid.length; i++) {

      fluidGrid[i].vx *= .95;
      fluidGrid[i].vy *= .95;
    }

    const color =
      colors[currentShape];

    const pulse =
      1 +
      Math.sin(Date.now() * .005) * .03;

    for (
      let i = 0;
      i < PARTICLE_COUNT;
      i++
    ) {

      const p = particles[i];

      const homeX =
        (p.hx - width / 2) *
        pulse +
        width / 2;

      const homeY =
        (p.hy - height / 2) *
        pulse +
        height / 2;

      const gx = Math.min(
        cols - 1,
        Math.max(
          0,
          Math.floor(
            p.x / GRID_SPACING
          )
        )
      );

      const gy = Math.min(
        rows - 1,
        Math.max(
          0,
          Math.floor(
            p.y / GRID_SPACING
          )
        )
      );

      const fluid =
        fluidGrid[
          gy * cols + gx
        ];

      const fx =
        homeX - p.x;

      const fy =
        homeY - p.y;

      p.vx += fx * SPRING;
      p.vy += fy * SPRING;

      if (fluid) {

        p.vx += fluid.vx * .12;
        p.vy += fluid.vy * .12;
      }

      if (mouse.x !== null) {

        const dx =
          p.x - mouse.x;

        const dy =
          p.y - mouse.y;

        const distance =
          Math.hypot(dx, dy);

        if (distance < 70) {

          const push =
            (1 - distance / 70) * .45;

          p.vx += dx * push;
          p.vy += dy * push;
        }
      }

      p.vx *= DAMPING;
      p.vy *= DAMPING;

      p.x += p.vx;
      p.y += p.vy;
    }

    /* DUST */

    for (const d of dust) {

      const gx = Math.min(
        cols - 1,
        Math.max(
          0,
          Math.floor(
            d.x / GRID_SPACING
          )
        )
      );

      const gy = Math.min(
        rows - 1,
        Math.max(
          0,
          Math.floor(
            d.y / GRID_SPACING
          )
        )
      );

      const fluid =
        fluidGrid[
          gy * cols + gx
        ];

      if (fluid) {

        d.vx += fluid.vx * .015;
        d.vy += fluid.vy * .015;
      }

      d.vx *= .98;
      d.vy *= .98;

      d.x +=
        d.vx +
        (Math.random() - .5) * .05;

      d.y +=
        d.vy +
        (Math.random() - .5) * .05;

      if (d.x < 0) d.x = width;
      if (d.x > width) d.x = 0;

      if (d.y < 0) d.y = height;
      if (d.y > height) d.y = 0;
    }
  }

  /* DRAW */

  function draw() {

    update();

    ctx.fillStyle =
      "rgba(2,0,10,.15)";

    ctx.fillRect(
      0,
      0,
      width,
      height
    );

    /* STARS */

    for (const d of dust) {

      ctx.fillStyle =
        `rgba(255,255,255,${d.alpha})`;

      ctx.beginPath();

      ctx.arc(
        d.x,
        d.y,
        d.size,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    /* PARTICLES */

    const color =
      colors[currentShape];

    for (
      let i = 0;
      i < PARTICLE_COUNT;
      i++
    ) {

      const p = particles[i];

      ctx.fillStyle =
        `hsla(
          ${color.h + p.shift},
          ${color.s}%,
          ${color.l}%,
          .85
        )`;

      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        p.size,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  draw();

});
