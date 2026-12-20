(function () {
  'use strict';

  const dialog = document.getElementById('workshop-details');
  const body = dialog.querySelector('.workshop-body');
  const viewport = dialog.querySelector('.brochure-viewport');
  const image = viewport.querySelector('img');
  const level = dialog.querySelector('.brochure-tools output');
  const minus = dialog.querySelector('[data-zoom="out"]');
  const plus = dialog.querySelector('[data-zoom="in"]');
  const pointers = new Map();
  const maxZoom = 6;
  let zoom = 1;
  let x = 0;
  let y = 0;
  let tap = null;

  function clamp(value, limit) {
    return Math.max(-limit, Math.min(limit, value));
  }

  function render() {
    // Keep the edges reachable, with no empty space beyond the enlarged image.
    const maxX = Math.max(0, (image.offsetWidth * zoom - viewport.clientWidth) / 2);
    const maxY = Math.max(0, (image.offsetHeight * zoom - viewport.clientHeight) / 2);
    x = clamp(x, maxX);
    y = clamp(y, maxY);
    image.style.transform = 'translate(' + x + 'px, ' + y + 'px) scale(' + zoom + ')';
    viewport.classList.toggle('zoomed', zoom > 1);
    const percent = Math.round(zoom * 100) + '%';
    if (level.value !== percent) level.value = percent;
    minus.disabled = zoom === 1;
    plus.disabled = zoom === maxZoom;
  }

  function fit() {
    zoom = 1;
    x = y = 0;
    render();
  }

  // Zoom around the cursor or pinch midpoint, in coordinates relative to the viewport centre.
  function zoomTo(value, focusX = 0, focusY = 0) {
    const next = Math.max(1, Math.min(maxZoom, value));
    x = focusX + (x - focusX) * next / zoom;
    y = focusY + (y - focusY) * next / zoom;
    zoom = next;
    render();
  }

  function point(event) {
    const rect = viewport.getBoundingClientRect();
    return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    viewport.setPointerCapture(event.pointerId);
    const start = point(event);
    tap = pointers.size ? null : start;
    pointers.set(event.pointerId, start);
  });

  viewport.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const current = point(event);
    if (tap && distance(tap, current) > 5) tap = null;
    pointers.set(event.pointerId, current);
    if (pointers.size === 2) {
      const [a, b] = pointers.values();
      const other = a === current ? b : a;
      const ratio = distance(current, other) / Math.max(1, distance(previous, other));
      x += (current.x - previous.x) / 2;
      y += (current.y - previous.y) / 2;
      zoomTo(zoom * ratio, (current.x + other.x) / 2, (current.y + other.y) / 2);
    } else if (zoom > 1) {
      x += current.x - previous.x;
      y += current.y - previous.y;
      render();
    }
  });

  function release(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (tap && event.type === 'pointerup') zoomTo(zoom > 1 ? 1 : 2, tap.x, tap.y);
    tap = null;
  }
  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('lostpointercapture', release);

  // Keep the browser from starting momentum scrolling during a pinch or a zoomed drag.
  viewport.addEventListener('touchmove', event => {
    if (event.cancelable && (event.touches.length > 1 || zoom > 1)) event.preventDefault();
  }, { passive: false });

  viewport.addEventListener('wheel', event => {
    if (body.scrollHeight > body.clientHeight && !event.ctrlKey) return;
    event.preventDefault();
    const cursor = point(event);
    zoomTo(zoom * (event.deltaY < 0 ? 1.15 : 1 / 1.15), cursor.x, cursor.y);
  }, { passive: false });

  minus.addEventListener('click', () => zoomTo(zoom - 0.5));
  plus.addEventListener('click', () => zoomTo(zoom + 0.5));
  dialog.querySelector('.brochure-fit').addEventListener('click', fit);
  dialog.querySelector('.brochure-expand').addEventListener('click', () => {
    dialog.classList.toggle('is-expanded');
    fit();
  });

  viewport.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case '+': case '=': zoomTo(zoom + 0.5); break;
      case '-': zoomTo(zoom - 0.5); break;
      case '0': fit(); break;
      case 'ArrowLeft': x += 60; render(); break;
      case 'ArrowRight': x -= 60; render(); break;
      case 'ArrowUp': y += 60; render(); break;
      case 'ArrowDown': y -= 60; render(); break;
      default: return;
    }
    event.preventDefault();
  });

  image.addEventListener('load', render);
  image.addEventListener('error', () => {
    dialog.classList.remove('is-expanded', 'has-brochure');
  });
  dialog.addEventListener('close', () => {
    pointers.clear();
    tap = null;
    image.removeAttribute('src');
    fit();
  });
  new ResizeObserver(render).observe(viewport);
  fit();
})();
