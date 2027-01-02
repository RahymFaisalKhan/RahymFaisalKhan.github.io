const graph = document.querySelector('.map');
const topics = [...graph.querySelectorAll('.topic')];
const dialog = document.querySelector('dialog');
const title = dialog.querySelector('h2');
const content = dialog.querySelector('.content');
const next = dialog.querySelector('.next');

// The full, linkable profile is the source for each topic preview.
function preview(index) {
  const topic = topics[index];
  const items = document.querySelectorAll('#profile :is(' + topic.dataset.items + ')');
  const following = (index + 1) % topics.length;
  title.textContent = topic.querySelector('strong').textContent;
  next.textContent = topics[following].querySelector('strong').textContent + ' →';
  next.onclick = () => preview(following);
  content.replaceChildren();
  const list = document.createElement('ol');
  for (const item of items) {
    const copy = item.cloneNode(true);
    if (copy.matches('section')) {
      copy.querySelector('h2').remove();
      content.append(...copy.children);
    } else if (copy.matches('li')) {
      list.append(copy);
    } else content.append(copy);
  }
  if (list.children.length) {
    content.append(list);
    list.querySelector('details').open = true;
  }
  content.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
  content.scrollTop = 0;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('button').focus();
}
topics.forEach((topic,i) => {
  topic.setAttribute('aria-haspopup','dialog');
  topic.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    preview(i);
  };
});
dialog.querySelector('button').onclick = () => dialog.close();
dialog.querySelector('a').onclick = () => dialog.close();
dialog.onclick = event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
};

const canvas = graph.querySelector('canvas');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:740px)');
let nodes, center, pointer, active = -1, frame, started = -Infinity;
const blue = '#245ec2';

function layout() {
  const box = graph.getBoundingClientRect();
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = box.width * scale;
  canvas.height = box.height * scale;
  ctx.setTransform(scale,0,0,scale,0,0);
  function position(element) {
    const r = element.getBoundingClientRect();
    return {x:r.left-box.left+r.width/2, y:r.top-box.top+r.height/2, r:r.width/2};
  }
  center = position(graph.querySelector('.portrait'));
  nodes = topics.map(topic => position(topic.querySelector('.symbol')));
  cancelAnimationFrame(frame);
  render(performance.now());
}

function dot(p, r, color) {
  ctx.beginPath();
  ctx.arc(p.x,p.y,r,0,Math.PI*2);
  ctx.fillStyle = color;
  ctx.fill();
}

function line(a,b,color,width=1) {
  ctx.beginPath();
  ctx.moveTo(a.x,a.y);
  ctx.lineTo(b.x,b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

// Draw a small constellation around each link, leaving its label clear.
function cluster(node,index,lit) {
  const points = [];
  const span = mobile.matches ? 22 : Math.min(68, graph.clientWidth*.05);
  for (let i=0; i<19; i++) {
    const angle = (i*2.4 + index*.8);
    const radius = node.r + 7 + span * ((i*13)%19)/19;
    const p = {x:node.x + Math.cos(angle)*radius, y:node.y + Math.sin(angle)*radius};
    if (p.y > node.y+node.r+2) continue;
    if (pointer && !reduced.matches) {
      const dx = p.x-pointer.x, dy = p.y-pointer.y;
      const f = Math.max(0,1-Math.hypot(dx,dy)/85);
      p.x += dx*f*.65;
      p.y += dy*f*.65;
    }
    for (const q of points) {
      if (Math.hypot(q.x-p.x,q.y-p.y)<span*.76+8)
        line(p,q,lit?'#245ec285':'#245ec23d',.8);
    }
    points.push(p);
    dot(p,(i%4===0?3:1.8)*(mobile.matches ? .72 : 1),lit?blue:'#527fc7');
  }
}

function render(time=0) {
  if (!nodes) return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const progress = reduced.matches ? 1 : Math.min(1,Math.max(0,(time-started)/850));
  nodes.forEach((node,i) => {
    const side = i%2 ? 1 : -1;
    const lit = active===i;
    const lower = i>=4;
    const start = lower && mobile.matches ? nodes[i-2] : center;
    const dx = node.x-start.x;
    const dy = node.y-start.y;
    const bend = lower ? Math.abs(dx)*.65 : 0;
    const a = {x:start.x+dx*.46+side*bend,y:start.y+dy*.08};
    const b = {x:node.x-dx*.32+side*bend,y:node.y-dy*.12};
    if (lower && mobile.matches) {
      // Leave the name and affiliation clear on narrow screens.
      a.x = start.x + side*graph.clientWidth*.31;
      a.y = start.y;
      b.x = node.x + side*graph.clientWidth*.14;
      b.y = node.y;
    }
    ctx.beginPath();
    ctx.moveTo(start.x,start.y);
    ctx.bezierCurveTo(a.x,a.y,b.x,b.y,node.x,node.y);
    ctx.lineWidth = lit?2:1.2;
    ctx.strokeStyle = lit?blue:'#91add9';
    ctx.stroke();
    const t = lit && progress<1 ? progress : .56;
    const at = k => (1-t)**3*start[k]+3*t*(1-t)**2*a[k]+3*t*t*(1-t)*b[k]+t**3*node[k];
    dot({x:at('x'),y:at('y')},lit?4:2.8,lit?blue:'#6189c9');
    cluster(node,i,lit);
  });
  if (progress<1 && !reduced.matches) frame=requestAnimationFrame(render);
}

function select(index) {
  active=index;
  started=performance.now();
  cancelAnimationFrame(frame);
  render(started);
}
topics.forEach((link,i) => {
  link.onfocus=link.onpointerenter=()=>select(i);
  link.onblur=link.onpointerleave=()=>select(-1);
});
graph.onpointermove = event => {
  if (reduced.matches || event.pointerType==='touch') return;
  const box=graph.getBoundingClientRect();
  pointer={x:event.clientX-box.left,y:event.clientY-box.top};
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(render);
};
graph.onpointerleave = () => { pointer=null; select(-1); };
new ResizeObserver(layout).observe(graph);
mobile.addEventListener('change',layout);
