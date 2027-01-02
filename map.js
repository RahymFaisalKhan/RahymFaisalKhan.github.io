// Keep links fixed for touch and keyboard users. Only the surrounding mesh moves.
const map = document.querySelector('.map');
const canvas = map.querySelector('canvas');
const context = canvas.getContext('2d');
const links = [...map.querySelectorAll('a')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const hubs = links.map(link => ({
  x: parseFloat(link.style.left) / 100,
  y: parseFloat(link.style.top) / 100
}));
const branches = [[0,1],[0,2],[0,3],[1,3],[1,4],[2,3],[2,5],[3,4],[3,5],[3,6],[4,6],[5,6]];
const points = hubs.flatMap(({x,y}, group) =>
  Array.from({length: 14}, (_, i) => {
    const angle = i * 2.4 + group;
    const radius = 0.055 + i * 0.008;
    return {group, x: x + radius * Math.cos(angle), y: y + radius * Math.sin(angle)};
  }).filter(p => p.x > .01 && p.x < .99 && p.y > .01 && p.y < .99)
);
let active = -1;
let pointer;
let frame;
let visible = false;
let lastInteraction = 0;

function draw(time = 0) {
  const w = canvas.width;
  const h = canvas.height;
  const unit = w / 430;
  context.clearRect(0, 0, w, h);
  function line(a, b, color, weight) {
    context.strokeStyle = color;
    context.lineWidth = weight * unit;
    context.beginPath();
    context.moveTo(a.x * w, a.y * h);
    context.lineTo(b.x * w, b.y * h);
    context.stroke();
  }
  for (const [a,b] of branches) {
    const highlighted = active === a || active === b;
    line(hubs[a], hubs[b], highlighted ? '#b34320' : '#2047aa66', highlighted ? 1.8 : 1);
  }
  const mesh = points.map((p, i) => {
    if (reduced.matches) return p;
    const phase = time * .00055 + i;
    let x = p.x + .013 * Math.sin(phase);
    let y = p.y + .014 * Math.cos(phase * 1.3);
    if (pointer) {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const force = Math.max(0, 1 - Math.hypot(dx, dy) / .23);
      x += force * dx;
      y += force * dy;
    }
    return {x, y, group: p.group};
  });
  mesh.forEach((p,i) => {
    const selected = p.group === active;
    const ink = selected ? '#a43a16' : '#2047aa';
    line(p, hubs[p.group], ink + '40', .8);
    for (let j = 0; j < i; j++) {
      const q = mesh[j];
      if ((p.x-q.x)**2 + (p.y-q.y)**2 < .014)
        line(p, q, ink + '44', .8);
    }
    context.fillStyle = ink;
    context.beginPath();
    context.arc(p.x*w, p.y*h, (1.5 + i%4 * .45)*unit, 0, Math.PI*2);
    context.fill();
  });
  frame = null;
  if (visible && !reduced.matches && time - lastInteraction < 4000)
    frame = requestAnimationFrame(draw);
}

function refresh() {
  cancelAnimationFrame(frame);
  lastInteraction = performance.now();
  draw(lastInteraction);
}
new ResizeObserver(() => {
  canvas.width = Math.round(map.clientWidth * devicePixelRatio);
  canvas.height = Math.round(map.clientHeight * devicePixelRatio);
  refresh();
}).observe(map);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  refresh();
}).observe(map);
reduced.addEventListener('change', refresh);
map.onpointermove = event => {
  if (reduced.matches) return;
  lastInteraction = performance.now();
  if (!frame) frame = requestAnimationFrame(draw);
  const rect = map.getBoundingClientRect();
  pointer = {x: (event.clientX-rect.left)/rect.width, y: (event.clientY-rect.top)/rect.height};
};
map.onpointerleave = () => { pointer = null; refresh(); };

function highlight(index) {
  active = index;
  links.forEach((link,i) => link.classList.toggle('active', i === index));
  refresh();
}
for (const link of [...links, ...document.querySelectorAll('header nav a')]) {
  const index = links.findIndex(node => node.hash === link.hash);
  if (index < 0) continue;
  link.onpointerenter = link.onfocus = () => highlight(index);
  link.onpointerleave = link.onblur = () => highlight(-1);
}

// Follow the section currently being read.
const sections = [...document.querySelectorAll('main section')];
const navigation = [...document.querySelectorAll('nav a')];
function markSection() {
  const current = sections.filter(section => section.getBoundingClientRect().top <= 100).pop() || sections[0];
  for (const link of navigation) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll', markSection, {passive: true});
markSection();
