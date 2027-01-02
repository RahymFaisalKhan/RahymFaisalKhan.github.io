// Keep links fixed for touch and keyboard users. Only the surrounding mesh moves.
const map = document.querySelector('.map');
const canvas = map.querySelector('canvas');
const context = canvas.getContext('2d');
const buttons = [...map.querySelectorAll('button')];
const items = [...document.querySelectorAll('[data-topics]')];
const projects = [...document.querySelectorAll('#projects article')];
const matches = document.querySelector('.matches');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const groups = buttons.map(button => items.filter(item =>
  item.dataset.topics.split(' ').includes(button.dataset.topic)));
const hubs = buttons.map(() => ({x:0,y:0}));
const branches = [];
for (const [i,group] of groups.entries()) {
  for (let j=0;j<i;j++) {
    if (group.some(item => groups[j].includes(item))) branches.push([i,j]);
  }
}
function scatter() { return hubs.flatMap(({x,y}, group) =>
  Array.from({length: Math.min(24, 10 + groups[group].length)}, (_, i) => {
    const angle = i * 2.4 + group;
    const radius = 0.05 + (i%15) * 0.008;
    return {group, x: x + radius * Math.cos(angle), y: y + radius * Math.sin(angle)};
  }).filter(p => p.x > .01 && p.x < .99 && p.y > .01 && p.y < .99)
);
}
let points = [];
let active = -1;
let pointer;
let frame;
let visible = false;
let lastInteraction = 0;

function draw(time = 0) {
  const w = canvas.width;
  const h = canvas.height;
  const unit = Math.min(w / 380, h / 330);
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
const observer = new ResizeObserver(() => {
  const bounds = map.getBoundingClientRect();
  buttons.forEach((button,i) => {
    const rect = button.getBoundingClientRect();
    hubs[i].x = (rect.left+rect.width/2-bounds.left)/bounds.width;
    hubs[i].y = (rect.top+18-bounds.top)/bounds.height;
  });
  points = scatter();
  canvas.width = Math.round(map.clientWidth * devicePixelRatio);
  canvas.height = Math.round(map.clientHeight * devicePixelRatio);
  refresh();
});
observer.observe(map);
buttons.forEach(button => observer.observe(button));
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  refresh();
});
observer.observe(map);
buttons.forEach(button => observer.observe(button));
reduced.addEventListener('change', refresh);
map.onpointermove = event => {
  if (reduced.matches || event.pointerType === 'touch') return;
  lastInteraction = performance.now();
  if (!frame) frame = requestAnimationFrame(draw);
  const rect = map.getBoundingClientRect();
  pointer = {x: (event.clientX-rect.left)/rect.width, y: (event.clientY-rect.top)/rect.height};
};
map.onpointerleave = () => { pointer = null; refresh(); };


let selected = -1;
function highlight(i) {
  active = i;
  refresh();
}

function choose(i) {
  selected = i;
  highlight(i);
  buttons.forEach((button,j) => button.setAttribute('aria-pressed',i===j));
  matches.replaceChildren();
  if (i < 0) {
    matches.append('Select a topic to explore related work, or ');
    const all = document.createElement('a');
    all.href = '#projects';
    all.textContent = 'browse all projects ↓';
    matches.append(all);
    return;
  }
  const title = document.createElement('strong');
  title.textContent = buttons[i].textContent;
  const list = document.createElement('ul');
  for (const item of groups[i]) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + item.id;
    link.textContent = item.dataset.label || item.querySelector('h3').textContent;
    li.append(link);
    list.append(li);
  }
  matches.append(title,list);
  if (matches.getBoundingClientRect().bottom > innerHeight) {
    matches.scrollIntoView({block:'nearest', behavior:reduced.matches ? 'instant' : 'smooth'});
  }
}
buttons.forEach((button,i) => {
  button.onclick = () => choose(selected === i ? -1 : i);
  button.onpointerenter = event => { if (event.pointerType !== 'touch') highlight(i); };
  button.onfocus = () => highlight(i);
  button.onblur = button.onpointerleave = () => highlight(selected);
});
map.onkeydown = event => { if (event.key === 'Escape') choose(-1); };
choose(-1);
document.querySelector('#interests').hidden = false;

const search = document.querySelector('.search');
const field = search.querySelector('input');
const vocabulary = projects.map(project => {
  const topics = buttons.filter((_,i) => groups[i].includes(project));
  return [project.textContent,project.dataset.topics,...topics.map(t => t.textContent)]
    .join(' ').toLowerCase().split(/[^a-z0-9+#]+/);
});
function filterProjects() {
  const terms = field.value.toLowerCase().split(/[^a-z0-9+#]+/).filter(Boolean);
  let count = 0;
  projects.forEach((project,i) => {
    project.hidden = !terms.every(term => vocabulary[i].some(word => word.startsWith(term)));
    if (!project.hidden) count++;
  });
  search.querySelector('span').textContent = count ? count+' of '+projects.length : 'No matches';
}
search.hidden = false;
field.oninput = filterProjects;
filterProjects();

// Clear a conflicting search before the browser scrolls to a deep link.
function reveal(hash) {
  const target = document.getElementById(hash.slice(1));
  if (hash === '#projects' || target?.closest('article[hidden]')) {
    field.value = '';
    filterProjects();
  }
  const role = target?.querySelector(':scope > details');
  if (role) role.open = true;
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link) reveal(link.hash);
});
window.addEventListener('hashchange', () => reveal(location.hash));
reveal(location.hash);

const nav = [...document.querySelectorAll('nav a[href^="#"]:not(.brand)')];
function markSection() {
  const current = nav.filter(link => document.querySelector(link.hash).getBoundingClientRect().top < 140).pop() || nav[0];
  for (const link of nav) {
    if (link === current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll',markSection,{passive:true});
markSection();
