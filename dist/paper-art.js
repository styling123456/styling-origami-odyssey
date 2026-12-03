// Flat cutouts, turned paper edges and a single light source keep the materials alike.
export function polygon(c, color, points, edge, width = 1) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  if (color) { c.fillStyle = color; c.fill(); }
  if (edge) { c.lineWidth = width; c.strokeStyle = edge; c.stroke(); }
}

export function stroke(c, color, width, points, dash) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.lineWidth = width; c.strokeStyle = color;
  if (dash) c.setLineDash(dash);
  c.stroke();
  if (dash) c.setLineDash([]);
}

export function oval(c, color, x, y, rx, ry = rx) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = color; c.fill();
}

export function random(n) {
  let v = Math.imul(n | 0, 1597334677);
  v = Math.imul(v ^ (v >>> 16), 2246822519);
  return ((v ^ (v >>> 13)) >>> 0) / 4294967296;
}

export function twinkle(c, x, y, r, color) {
  polygon(c, color, [x, y-r, x+r*.23, y-r*.22, x+r, y, x+r*.22, y+r*.19, x, y+r, x-r*.19, y+r*.22, x-r, y, x-r*.22, y-r*.2]);
}

const goldFolds = ['#fff1a0','#ffc754','#e79a32','#ffcd57','#ffd970','#eea338','#ffe17c','#ffed99','#ffd164','#edaa3d'];
export function star(c, x, y, radius, angle = 0, shadow = true) {
  const vertices = [];
  for (let i = 0; i < 10; i++) {
    const a = angle - Math.PI/2 + i*Math.PI/5;
    const r = i % 2 ? radius*.48 : radius;
    vertices.push(Math.cos(a)*r, Math.sin(a)*r);
  }
  c.save(); c.translate(x,y);
  if (shadow) {
    c.translate(1.4,2.4); polygon(c,'#935d3d5c',vertices); c.translate(-1.4,-2.4);
  }
  polygon(c,'#ffd76b',vertices,'#a76b31',Math.max(.95,radius*.1));
  const cx = -.12*radius, cy = -.13*radius;
  for (let i=0; i<10; i++) {
    const j = (i+1)%10;
    polygon(c,goldFolds[i],[cx,cy,vertices[2*i],vertices[2*i+1],vertices[2*j],vertices[2*j+1]]);
  }
  stroke(c,'#fff8cc',Math.max(.6,radius*.06),[vertices[0],vertices[1],cx,cy,vertices[6],vertices[7]]);
  c.restore();
}

export function pine(c, x, y, size, colors, lean = 0, detailed = true) {
  c.save(); c.translate(x,y); c.scale(size,size); c.rotate(lean);
  polygon(c,colors[2],[-1.8,0,2.5,0,1,-19,-1.3,-19]);
  polygon(c,colors[0],[-15,-7,-7,-21,-11,-20,-4.7,-31,-7,-30,0,-45,7,-29,4.4,-30,12,-18,8,-20,16,-6,4,-8,0,-6]);
  polygon(c,colors[1],[0,-45,7,-29,4.4,-30,12,-18,8,-20,16,-6,3,-9,0,-6,1,-22]);
  if (detailed) {
    polygon(c,colors[1],[-10,-20,.2,-23.5,10.5,-19,3,-20,-.5,-18,-4,-19]);
    polygon(c,colors[1],[-6.2,-30.2,-.4,-32.4,5.6,-30,1.4,-30.5,-.3,-29,-3,-29.7]);
    polygon(c,'#fff6c71f',[-15,-7,-7.4,-20,.3,-22,-5,-13]);
    stroke(c,colors[2],.72,[0,-43,.6,-32,-.1,-31,1,-23,.1,-20.8,2,-9]);
    stroke(c,colors[2],.76,[-9.5,-19.7,.5,-22,8.5,-19]);
    stroke(c,colors[2],.62,[-4.7,-30.1,0,-31.7,5.8,-29.6]);
    stroke(c,colors[3] || colors[0],.65,[-10,-9.8,-3.6,-19]);
  }
  c.restore();
}

export function sprig(c,x,y,size,palette,flower = false) {
  c.save(); c.translate(x,y); c.scale(size,size);
  stroke(c,palette[1],1.2,[0,0,-.3,-5,2,-12]);
  polygon(c,palette[0],[0,-2,-6,-5.5,-9,-10,-2.5,-8.1,.4,-4]);
  polygon(c,palette[1],[0,-2,-9,-10,-4.5,-7,-.2,-4]);
  polygon(c,palette[0],[.1,-6,3.3,-12,8,-14,6.8,-9,1,-5]);
  if (flower) {
    polygon(c,'#d46f59',[2,-11,-2.4,-13,-3,-16,0,-15.7,1.1,-20,3.2,-18.5,3.5,-15.5,7.5,-17.2,7.4,-14,4.5,-11.7]);
    polygon(c,'#f2a17d',[2,-11,1.1,-20,3.2,-18.5,3.5,-15.5,7.5,-17.2,6.3,-14]);
    oval(c,'#f7cf74',2,-13,1.35);
  }
  c.restore();
}

function foxWing(c, far, wave) {
  const reach = far ? .77 : 1;
  c.save(); c.translate(2,-23); c.scale(reach,reach); c.rotate(wave);
  if (far) {
    polygon(c,'#537d78',[-2,2,10,-19,23,-32,15,-6,6,1], '#415c59', .7);
    polygon(c,'#a7c6b1',[-2,2,23,-32,7,-6]);
  } else {
    polygon(c,'#d2e4d8',[0,2,-43,-15,-29,-15,-47,-28,-20,-24,-8,-17], '#596f70',1);
    polygon(c,'#f5efcd',[-47,-28,-18,-20,0,2,-20,-24]);
    polygon(c,'#83b8a5',[-43,-15,-17,-14,0,2,-20,-9]);
    polygon(c,'#a1c8b0',[-29,-15,-47,-28,-17,-14,0,2]);
    stroke(c,'#658d7c',.9,[-42,-25,-20,-15,0,2]);
  }
  c.restore();
}

export function fox(c,p,time,squash = 0) {
  const runSpeed = Math.min(1,Math.abs(p.vx)/165);
  const stride = Math.sin(time*17.5)*runSpeed;
  const air = !p.grounded;
  const trot = p.grounded ? -Math.abs(stride)*1.8 : 0;
  c.save(); c.translate(p.x,p.y+trot); c.scale(p.face < 0 ? -1 : 1,1);
  c.scale(1+.105*squash,1-.14*squash);
  if (p.dashing) { c.translate(0,-12); c.rotate(.075); c.scale(1.1,.88); c.translate(0,12); }
  if (p.gliding) foxWing(c,true,Math.sin(time*5)*.035);
  const tail = p.grounded ? Math.sin(time*4)*.06+stride*.1 : p.gliding ? .17 : p.vy<0 ? -.12 : .13;
  c.save(); c.translate(-9,-14); c.rotate(tail);
  polygon(c,'#cc5b38',[4,2,-6,7,-24,4,-37,-7,-44,-22,-28,-18,-16,-13,-4,-7], '#a85135',.75);
  polygon(c,'#eb7945',[4,1,-5,5,-18,-2,-44,-22,-26,-18,-15,-13,-4,-7]);
  polygon(c,'#f59956',[-44,-22,-20,-11,-5,-5,3,1,-4,-7,-16,-14]);
  polygon(c,'#fff0d0',[-44,-22,-30,-18,-23,-13,-27,-13,-22,-7,-28,-8,-24,-2,-36,-8]);
  polygon(c,'#ddceae',[-44,-22,-29,-11,-22,-7,-28,-8,-24,-2,-36,-8]);
  stroke(c,'#a3563c',.75,[-28,-5,-16,1,-5,5]);
  c.restore();
  // Far pair of feet sits behind the torso. All four fold at the ankle.
  const front = air ? (p.vy<0 ? -4 : 3.4) : stride*6.1;
  const back = air ? -6.5 : -stride*5.4;
  polygon(c,'#ac553c',[-12,-12,-6,-12,-8+front*.5,-2,-13+front*.5,-1,-12+front*.45,-5]);
  polygon(c,'#673e32',[-8+front*.45,-3,-7+front*.45,-.5,-14+front*.45,-.5,-12+front*.45,-3]);
  polygon(c,'#bd5e3e',[6,-13,12,-12,13+back*.5,-2,8+back*.5,-.5,7+back*.5,-5]);
  polygon(c,'#704538',[8+back*.5,-3.6,13+back*.5,-3.6,14+back*.5,-.4,8+back*.5,-.4]);
  polygon(c,'#e57a43',[-16,-13,-13,-23,0,-28,12,-25,16,-16,11,-7,-4,-6,-13,-9], '#a65c3d',.85);
  polygon(c,'#f49450',[-13,-23,0,-28,12,-25,-1,-17,-16,-13]);
  polygon(c,'#d3663b',[-16,-13,-1,-17,-4,-6,-13,-9]);
  polygon(c,'#ffe8c3',[-1,-17,11,-21,16,-16,11,-7,0,-6,-5,-9]);
  polygon(c,'#e6c99c',[-5,-9,0,-6,11,-7,13,-12,2,-9]);
  polygon(c,'#d66b3d',[-13,-12,-6,-13,-6+back,-5,-9+back,0,-15+back,0,-11+back*.7,-4]);
  polygon(c,'#5a3d30',[-10+back*.85,-3.7,-6+back,-5,-9+back,0,-15+back,0]);
  polygon(c,'#ef8448',[5,-13,11,-13,9+front,-4,12+front,-1,7+front,.2,4+front,-3]);
  polygon(c,'#674235',[4+front,-4,9+front,-4,12+front,-1,7+front,.2,4+front,-2]);
  if (p.gliding) foxWing(c,false,Math.sin(time*5)*.06);
  // Back ear, faceted face and bright muzzle read at small mobile sizes.
  polygon(c,'#ad5a3e',[5,-29,8,-44,15,-34,15,-27], '#9b533c',.65);
  polygon(c,'#6b463d',[8,-44,10,-36,13,-32,13,-35]);
  polygon(c,'#ed874d',[-4,-29,-5,-43,4,-38,8,-34,14,-35,20,-29,24,-25,30,-23,24,-18,15,-15,6,-16,-1,-21], '#a95c3d',.85);
  polygon(c,'#f69a5b',[-5,-43,4,-38,8,-34,1,-28,-4,-29]);
  polygon(c,'#704537',[-4,-41,3,-37,1,-32]);
  polygon(c,'#dd805a',[-2.9,-39.1,1.7,-36.5,.5,-33.7]);
  polygon(c,'#df7343',[1,-28,8,-34,14,-35,12,-28,5,-21,-1,-21]);
  polygon(c,'#f89c5b',[8,-34,14,-35,20,-29,24,-25,16,-26,12,-28]);
  polygon(c,'#fff2d8',[-2,-24,6,-26,14,-21,20,-25,27,-24,30,-23,24,-18,15,-15,6,-16,0,-19,4,-19]);
  polygon(c,'#ead4b2',[6,-16,14,-18,23,-20,29,-23,24,-18,15,-15]);
  polygon(c,'#523d32',[26.7,-24.8,30.7,-23.6,28.3,-20.8,25.7,-22.3]);
  stroke(c,'#6b463a',.85,[22,-20,24.5,-20.4,27,-22.2]);
  oval(c,'#48372d',16.1,-27.8,1.85,2.05);
  oval(c,'#fff4d8',16.65,-28.55,.58);
  stroke(c,'#995539',.8,[13.7,-31,15.4,-31.4,16.6,-31.2]);
  c.restore();
}

export function balloon(c,x,y,t,held=false) {
  const swing = Math.sin(t*2.1+x*.007)*(held ? .024 : .043);
  c.save(); c.translate(x,y); c.rotate(swing);
  c.beginPath(); c.moveTo(0,14); c.bezierCurveTo(-5,23,3,31,0,40);
  c.strokeStyle='#856953'; c.lineWidth=1.35; c.stroke();
  if (!held) {
    polygon(c,'#b48158',[-4.8,37.5,5,37.5,3.8,43,-3.2,43],'#845a45',.75);
    stroke(c,'#f4d394',1,[-3.5,39.5,3.7,39.5]);
  }
  const shape=[-15,-5,-11,-15,-1,-20,9,-17,15,-9,14,1,7,11,2,15,-2,15,-12,6];
  polygon(c,'#d77665',shape,'#9e6053',.95);
  polygon(c,'#f0a08b',[-15,-5,-11,-15,-1,-20,-6,-11,-8,-4,-6,6,-2,14,-12,6]);
  polygon(c,'#f9dcaa',[-1,-20,2,-20,5,-12,6,-6,5,3,2,14,-2,15,-4,4,-5,-6,-4,-14]);
  polygon(c,'#deb48a',[2,-20,7,-16,9,-7,8,1,3,13,2,14,5,3,6,-6,5,-12]);
  polygon(c,'#cb7469',[9,-17,15,-9,14,1,7,11,2,15,8,3,11,-7]);
  polygon(c,'#986751',[-2.5,14,2.4,14,3.4,17,-2.8,17]);
  stroke(c,'#ffdeb7',1,[-11,-10,-7.8,-14,-5.1,-15.4]);
  c.restore();
}

export function inkling(c,e,t) {
  const wobble=Math.sin(t*8+e.x*.025);
  c.save(); c.translate(e.x,e.y); c.scale(1+wobble*.028,1-wobble*.028);
  oval(c,'#3c3b4733',1,-1,15,2.5);
  polygon(c,'#514657',[-11,-6,-13,-1,-10,0,-6,-2,-5,-7,5,-7,8,-1,12,0,13,-2,11,-8]);
  c.beginPath(); c.moveTo(-15,-6); c.quadraticCurveTo(-19,-9,-14,-13); c.quadraticCurveTo(-16,-20,-8,-20);
  c.quadraticCurveTo(-4,-29,2,-25); c.quadraticCurveTo(10,-27,12,-19); c.quadraticCurveTo(19,-18,16,-12);
  c.quadraticCurveTo(23,-5,14,-5); c.quadraticCurveTo(8,-2,4,-5); c.quadraticCurveTo(-2,-2,-6,-5); c.quadraticCurveTo(-12,-2,-15,-6);
  c.fillStyle='#514356'; c.fill(); c.strokeStyle='#3c3542'; c.lineWidth=1.1; c.stroke();
  polygon(c,'#685969',[-14,-13,-8,-20,2,-25,-1,-18,-8,-14]);
  polygon(c,'#413945',[2,-25,10,-22,12,-16,7,-18]);
  polygon(c,'#423747',[-12,-7,-4,-10,6,-8,16,-12,15,-6,6,-5,-1,-6,-7,-5]);
  polygon(c,'#fff0c8',[-10,-15,-2,-12.8,-3.5,-9.5,-7.7,-10]);
  polygon(c,'#fff0c8',[1.8,-12.9,10.5,-16,8.9,-10.5,4,-9.5]);
  oval(c,'#533b46',-4.8,-12,.9,1.3); oval(c,'#533b46',4.7,-12,.9,1.3);
  c.restore();
}

export function box(c,x,y,used,hop=0) {
  c.save(); c.translate(x,y-hop);
  const front=used?'#b9ac92':'#e9ae59', side=used?'#928673':'#bd7b43', top=used?'#d7ccb1':'#f8d582';
  polygon(c,side,[-19,-15,-15,-20,16,-20,20,-16,20,16,15,20,-17,20,-20,16], '#7b684d',1);
  polygon(c,front,[-19,-15,14,-15,15,17,-17,18,-19,15]);
  polygon(c,top,[-19,-15,-15,-20,16,-20,12,-15]);
  polygon(c,side,[14,-15,20,-18,20,15,15,20]);
  stroke(c,used?'#e3d6b9':'#fff0b6',1.3,[-16,12,-16,-12,10,-12]);
  stroke(c,used?'#9b8f7c':'#ce8c4d',1.1,[-13,15,12,15,12,-10]);
  if (used) {
    stroke(c,'#9d907a',1.2,[-9,6,-3,-2,0,0,6,-6]);
    stroke(c,'#d6c9ad',1.2,[-7,-7,4,7]);
  } else {
    c.beginPath(); c.moveTo(-6.5,-5.3); c.bezierCurveTo(-7.2,-12,4.4,-12.5,5.6,-6.9);
    c.bezierCurveTo(6.8,-1.2,-1.2,-1.9,-1.5,3.4);
    c.lineCap='round'; c.strokeStyle='#986039'; c.lineWidth=5; c.stroke();
    c.save(); c.translate(0,-1); c.strokeStyle='#fff2bf'; c.lineWidth=3.45; c.stroke(); c.restore();
    polygon(c,'#fff1bd',[-3.6,6,-.4,5.6,1.2,8.2,-.7,10.2,-3.5,9.3]);
  }
  c.restore();
}

export function item(c,it,time) {
  const x=it.x,y=it.y+Math.sin(time*3+it.x*.033)*1.6;
  c.save(); c.translate(x,y);
  if (it.type==='shield') {
    oval(c,'#a5e1dd55',0,0,17);
    c.beginPath(); c.arc(0,0,16,0,Math.PI*2); c.strokeStyle='#568f96'; c.lineWidth=1.7; c.stroke();
    polygon(c,'#76b4bc',[-8,-7,-1,-10,8,-7,7,1,1,7,-1,8,-7,3], '#50878e',.8);
    polygon(c,'#c7ebe0',[-7,-6,0,-8,1,7,-5,2]);
    stroke(c,'#fdfff1',1.8,[-10,-8,-7,-11,-3,-12]);
  } else if (it.type==='magnet') {
    c.rotate(.38);
    c.beginPath(); c.moveTo(-7,-8); c.lineTo(-7,0); c.bezierCurveTo(-7,11,7,11,7,0); c.lineTo(7,-8);
    c.lineWidth=8.6; c.lineCap='butt'; c.strokeStyle='#935d58'; c.stroke();
    c.lineWidth=6.4;c.strokeStyle='#dd806e';c.stroke();
    polygon(c,'#d1e6db',[-11,-10,-4,-10,-4,-5,-11,-5],'#5d7777',.65);
    polygon(c,'#d1e6db',[4,-10,11,-10,11,-5,4,-5],'#5d7777',.65);
    stroke(c,'#f6bc98',.9,[-8,-3,-8,2,-6,5]);
  } else if (it.type==='rainbow') {
    const colors=['#d98075','#ecbc70','#80aa91','#91aeba','#a99cbd'];
    for (let i=0;i<colors.length;i++) {
      c.beginPath(); c.arc(0,3,13-i*1.8,Math.PI,Math.PI*2);
      c.strokeStyle=colors[i]; c.lineWidth=2.3; c.stroke();
    }
    polygon(c,'#fbefd3',[-18,6,-15,2,-12,2,-9,0,-5,4,-4,7,-15,8], '#c9bca1',.7);
    polygon(c,'#fbefd3',[5,6,7,2,10,1,12,2,15,0,17,3,19,6,16,8,8,8],'#c9bca1',.7);
    twinkle(c,4,-12,4.1,'#ffe29c');
  } else if (it.type==='key') {
    c.rotate(.63);
    polygon(c,'#eaae50',[-4,-12,2,-14,8,-10,9,-5,6,0,2,2,2,12,-1,12,-1,9,-5,9,-5,6,-2,5,-2,2,-7,-1,-9,-6], '#a7753b',1.2);
    polygon(c,'#fff0a9',[-4,-11,2,-13,6,-10,0,-11,-5,-7,-7,-4,-8,-7]);
    polygon(c,'#685e53',[-4,-7,0,-10,4,-8,5,-5,2,-2,-2,-2,-5,-4]);
    polygon(c,'#f6d885',[-3,-6,0,-8,3,-7,3.5,-5,1,-3,-2,-3,-3.7,-4.5]);
    stroke(c,'#ffe6a0',1,[0,.4,0,9.6]);
  } else {
    c.rotate(.48);
    polygon(c,'#8eb2a4',[-6,1,-11,9,-5,6,2,11,6,11,5,2], '#5b8378',.85);
    polygon(c,'#dd7c67',[-5,-7,0,-15,6,-7,5,5,-4,6], '#9e6556',.9);
    polygon(c,'#fde2ab',[-5,-6,6,-7,5.5,-3,-4.7,-1]);
    polygon(c,'#f0ac83',[0,-15,1,-8,-5,-7]);
    polygon(c,'#f5d589',[-3,6,1,7,-1,15,-4,10,-6,11]);
    stroke(c,'#a88357',1.5,[1,7,2,15]);
    twinkle(c,2.5,16,2,'#f3bf65');
  }
  c.restore();
}
