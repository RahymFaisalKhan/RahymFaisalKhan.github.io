const map = document.querySelector('.map');
const svg = map.querySelector('svg');
const areas = [...map.querySelectorAll('button')];
const work = [...map.querySelectorAll('a')];
const edges = [];
let pinned = null;

for (const link of work) {
  const names = link.dataset.areas.split(' ');
  for (const button of areas) {
    if (!names.includes(button.dataset.area)) continue;
    const path = document.createElementNS(svg.namespaceURI, 'path');
    svg.append(path);
    edges.push({button, link, path});
  }
}
for (const button of areas) {
  const links = edges.filter(edge => edge.button === button).map(edge => edge.link);
  button.setAttribute('aria-label', button.textContent + ', related work: ' +
    links.map(link => link.textContent).join(', '));
  button.onclick = () => {
    pinned = pinned === button ? null : button;
    areas.forEach(area => area.setAttribute('aria-pressed', area === pinned));
    trace(pinned);
  };
}

// Match the line endings to the actual text layout, including wrapped labels.
function draw() {
  const box = svg.getBoundingClientRect();
  for (const {button,link,path} of edges) {
    const a = button.getBoundingClientRect();
    const b = link.getBoundingClientRect();
    const x = a.right - box.left, y = a.top + a.height/2 - box.top;
    const u = b.left - box.left, v = b.top + b.height/2 - box.top;
    const mid = (x+u)/2;
    path.setAttribute('d', 'M'+x+' '+y+' C'+mid+' '+y+' '+mid+' '+v+' '+u+' '+v);
  }
}
const observer = new ResizeObserver(draw);
[map,...areas,...work].forEach(el => observer.observe(el));

function trace(item) {
  map.classList.toggle('tracing', Boolean(item));
  const related = new Set();
  for (const {button,link,path} of edges) {
    const lit = item === button || item === link;
    path.classList.toggle('lit',lit);
    if (lit) {
      related.add(button);
      related.add(link);
    }
  }
  for (const el of [...areas,...work]) el.classList.toggle('lit',related.has(el));
}
for (const item of [...areas,...work]) {
  item.onpointerenter = event => { if (event.pointerType !== 'touch') trace(item); };
  item.onpointerleave = item.onblur = () => trace(pinned);
  item.onfocus = () => trace(item);
}
map.onkeydown = event => {
  if (event.key === 'Escape' && pinned) pinned.click();
};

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
