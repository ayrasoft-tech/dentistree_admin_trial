(() => {
  const canvas = document.querySelector('.contact-globe');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Simplified coastline silhouettes in longitude and latitude.
  const land = new Path2D([
    'M-17 15 L-9 30 10 37 32 31 44 12 51 11 42 -3 39 -17 32 -28 19 -35 12 -19 9 3 -10 5 Z',
    'M-10 36 L-9 44 0 44 -5 49 10 54 6 59 20 71 32 69 32 61 50 68 80 74 102 77 125 72 142 72 178 67 179 60 162 62 157 51 140 54 132 43 120 39 121 26 109 20 108 11 103 8 101 2 96 16 90 22 80 8 73 18 66 25 57 26 49 30 56 23 44 13 35 30 32 36 24 40 21 36 12 46 14 38 4 43 Z',
    'M-168 64 L-160 71 -133 70 -115 73 -93 70 -82 62 -95 58 -85 52 -75 62 -57 53 -67 44 -80 32 -81 25 -88 30 -96 27 -94 18 -84 16 -77 8 -84 9 -105 20 -117 32 -125 48 -139 59 -152 59 -164 54 Z',
    'M-81 8 L-72 13 -58 7 -50 0 -35 -7 -41 -22 -53 -34 -66 -55 -72 -50 -71 -30 -81 -6 Z',
    'M-73 78 L-55 83 -21 82 -15 73 -44 60 -52 65 Z',
    'M113 -22 L126 -14 135 -12 138 -17 143 -10 153 -26 149 -37 140 -39 132 -32 115 -35 Z',
    'M48 -13 L50 -17 46 -26 44 -22 Z M-8 50 L-5 59 1 52 Z',
    'M95 5 L106 -6 116 -8 104 -8 Z M109 1 L118 7 119 -4 111 -4 Z',
    'M130 -2 L141 -2 151 -10 135 -6 Z M130 32 L142 45 142 39 134 32 Z',
    'M166 -46 L177 -36 174 -43 Z M120 18 L126 8 122 7 Z'
  ].join(' '));

  const rad = Math.PI / 180;
  const dots = [];
  for (let lat = -55; lat <= 83; lat += 3) {
    const radius = Math.cos(lat * rad);
    for (let lon = -180; lon < 180; lon += 3 / radius) {
      if (ctx.isPointInPath(land, lon, lat)) {
        dots.push({ lon: lon * rad, radius, y: -Math.sin(lat * rad) });
      }
    }
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let angle = -50 * rad;
  let visible = false;
  let frame;
  let lastTime;

  function draw() {
    const size = canvas.width;
    ctx.setTransform(size / 2.04, 0, 0, size / 2.04, size / 2, size / 2);
    ctx.clearRect(-1.02, -1.02, 2.04, 2.04);
    ctx.rotate(0.24);
    const colors = ctx.createLinearGradient(-0.7, -0.8, 0.8, 0.6);
    colors.addColorStop(0, '#529b17');
    colors.addColorStop(1, '#098eb0');
    ctx.strokeStyle = ctx.fillStyle = colors;
    ctx.lineWidth = 0.006;
    ctx.globalAlpha = 0.46;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.stroke();

    ctx.globalAlpha = 0.19;
    ctx.beginPath();
    for (let lat = -60; lat <= 60; lat += 20) {
      const x = Math.cos(lat * rad);
      const y = Math.sin(lat * rad);
      ctx.moveTo(-x, y);
      ctx.lineTo(x, y);
    }
    for (let lon = 0; lon < 360; lon += 30) {
      const x = Math.sin(angle + lon * rad);
      ctx.moveTo(0, -1);
      ctx.ellipse(0, 0, Math.abs(x), 1, 0, -Math.PI / 2, Math.PI / 2, x < 0);
    }
    ctx.stroke();

    // Project the dots onto the sphere and fade them toward the horizon.
    for (const dot of dots) {
      const depth = dot.radius * Math.cos(dot.lon + angle);
      if (depth <= 0) continue;
      const x = dot.radius * Math.sin(dot.lon + angle);
      ctx.globalAlpha = 0.27 + 0.5 * depth;
      ctx.beginPath();
      ctx.arc(x, dot.y, 0.014, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  function rotate(time) {
    if (lastTime === undefined) lastTime = time;
    if (time - lastTime >= 1000 / 30) {
      angle -= (time - lastTime) * 2 * Math.PI / 36000;
      lastTime = time;
      draw();
    }
    frame = requestAnimationFrame(rotate);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    lastTime = undefined;
    if (visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(rotate);
  }

  new ResizeObserver(() => {
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 3));
    canvas.width = canvas.height = size;
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
  }).observe(canvas);
  motion.addEventListener('change', updateMotion);
  document.addEventListener('visibilitychange', updateMotion);
})();
