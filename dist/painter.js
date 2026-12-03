import { polygon, stroke, oval, random, twinkle, star, pine, sprig, fox, balloon, inkling, box, item } from './paper-art.js';

const TAU = Math.PI*2;
const palettes = [
  {
    sky: ['#d8e2cd','#faecca','#f7dfb8'], sun: '#fae1a0', mountains: ['#acbeb0','#96aba3','#cfd4bb'],
    hills: ['#afc2a5','#90aa90','#729786'], distant: ['#85a78f','#789a87','#829684'],
    grass: ['#a3b971','#719767','#4f7856'], rock: ['#d9b584','#c39b72','#a88163','#e4c799'],
    trees: ['#76a17a','#4b7c68','#3f6856','#adc28c'], leaves: ['#99b16f','#638c60'], water:'#a6c7b4'
  },
  {
    sky: ['#a8c9bc','#dfe9d1','#eddfbd'], sun:'#f4e2ac', mountains: ['#9eb8a9','#89a89d','#bfccb3'],
    hills:['#a7bfac','#80a797','#669486'], distant:['#79a28f','#6c9286','#77998b'],
    grass:['#89af82','#629b7f','#427665'],rock:['#c7ab85','#a98e70','#8d7765','#debe91'],
    trees:['#6a9a82','#477b70','#3b665c','#9fb895'],leaves:['#7eaf84','#5f9275'],water:'#aac5b2'
  },
  {
    sky:['#abd7d9','#e4eee0','#f4e4c0'],sun:'#ffe7ab',mountains:['#abc9c0','#94b6af','#cfdbcd'],
    hills:['#a4c3b1','#95bbac','#85ac9f'],distant:['#9ab9a5','#86ad9e','#99b2a2'],
    grass:['#98b68b','#709e89','#528772'],rock:['#e1bb8d','#c6a081','#b08a71','#eed2a6'],
    trees:['#85ab91','#608d7d','#51776e','#b2c396'],leaves:['#94b78d','#659c7f'],water:'#84b6b6'
  },
  {
    sky:['#414969','#797693','#b0a1b0'],sun:'#f2dba5',mountains:['#827f9d','#6b718d','#a8a1b3'],
    hills:['#9593ae','#8685a1','#6a738e'],distant:['#80849e','#707b93','#88899d'],
    grass:['#a3afa0','#839d91','#607f78'],rock:['#b19792','#9b8287','#766976','#c5ada3'],
    trees:['#75978c','#547b79','#4d626b','#a0b59b'],leaves:['#91aba0','#718f87'],water:'#858ca5'
  }
];

function paperTexture(c) {
  const tile = c.canvas.ownerDocument.createElement('canvas');
  tile.width=144; tile.height=144;
  const tc=tile.getContext('2d');
  const image=tc.createImageData(tile.width,tile.height);
  let seed=19373;
  for (let i=0;i<image.data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const light=(seed & 128) !== 0;
    image.data[i]=light?255:83; image.data[i+1]=light?251:72; image.data[i+2]=light?226:61;
    image.data[i+3]=5+(seed>>>27);
  }
  tc.putImageData(image,0,0);
  for(let i=0;i<34;i++) {
    const x=random(i+55)*144, y=random(i+299)*144;
    stroke(tc,i%2?'#fff5d51a':'#6f685311',.62,[x,y,x+1.4+random(i+510)*4,y-.4-random(i+48)]);
  }
  return c.createPattern(tile,'repeat');
}

function cloud(c,x,y,size,night) {
  const a=[-45,5,-36,-1,-31,-1,-24,-10,-15,-12,-9,-20,2,-24,12,-22,20,-13,27,-13,38,-6,42,-1,53,2,59,8,-37,8];
  c.save();c.translate(x,y);c.scale(size,size);
  c.translate(1.3,2.3);polygon(c,night?'#62627d48':'#8caa9c42',a);c.translate(-1.3,-2.3);
  polygon(c,night?'#b7afbf':'#f6f1dc',a);
  polygon(c,night?'#c8bccb':'#fff9e6',[-31,-1,-24,-10,-15,-12,-9,-20,2,-24,12,-22,20,-13,2,-16,-10,-10,-19,-7]);
  polygon(c,night?'#a39aaf':'#e6e6d4',[-37,6,-12,1,3,2,12,-3,23,-1,32,2,42,-1,53,2,59,8,-37,8]);
  stroke(c,night?'#cdc2cf':'#fef9e6',.9,[-27,2,-16,.8,-10,1.5]);
  c.restore();
}

function distantMountains(c,v,h,p,scale,night) {
  const offset=v.x*.115, base=h*.65 - v.y*.07, step=174*scale;
  const distant=[],backOffset=v.x*.065,backStep=122*scale;
  for(let j=Math.floor(backOffset/backStep)-1;j<=(backOffset+v.w)/backStep+1;j++) {
    const xx=j*backStep-backOffset;
    const yy=base-(95+random(j*49+97)*73)*scale;
    distant.push(xx,yy,xx+backStep*.31,yy+(random(j+91)-.2)*13*scale);
  }
  distant.push(v.w+backStep,base+20,-backStep,base+20);
  c.save();c.globalAlpha=night?.40:.46;polygon(c,p.mountains[2],distant);c.restore();
  c.fillStyle=p.mountains[0]; c.fillRect(0,base,v.w,h-base+1);
  const first=Math.floor(offset/step)-2, last=Math.ceil((offset+v.w)/step)+1;
  for(let j=first;j<=last;j++) {
    const seed=j*31+112, x=j*step-offset, high=(75+random(seed+1)*83)*scale;
    const peak=x+(42+random(seed)*55)*scale, y=base-high;
    const left=peak-(99+random(seed+10)*69)*scale, right=peak+(107+random(seed+17)*74)*scale;
    const shoulder=left+(peak-left)*(.3+random(seed+12)*.18);
    polygon(c,p.mountains[0],[left,base+2,shoulder-10*scale,base-high*.43,shoulder+5*scale,base-high*.47,peak-11*scale,y+9*scale,peak,y,peak+10*scale,y+8*scale,right-(right-peak)*.47,base-high*.49,right,base+2]);
    polygon(c,p.mountains[1],[peak,y,peak+10*scale,y+8*scale,right-(right-peak)*.47,base-high*.49,right,base+2,peak+(right-peak)*.36,base+2,peak+(right-peak)*.25,base-high*.39]);
    polygon(c,p.mountains[2],[peak-(peak-left)*.32,y+high*.36,peak-11*scale,y+9*scale,peak,y,peak+10*scale,y+8*scale,peak+(right-peak)*.24,y+high*.26,peak+8*scale,y+high*.17,peak-1*scale,y+high*.22,peak-9*scale,y+high*.14]);
    c.save();c.globalAlpha=.19;
    polygon(c,p.mountains[1],[shoulder-10*scale,base-high*.43,shoulder+5*scale,base-high*.47,peak-20*scale,base-high*.17]);
    stroke(c,p.sky[1],.85,[peak-7*scale,y+high*.22,peak-14*scale,y+high*.37,peak-18*scale,y+high*.42]);
    c.restore();
    if (night) stroke(c,'#c2b5c338',.85,[peak+2*scale,y+high*.07,peak+17*scale,y+high*.29,peak+21*scale,y+high*.36]);
  }
}

function forestCanopy(c,v,scale) {
  for(let layer=0;layer<2;layer++) {
    const step=(71+layer*42)*scale, offset=v.x*(.23+layer*.11), base=v.h*(.697+layer*.105)-v.y*(.11+layer*.05);
    const shades=layer?['#79a18e','#709989','#6f9283','#a9bd9c']:['#90ad99','#86a690','#879e88'];
    for(let k=Math.floor(offset/step)-1;k<(offset+v.w)/step+1;k++) {
      for(let n=0;n<3;n++) {
        const seed=k*183+n*33+layer*21, xx=(k+.12+n*.29+random(seed+5)*.2)*step-offset;
        const yy=base+(random(seed+6)-.4)*(layer?27:17)*scale, height=(layer?54:41)+random(seed+9)*(layer?63:47);
        pine(c,xx,yy,height*scale/45,shades,(random(seed+12)-.5)*.1,layer===1);
      }
    }
    const band=c.createLinearGradient(0,base-28*scale,0,base+23*scale);
    band.addColorStop(0,'#cbdac700');band.addColorStop(.67,layer?'#c3d7bf38':'#c3d7bf59');band.addColorStop(1,'#c3d7bf00');
    c.fillStyle=band;c.fillRect(0,base-28*scale,v.w,51*scale);
  }
}

function coastalCliffs(c,v,p,scale) {
  const base=v.h*.728-v.y*.11,step=356*scale,offset=v.x*.12;
  for(let k=Math.floor(offset/step)-2;k<(offset+v.w)/step+1;k++) {
    const seed=k*29+61,x=k*step-offset,wide=(140+random(seed)*90)*scale, ht=(17+random(seed+1)*35)*scale;
    polygon(c,'#a8c3b7',[x,base,x+wide*.08,base-ht*.29,x+wide*.23,base-ht*.37,x+wide*.39,base-ht*.93,x+wide*.5,base-ht,x+wide*.67,base-ht*.82,x+wide*.79,base-ht*.77,x+wide*.96,base-ht*.13,x+wide*1.18,base+1]);
    polygon(c,'#96b3a9',[x+wide*.5,base-ht,x+wide*.67,base-ht*.82,x+wide*.79,base-ht*.77,x+wide*.96,base-ht*.13,x+wide*.79,base-ht*.24]);
    polygon(c,'#bcd0bf',[x+wide*.23,base-ht*.37,x+wide*.39,base-ht*.93,x+wide*.5,base-ht,x+wide*.42,base-ht*.65,x+wide*.34,base-ht*.29]);
    const needle=x+wide*1.43;
    polygon(c,'#96b6ad',[needle-12*scale,base,needle-7*scale,base-ht*.31,needle-5*scale,base-ht*.70,needle+2*scale,base-ht*.76,needle+8*scale,base-ht*.3,needle+9*scale,base+1]);
    stroke(c,p.sky[1],.8,[needle-8*scale,base-ht*.16,needle-3*scale,base-ht*.19,needle+6*scale,base-ht*.18]);
  }
}

function hillHeight(k,layer) {
  return .46*Math.sin(k*.81+layer*.94)+random(k*57+layer*89)*.54;
}

function hills(c,v,p,layer,scale) {
  const speed=[.16,.22,.31][layer], step=[117,94,77][layer]*scale;
  const base=v.h*[.62,.71,.8][layer]-v.y*[.09,.115,.145][layer];
  const amp=[42,42,33][layer]*scale, offset=v.x*speed;
  const first=Math.floor(offset/step)-1, last=Math.ceil((offset+v.w)/step)+1;
  const points=[];
  for(let k=first;k<=last;k++) points.push(k*step-offset,base-hillHeight(k,layer)*amp);
  const lower=points.concat([points[points.length-2],v.h+4,points[0],v.h+4]);
  polygon(c,p.hills[layer],lower);
  // Tiny paper treetops break up the machine-straight edge of each hill.
  if (layer>0) {
    const shades=layer===1?[p.hills[1],p.hills[1],p.hills[1]]:p.distant;
    for(let k=first;k<last;k++) {
      const y1=base-hillHeight(k,layer)*amp, y2=base-hillHeight(k+1,layer)*amp;
      const count=layer===1?3:4;
      for(let n=0;n<count;n++) {
        const key=k*157+n*19+layer*123, f=(n+.18+random(key)*.58)/count;
        const xx=(k+f)*step-offset, yy=y1+(y2-y1)*f;
        if(random(key+3)<.24) continue;
        const h=(layer===1?8:13)+random(key+6)*(layer===1?12:21);
        pine(c,xx,yy+2,(h/45)*scale,shades,(random(key+8)-.5)*.09,false);
      }
    }
  }
}

function windmill(c,x,y,s,t) {
  c.save(); c.translate(x,y);c.scale(s,s);
  polygon(c,'#d7ceaa',[-12,0,-7,-37,5,-40,11,-1]);
  polygon(c,'#b9b999',[1,-35,5,-40,11,-1,4,-1]);
  polygon(c,'#829987',[-11,-34,-3,-47,8,-35]);
  polygon(c,'#9eaa92',[-8,-34,-3,-47,-3,-35]);
  polygon(c,'#9aa78d',[-3,0,-3,-8,1,-10,3,-7,3,0]);
  c.translate(-2,-34); c.rotate(t*.3+.3);
  for(let n=0;n<4;n++) {
    polygon(c,'#ece1bd',[1,-2,4,-9,10,-31,3,-28,-1,-8], '#a0a88d',.65);
    stroke(c,'#b0b69a',.65,[.6,-3,4,-16,6,-27]);
    c.rotate(Math.PI/2);
  }
  oval(c,'#889984',0,0,2.4);c.restore();
}

function lighthouse(c,x,y,s,t) {
  c.save();c.translate(x,y);c.scale(s,s);
  polygon(c,'#b3b8a4',[-27,2,-14,-4,11,-4,23,3]);
  polygon(c,'#efe0bb',[-7,0,-4,-44,4,-44,8,0]);
  polygon(c,'#cca691',[-5.7,-21,6,-21,6.9,-12,-6.2,-12]);
  polygon(c,'#cca691',[-4.7,-37,4.9,-37,5.5,-30,-5.2,-30]);
  polygon(c,'#8ba49d',[-6,-44,-6,-51,6,-51,6,-44]);
  polygon(c,'#d29c83',[-9,-51,0,-59,9,-51]);
  c.fillStyle='#f5d792'; c.fillRect(-3.5,-50,5,5);
  c.globalAlpha=.12+.04*Math.sin(t*.5);
  polygon(c,'#fff1bd',[3,-49,57,-55,57,-45,3,-47]);c.restore();
}

function sea(c,v,p,scale,t) {
  const base=v.h*.716-v.y*.11;
  const gradient=c.createLinearGradient(0,base,0,v.h);
  gradient.addColorStop(0,'#b0cfca');gradient.addColorStop(1,p.water);
  c.fillStyle=gradient;c.fillRect(0,base,v.w,v.h-base);
  stroke(c,'#e3e7ce',1.5,[0,base+1,v.w,base+1]);
  for(let row=0;row<9;row++) {
    const step=(103+row*9)*scale,offset=v.x*(.13+row*.012)+t*(2+row*.2);
    for(let col=Math.floor(offset/step)-1;col<(offset+v.w)/step+1;col++) {
      const key=row*241+col*11, x=col*step-offset+random(key)*34*scale;
      const y=base+(3+row*row*1.65+random(key+3)*7)*scale;
      const w=(12+random(key+2)*(13+row*4))*scale;
      stroke(c,row%2?'#eef0d773':'#d9e6d27a',.8+row*.07,[x,y,x+w*.28,y-.65,x+w,y]);
    }
  }
  const period=640*scale,off=v.x*.19;
  for(let k=Math.floor(off/period)-1;k<(off+v.w)/period+1;k++) {
    const x=k*period+period*.58-off;
    lighthouse(c,x,base+2,.62*scale,t);
    const boat=x+period*.38,yy=base+15*scale+Math.sin(t*.8)*scale;
    polygon(c,'#789b95',[boat-12*scale,yy,boat+13*scale,yy,boat+7*scale,yy+3*scale,boat-7*scale,yy+3*scale]);
    polygon(c,'#f4e7c7',[boat,yy-1,boat,yy-19*scale,boat-10*scale,yy-1]);
    polygon(c,'#d8b69c',[boat+2*scale,yy-1,boat+2*scale,yy-14*scale,boat+9*scale,yy-1]);
  }
}

function backdrop(c,v,p,chapter,t) {
  const w=v.w,h=v.h,night=chapter===3,coast=chapter===2,scale=Math.min(1.4,Math.max(.78,h/510));
  const gradient=c.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,p.sky[0]);gradient.addColorStop(.54,p.sky[1]);gradient.addColorStop(1,p.sky[2]);
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  if(night) {
    const origin=w*.22-v.x*.018, yy=h*.19-v.y*.028;
    const points=[origin-39*scale,yy+14*scale,origin-21*scale,yy+3*scale,origin-9*scale,yy+5*scale,origin+8*scale,yy-9*scale,origin+25*scale,yy-7*scale];
    stroke(c,'#d6d4dd38',.9,points,[2.1,3.1]);
    for(let n=0;n<points.length;n+=2) {
      if(n%4===0)twinkle(c,points[n],points[n+1],2.8*scale,'#e7dcc4');
      else oval(c,'#e7dcc4',points[n],points[n+1],1.1*scale);
    }
    for(let j=0;j<Math.ceil(w/33);j++) {
      const xx=((j*83+random(j+301)*32-v.x*.035)%(w+50)+w+50)%(w+50)-25, yy=18+random(j*17+41)*h*.49;
      c.globalAlpha=.42+.30*Math.sin(t*1.3+j);
      if(j%4===0) twinkle(c,xx,yy,2.3*scale,'#f8e5b5');
      else oval(c,'#f4e5c9',xx,yy,(.6+random(j+81)*.6)*scale);
    }
    c.globalAlpha=1;
  }
  const sunX=w*.76-Math.min(w*.15,v.x*.014),sunY=h*.22-v.y*.035,rs=(night?25:32)*scale;
  oval(c,night?'#e4cda81a':'#ffefb738',sunX,sunY,rs*1.53);
  oval(c,night?'#e4cda822':'#fff2bc42',sunX,sunY,rs*1.17);
  oval(c,p.sun,sunX,sunY,rs);
  if (night) {
    oval(c,'#d8c395',sunX-rs*.26,sunY+rs*.27,rs*.14);
    oval(c,'#ddc99d',sunX+rs*.35,sunY-rs*.4,rs*.10);
  } else {
    for(let j=0;j<8;j++) {
      const a=j*TAU/8+.15;
      stroke(c,'#ebe2b0',1,[sunX+Math.cos(a)*rs*1.69,sunY+Math.sin(a)*rs*1.69,sunX+Math.cos(a)*rs*1.83,sunY+Math.sin(a)*rs*1.83]);
    }
  }
  const cloudStep=245*scale,cloudOff=v.x*.075+t*1.8;
  for(let j=Math.floor(cloudOff/cloudStep)-1;j<=(cloudOff+w)/cloudStep+1;j++) {
    const key=j*71+chapter*3;
    cloud(c,(j+.4+random(key+18)*.24)*cloudStep-cloudOff,(.21+random(key+1)*.17)*h-v.y*.05,(.55+random(key+7)*.48)*scale,night);
  }
  if(coast) {
    coastalCliffs(c,v,p,scale);sea(c,v,p,scale,t);
  }
  else {
    distantMountains(c,v,h,p,scale,night);
    hills(c,v,p,0,scale); hills(c,v,p,1,scale);
    hills(c,v,p,2,scale);
    if(chapter===1)forestCanopy(c,v,scale);
    if(!night && chapter===0) {
      const period=715*scale,off=v.x*.28;
      for(let j=Math.floor(off/period)-1;j<(off+w)/period+1;j++) {
        const xx=(j+.68)*period-off;
        windmill(c,xx,h*.675-v.y*.12,(.73+random(j+22)*.2)*scale,t);
      }
    }
    // A winding ribbon of water separates the fronts of the hills in the valley.
    const riverY=h*.90-v.y*.13;
    c.save();c.globalAlpha=chapter===1?.32:.5;
    const coords=[];
    for(let j=-1;j<Math.ceil(w/55)+2;j++) {
      const x=j*55,yy=riverY+Math.sin((x+v.x*.23)/156)*10+Math.sin((x+v.x*.23)/74)*3.5;
      coords.push(x,yy);
    }
    for(let j=coords.length-2;j>=0;j-=2) coords.push(coords[j],coords[j+1]+7+(Math.sin((coords[j]+v.x*.23)/126)+1)*4);
    polygon(c,p.water,coords);c.restore();
  }
  if(!night) {
    for(let j=0;j<3;j++) {
      const span=690*scale, ax=((w*.39+j*9*scale-v.x*.045-t*1.8)%span+span)%span;
      if(ax>w+15) continue;
      const ay=h*.255+Math.sin(j*.8+t*.61)*2*scale+j*3*scale;
      stroke(c,coast?'#688e8999':'#79958a85',1.1,[ax-3.5*scale,ay-1.7*scale,ax,ay,ax+3.4*scale,ay-2.4*scale]);
    }
  }
}

function islandPlants(c,a,p,index,t) {
  if(a.type!=='solid' || a.w<83) return;
  const w=a.w,x=a.x,y=a.y,key=index*149+31;
  if(w>121 && (random(key)>.28 || w>305)) {
    const side=random(key+3)>.5;
    const at=x+(side ? w*.77 : w*.23);
    const s=.91+random(key+5)*.83;
    pine(c,at-5,y+2,s,p.trees,Math.sin(t*.67+index)*.015-.027);
    if(w>169 && random(key+2)>.32) pine(c,at+12,y+1,s*.61,p.trees,.045);
  }
  const count=Math.min(12,Math.floor(w/22));
  for(let n=0;n<count;n++) {
    const xx=x+6+random(key+n*21+8)*(w-12);
    const size=.44+random(key+n*13+18)*.55;
    if(n%4===1) {
      polygon(c,p.grass[1],[xx-8*size,y+1,xx-9*size,y-5*size,xx-6*size,y-2*size,xx-5*size,y-9*size,xx-2*size,y-3*size,xx+2*size,y-7*size,xx+1*size,y-2*size,xx+6*size,y-4*size,xx+4*size,y+1]);
    } else sprig(c,xx,y+2,size,p.leaves,n%3===0);
  }
}

function spring(c,a,t) {
  const x=a.x+a.w/2, y=a.y, w=a.w, r=w*.5;
  c.save();c.translate(x,y);
  polygon(c,'#a79569',[-r*.63,20,-r*.38,15,r*.44,15,r*.65,20,r*.45,22,-r*.49,22]);
  stroke(c,'#557e69',3.1,[-4,18,3,15,-4,12,4,9,0,6]);
  for(let i=0;i<7;i++) {
    const b=i*TAU/7+t*.1, xx=Math.cos(b)*r*.57, yy=3+Math.sin(b)*3.7;
    polygon(c,i%2?'#df917a':'#ecaa8b',[0,5,xx-r*.38,yy+1,xx+r*.08,yy-3.3,xx+r*.32,yy-.4], '#b47762',.65);
  }
  oval(c,'#d0a253',0,2.8,r*.36,3.5);
  oval(c,'#f5d583',-1,1.2,r*.32,2.5);
  c.restore();
}

function platform(c,a,p,idx,t) {
  const x=a.x,y=a.y,w=a.w,key=idx*113+47;
  c.save();c.translate(x,y);
  if(a.type==='echo') {
    c.globalAlpha=.4+Math.max(0,Math.min(1,a.life ?? 1))*.54;
    polygon(c,'#d2d7da',[0,0,w,0,w-5,7,w-14,10,8,9], '#8e9fa9',1);
    stroke(c,'#fff0c6',2,[1,0,w-1,0]);
    for(let i=6;i<w-7;i+=17) polygon(c,i%2?'#aabbb7':'#b0a9c0',[i,1,i+12,1,i+7,7]);
    c.restore();return;
  }
  if(a.type==='fragile') {
    const life=Math.min(1,Math.max(0,a.life??1));
    if(life<.99) c.translate(Math.sin(t*49)*(1-life)*1.6,0);
    polygon(c,'#99868b',[0,0,w,0,w-2,12,w*.75,15,w*.63,12,w*.38,15,5,11]);
    polygon(c,'#d0bcb5',[0,0,w,0,w-3,7,w*.76,10,w*.51,7,4,9],'#938583',.9);
    polygon(c,'#ecdbbd',[1,0,w-1,0,w-6,4,6,4]);
    stroke(c,'#9d8790',.9,[5,5,w-6,5],[4,4]);
    for(let i=0;i<Math.max(1,w/36);i++) {
      const q=10+(w-18)*(i+.46)/Math.ceil(w/36);
      stroke(c,life<.6?'#7f646a':'#9d8984',life<.6?1.6:.85,[q,0,q+4,3,q+1,6,q+7,10]);
    }
    c.restore();return;
  }
  if(a.type==='moving') {
    polygon(c,'#668d85',[0,0,w,0,w-4,10,w*.81,18,w*.55,21,w*.23,17,4,10], '#507772',1);
    polygon(c,'#acc5a8',[1,0,w-1,0,w-6,5,5,5]);
    polygon(c,'#8aaea1',[6,6,w*.5,8,w*.4,18,w*.21,15]);
    polygon(c,'#a5bb9f',[w*.5,8,w-5,6,w*.79,15,w*.52,18]);
    stroke(c,'#e7d6aa',1.6,[4,2,w-4,2]);
    const spoke=w<65 ? [w*.5] : [w*.22,w*.78];
    for(const k of spoke) {
      stroke(c,'#877d68',1.4,[k,15,k,23]);
      const s=Math.sin(t*7+k)*8;
      polygon(c,'#c5ad8c',[k-1,23,k-s,21,k-s-4,22,k,24,k+s+3,26,k+s+4,25]);
      oval(c,'#e2cb94',k,23,1.6);
    }
    c.restore();return;
  }
  const d=(28+Math.min(56,w*.18))*(.8+random(key+7)*.38);
  const b1=w*(.15+random(key+4)*.065), b2=w*(.36+random(key)*.1), b3=w*(.62+random(key+1)*.12);
  const hull=[0,4,w,4,w-3,d*.29,w*.89,d*.51,b3,d*.76,w*.56,d*.73,b2,d,w*.26,d*.68,b1,d*.61,4,d*.28];
  c.translate(2.5,4);polygon(c,'#49655730',hull);c.translate(-2.5,-4);
  polygon(c,p.rock[1],hull,'#766b5433',.9);
  polygon(c,p.rock[0],[3,7,w*.23,8,b1,d*.61,4,d*.28]);
  polygon(c,p.rock[1],[w*.23,8,w*.49,10,b2,d,w*.26,d*.68,b1,d*.61]);
  polygon(c,p.rock[2],[w*.49,10,w*.63,9,w*.56,d*.73,b2,d]);
  polygon(c,p.rock[0],[w*.63,9,w*.78,8,b3,d*.76,w*.56,d*.73]);
  polygon(c,p.rock[2],[w*.78,8,w-2,5,w-3,d*.29,w*.89,d*.51,b3,d*.76]);
  polygon(c,p.rock[3],[4,8,w*.27,8,w*.23,14,w*.12,15,5,12]);
  polygon(c,p.rock[3],[w*.43,10,w*.87,8,w*.8,13,w*.61,12,w*.53,15]);
  // Exposed laminations and pencil hatching show the thickness of the cut bank.
  c.save();
  c.beginPath();c.moveTo(hull[0],hull[1]);
  for(let i=2;i<hull.length;i+=2)c.lineTo(hull[i],hull[i+1]);
  c.closePath();c.clip();
  let edge=[];
  const steps=Math.max(5,Math.ceil(w/25));
  for(let i=0;i<=steps;i++) {
    const xx=i*w/steps, yy=d*.24+(random(key+i*31+1)-.5)*6+Math.sin(i*.63)*3;
    edge.push(xx,yy);
  }
  let strip=edge.slice();
  for(let i=edge.length-2;i>=0;i-=2)strip.push(edge[i],edge[i+1]+1.4+random(key+i*19)*2.2);
  polygon(c,'#eacf9f88',strip);stroke(c,'#8f745d6e',.8,edge);
  edge=[];
  for(let i=0;i<=steps;i++) edge.push(i*w/steps,d*.45+(random(key+i*27+50)-.5)*8+Math.sin(i*.94)*3);
  stroke(c,'#f5ddb13f',1.2,edge);
  for(let i=0;i<Math.max(3,w/37);i++) {
    const xx=random(key+i*73+7)*w, yy=d*(.38+random(key+i*17+6)*.42);
    const count=2+Math.floor(random(i+key)*3);
    for(let n=0;n<count;n++) {
      const x1=xx+2.5*n,y1=yy+n*1.1;
      stroke(c,'#80694f32',.71,[x1,y1,x1+3+random(i+8)*4,y1-4-random(i+n+22)*3]);
    }
  }
  c.restore();
  for(let i=0;i<Math.ceil(w/33);i++) {
    const xx=7+random(key+i*3+8)*(w-14),yy=14+random(key+i*7+22)*Math.max(2,d*.18);
    stroke(c,'#816f572e',.85,[xx,yy,xx+Math.min(9,w*.1),yy+.8]);
  }
  const lip=[0,.2,w,0,w-2,7,w*.86,9,w*.78,7.5,w*.59,10,w*.42,7.8,w*.28,9.8,w*.16,7,3,8];
  polygon(c,p.grass[1],lip,p.grass[2],.85);
  polygon(c,p.grass[0],[1,.2,w-1,0,w-4,2.7,w*.72,3.8,w*.47,2.5,w*.24,4.1,3,3.8]);
  polygon(c,p.grass[0],[.6,.2,5,-3.5,w*.26,-4.3,w*.45,-3.4,w*.72,-4,w-3,-3,w-.3,.2]);
  if(w>100) {
    polygon(c,'#d8d99a73',[7,-3,w*.25,-3.6,w*.43,-2.8,w*.24,-1.5]);
    polygon(c,'#54794c38',[w*.55,-2.3,w*.71,-3,w*.81,-2.2,w*.72,-.7]);
  }
  for(let i=0;i<Math.max(2,w/48);i++) {
    const xx=8+random(i*17+key+30)*(w-18), len=5+random(i*9+key+32)*9;
    polygon(c,p.grass[2],[xx,7,xx+len,6,xx+len*.73,8.6,xx+len*.5,8]);
    stroke(c,'#e7e3aa67',.82,[xx+2,2.5,xx+len*.92,2.2]);
  }
  stroke(c,'#e2dc9e',1.25,[1,.2,w*.24,.4,w*.52,-.2,w-1,0]);
  if(w>80 && random(key+32)>.36) {
    const xx=b1+6,yy=d*.65+9+Math.sin(t*1.1+idx)*1.4;
    polygon(c,p.rock[1],[xx-3,yy,xx+3,yy-2,xx+1,yy+4]);
    polygon(c,p.rock[3],[xx-3,yy,xx+3,yy-2,xx+1,yy+.8]);
  }
  c.restore();
}

function wind(c,b,t,night) {
  const tint=night?'#d5e3e0':'#e3f1cb', edge=night?'#b5d6d0':'#83b69c';
  c.save();c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();
  const baseY=b.y+b.h;
  const g=c.createLinearGradient(0,b.y,0,baseY);
  g.addColorStop(0,'#e1f3cc00');g.addColorStop(.62,night?'#d2e9de0f':'#ebf9c917');g.addColorStop(1,night?'#c9e9d735':'#e2efba49');
  c.fillStyle=g;c.fillRect(b.x,b.y,b.w,b.h);
  for(let i=0;i<5;i++) {
    const x=b.x+(i+.5)*b.w/5;
    const yy=baseY-((t*(28+i*1.4)+i*37)%Math.max(1,b.h-6));
    c.globalAlpha=.32+.17*Math.sin(i+yy*.025);
    c.beginPath();c.moveTo(x,yy+26);c.bezierCurveTo(x+5,yy+18,x-5,yy+8,x,yy);
    c.strokeStyle=edge;c.lineWidth=i%2?1.3:1;c.stroke();
    stroke(c,tint,1.6,[x-3.4,yy+4,x,yy,x+3.5,yy+3.5]);
  }
  c.globalAlpha=.62;stroke(c,edge,1.3,[b.x+6,baseY-5,b.x+b.w*.32,baseY-6,b.x+b.w*.8,baseY-6,b.x+b.w-6,baseY-5],[5,5]);c.restore();
}

function checkpoint(c,check,time) {
  const {x,y,active}=check, flutter=Math.sin(time*3.5+x*.016)*2;
  c.save();c.translate(x,y);
  oval(c,'#314c412d',3,-1,11,2.3);
  polygon(c,'#a39572',[-1.6,0,-1.2,-52,1.3,-52,1.8,0]);
  polygon(c,active?'#639686':'#d8cbb0',[1,-48,13,-51,24,-48,29,-48+flutter,23,-41+flutter,29,-37+flutter,16,-36,8,-39,1,-37],active?'#4a796d':'#a79878',.9);
  polygon(c,active?'#93b69b':'#ede1bf',[1,-48,13,-51,11,-40,1,-37]);
  if(active) stroke(c,'#fff1c6',1.5,[6,-44,8,-42,12,-46]);
  else polygon(c,'#ac9e81',[6,-44,9,-47,12,-44,9,-41]);
  oval(c,active?'#efcb72':'#c0ab80',0,-53,2.6);c.restore();
}

function finish(c,x,y,t) {
  const f=Math.sin(t*3.4)*2;
  c.save();c.translate(x,y);
  oval(c,'#314c413d',4,-1,14,2.75);
  polygon(c,'#9a8663',[-2.6,0,-2,-79,1.5,-79,3,0]);stroke(c,'#dbc498',.9,[-1,-1,-1,-77]);
  polygon(c,'#f2cc79',[1,-74,13,-79,28,-76,40,-77+f,34,-66+f,39,-58+f,28,-57,14,-59,1,-54], '#aa8352',1);
  polygon(c,'#fff0b2',[1,-74,13,-79,14,-59,1,-54]);
  for(let row=0;row<2;row++) for(let col=0;col<4;col++) {
    if((row+col)%2)continue;
    const xx=3+col*6.4, slope=col<2?-2:1, yy=-71+row*6.7+ (col<2?-col*2:(col-2)*1.5-2.4);
    polygon(c,'#657f6a',[xx,yy,xx+6,yy+slope,xx+6.3,yy+5.7+slope,xx,yy+5.7]);
  }
  polygon(c,'#d47b65',[1,-56,15,-59,23,-53+f,16,-52,14,-49,8,-53,1,-52]);
  star(c,-.3,-83,7,.1,false);
  c.restore();
}

function danger(c,b,t) {
  const radius=b.radius??47, f=Math.max(0,Math.min(1,1-b.t/(b.duration||1)));
  if(b.phase==='warning'||b.phase==='fall') {
    const beat=(Math.sin(t*(b.phase==='fall'?20:10))+1)*.5;
    c.save();c.translate(b.x,b.targetY);
    oval(c,'#d6665030',0,-1,radius,6);
    c.beginPath();c.ellipse(0,-1,radius,6,0,0,TAU);c.lineWidth=1.4;c.strokeStyle='#aa4e45';c.setLineDash([5,3]);c.stroke();c.setLineDash([]);
    stroke(c,'#bb6651',1.5,[-7,-4,7,2]);stroke(c,'#bb6651',1.5,[-7,2,7,-4]);
    stroke(c,'#c55f4d',1,[-radius,-6,-radius,-1]);stroke(c,'#c55f4d',1,[radius,-6,radius,-1]);
    if (b.phase==='warning') {
      c.globalAlpha=.30+.36*beat;
      stroke(c,'#e98061',1.8,[0,-20,0,-6],[2,3]);c.globalAlpha=1;
      const ty=-30-beat*2;
      polygon(c,'#d87961',[-8,ty+3,0,ty-10,8,ty+3], '#9b554b',.9);
      stroke(c,'#fff1c9',1.65,[0,ty-5.4,0,ty-1.2]);oval(c,'#fff1c9',0,ty+1,1);
      c.beginPath();c.ellipse(0,-1,Math.max(2,radius*f),3.4,0,0,TAU);c.lineWidth=1.4;c.strokeStyle='#d67854';c.stroke();
    }
    c.restore();
  }
  if(b.phase==='fall') {
    c.save();c.translate(b.x,b.y);
    polygon(c,'#dfb57588',[-4,-6,-8,-22,-3,-18,-1,-31,2,-19,6,-23,4,-7]);
    polygon(c,'#dd876b',[-5,-10,-9,-15,-8,-4,-4,0,4,-1,8,-8,7,-15,3,-11], '#a5675b',.8);
    polygon(c,'#514957',[-6,-10,5,-10,8,1,5,8,1,12,-4,9,-8,3], '#403c48',1);
    polygon(c,'#81717a',[-6,-10,0,-10,1,11,-4,8,-7,2]);
    polygon(c,'#e4aa81',[-7,-3,7,-3,7,0,-7,0]);c.restore();
  }
  if(b.phase==='blast') {
    c.save();c.translate(b.x,b.targetY);
    c.globalAlpha=1-f*.8;
    c.beginPath();c.arc(0,0,radius,Math.PI,TAU);c.strokeStyle='#d7855b';c.lineWidth=2.2;c.stroke();
    const r=radius*(.32+f*.65),points=[];
    for(let j=0;j<=14;j++) {
      const a=Math.PI+j*Math.PI/14,rr=r*(j%2?.7:1);
      points.push(Math.cos(a)*rr,Math.sin(a)*rr);
    }
    polygon(c,'#f2b56f77',points);
    for(let i=0;i<5;i++) {
      const a=Math.PI+(i+.5)*Math.PI/5, px=Math.cos(a)*r*.76, py=Math.sin(a)*r*.76;
      stroke(c,'#bc755d',1.7,[px,py,px+Math.cos(a)*6,py+Math.sin(a)*6]);
    }
    c.restore();
  }
}

const confetti = ['#e78d71','#ebbf69','#8fb7a0','#b19eb9','#93bdbe','#f5dca1'];
const streakHues=['#ecc668','#efaa70','#e59a8e','#a1c8aa','#91c5c8','#c2a9d0'];
const burstColors = {
  star:['#fff0b0','#ecc668','#f8db83'], key:['#fff0b0','#f6cc74'], item:['#e7e8c4','#92b9a6','#e8c78a'],
  land:['#c9b78e','#c4b393'],jump:['#cec09e','#e2ceb1'],double:['#bddbc9','#f4dfb9'],
  dash:['#c0d9cf','#f2d7ac'],stomp:['#7e7080','#a698a5'],spring:['#f3b19a','#d59889','#c2cca0'],
  shield:['#e0f5eb','#98c7c4'],break:['#ae99a1','#d8c4ba'],box:['#f5d48d','#e5ab69'],
  balloon:['#f0ccab','#df9e8f'],bridge:['#c8c8db','#e4dec3'],blast:['#e3a175','#e6bb82']
};

function effects() {
  let scraps=[], pulses=[], tick=0, salt=23;
  const clear=()=>{scraps=[];pulses=[];tick=0;};
  function add(e) {
    if(!Number.isFinite(e.x)||!Number.isFinite(e.y)) return;
    const type=e.type;
    const streak=type==='star'?Math.min(5,Math.max(0,(Number(e.value)||1)-1)):0;
    const count={star:4+streak,key:9,item:11,land:4,jump:4,double:8,dash:6,fire:43,win:54,stomp:8,clear:9,spring:8,shield:13,check:12,break:11,box:6,balloon:5,bridge:6,respawn:8,dodge:4,blast:8}[type]||0;
    if(!count)return;
    const colors=burstColors[type]||confetti, wide=type==='fire'||type==='win', floor=type==='land'||type==='jump';
    const decorY=type==='win'?-15:type==='jump'?18:0;
    salt+=count+67;
    for(let i=0;i<count;i++) {
      const n=salt*47+i*21, fraction=(i+random(n)*.65)/count;
      const a=wide ? -Math.PI+TAU*fraction : floor ? (i%2?-.25:-Math.PI+.2)-random(n)*.12 : -Math.PI*fraction;
      const speed=wide?77+random(n+2)*145:floor?32+random(n+2)*43:25+random(n+2)*62;
      const life=wide?.54+random(n+3)*.45:.23+random(n+3)*.31;
      scraps.push({x:e.x,y:e.y+decorY,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-(wide?30:8),g:wide?85:floor?50:113,
        r:wide?2+random(n+5)*2.4:1.1+random(n+5)*1.6+streak*.10,spin:(random(n+6)-.5)*12,a:a,life,until:tick+life,
        color:streak && i%3!==0?streakHues[(streak+i%2)%streakHues.length]:colors[i%colors.length],kind:floor?'dust':(type==='star'&&i%2?'spark':'fold')});
    }
    if(scraps.length>150) scraps.splice(0,scraps.length-150);
    const pulseLife={land:.16,box:.21,fire:.45,win:.69,shield:.31,respawn:.42,star:.51,check:.47,double:.24};
    if(pulseLife[type]) {
      pulses.push({type,x:e.x,y:e.y+decorY,value:e.value,span:pulseLife[type],start:tick});
      if(pulses.length>22) pulses.shift();
    }
  }
  function update(dt,events) {
    tick+=dt;
    scraps=scraps.filter(s=>s.until>tick);
    pulses=pulses.filter(q=>tick-q.start<q.span);
    for(const s of scraps) {s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=s.g*dt;s.a+=s.spin*dt;}
    for(const e of events) add(e);
  }
  function force(type,x,y,maxDistance) {
    for(let i=pulses.length-1;i>=0;i--) {
      const p=pulses[i];
      if(p.type===type&&Math.abs(p.x-x)<maxDistance&&Math.abs(p.y-y)<maxDistance) return Math.sin(Math.PI*(tick-p.start)/p.span);
    }
    return 0;
  }
  function draw(c) {
    c.save();
    for(const p of pulses) {
      const age=(tick-p.start)/p.span, alpha=1-age;
      c.globalAlpha=alpha*.84;
      if(p.type==='star' && Number(p.value)>=3) {
        c.save();c.translate(p.x+1,p.y-12-age*13);
        c.font='bold '+(10+Math.min(4,p.value-2))+'px system-ui, sans-serif';c.lineWidth=2.6;c.strokeStyle='#fff2c8';c.textAlign='center';
        c.strokeText('×'+p.value,0,0);c.fillStyle='#8c623c';c.fillText('×'+p.value,0,0);c.restore();
      }
      if(p.type==='fire'||p.type==='win') {
        const rad=(p.type==='fire'?(Number(p.value)||170):68)*(.12+Math.sqrt(age)*.88);
        for(let j=0;j<12;j++) {
          const a=(j+.22)*TAU/12, dx=Math.cos(a),dy=Math.sin(a);
          stroke(c,confetti[j%confetti.length],1.5,[p.x+dx*rad*.79,p.y+dy*rad*.79,p.x+dx*rad,p.y+dy*rad]);
        }
      } else if(p.type==='shield'||p.type==='respawn'||p.type==='double'||p.type==='check') {
        c.beginPath();c.ellipse(p.x,p.y,p.type==='check'?11+age*23:7+age*25,p.type==='double'?3+age*7:7+age*22,0,0,TAU);
        c.strokeStyle=p.type==='check'?'#efd18b':'#c5e7d8';c.lineWidth=1.45;c.stroke();
      }
    }
    for(const s of scraps) {
      c.globalAlpha=Math.min(.95,(s.until-tick)/s.life*1.7);
      if(s.kind==='spark') twinkle(c,s.x,s.y,s.r*1.4,s.color);
      else if(s.kind==='dust') oval(c,s.color,s.x,s.y,s.r*1.8,s.r*.72);
      else {
        const dx=Math.cos(s.a)*s.r,dy=Math.sin(s.a)*s.r,wx=-dy*.55,wy=dx*.55;
        polygon(c,s.color,[s.x-dx*.9+wx,s.y-dy*.9+wy,s.x+dx,s.y+dy,s.x+dx*.5-wx,s.y+dy*.5-wy,s.x-dx,s.y-dy]);
      }
    }
    c.restore();
  }
  return {clear,update,draw,force};
}

function foxAuras(c,run,t,front) {
  const pl=run.player,x=pl.x,y=pl.y-22;
  if(!front && (pl.dashing||run.rainbow>0)) {
    c.save();
    const cols=pl.dashing?['#a5d0c0','#f2d8a8','#c5c6b0']:confetti;
    for(let i=0;i<cols.length;i++) {
      const dist=13+i*5, phase=Math.sin(t*8+i*.8);
      c.globalAlpha=(pl.dashing?.59:.42)*(1-i/(cols.length*1.6));
      polygon(c,cols[i],[x-pl.face*dist,y-7+i*2.4,x-pl.face*(dist+8),y-8+i*2.5+phase,x-pl.face*(dist+16),y-5+i*2.8+phase,x-pl.face*dist,y-4+i*2.4]);
    }
    c.restore();
  }
  if(run.shield && front) {
    c.save();c.translate(x,y);
    const rr=27+.55*Math.sin(t*3);
    oval(c,'#bdebe51d',0,0,rr+2.5,rr);
    c.beginPath();c.ellipse(0,0,rr+2.5,rr,0,0,TAU);c.strokeStyle='#7cb9b9';c.lineWidth=1.55;c.stroke();
    c.beginPath();c.ellipse(0,0,rr-.1,rr-2,0,3.68,4.39);c.strokeStyle='#eef7de';c.lineWidth=2.1;c.stroke();
    c.restore();
  }
  if(run.rainbow>0 && front) {
    for(let i=0;i<4;i++) {
      const a=t*2.2+i*TAU/4;
      twinkle(c,x+Math.cos(a)*25,y+Math.sin(a)*23,2.7+Math.sin(a)*.6,confetti[i]);
    }
  }
}

export function createPainter(canvas) {
  const c=canvas.getContext('2d'), grain=paperTexture(c), particles=effects();
  let lastRun, lastTime, lastElapsed=-1;
  function draw(run,view,time,events=[]) {
    if(!run||!view.w||!view.h||!canvas.width||!canvas.height) return;
    if(run!==lastRun || run.elapsed<lastElapsed) { particles.clear(); lastTime=time; lastRun=run; }
    const dt=Math.max(0,Math.min(.08,time-(lastTime??time)));
    particles.update(dt,events);
    lastTime=time;lastElapsed=run.elapsed;
    const p=palettes[run.chapter]||palettes[0], pl=run.player;
    const left=view.x-80,right=view.x+view.w+80, minY=view.y-90, maxY=view.y+view.h+80;
    const across=(a)=>a.x<=right && a.x+(a.w||0)>=left;
    const visible=(a)=>across(a)&&a.y>=minY&&a.y<=maxY;
    c.setTransform(canvas.width/view.w,0,0,canvas.height/view.h,0,0);
    c.globalAlpha=1;c.lineJoin='round';c.lineCap='round';
    backdrop(c,view,p,run.chapter,time);
    c.save();c.translate(-view.x,-view.y);
    for(const w of run.winds) if(across(w)) wind(c,w,time,run.chapter===3);
    for(let i=0;i<run.platforms.length;i++) {
      const a=run.platforms[i];
      if(a.active!==false && visible(a)) islandPlants(c,a,p,i,time);
    }
    for(const check of run.checks) if(visible(check)) checkpoint(c,check,time);
    const finishX=run.level.finishX;
    if(finishX>left-50 && finishX<right) {
      finish(c,finishX,run.level.finishY,time);
    }
    for(let i=0;i<run.platforms.length;i++) {
      const a=run.platforms[i];
      if(a.active!==false && a.type!=='spring' && visible(a)) platform(c,a,p,i,time);
    }
    for(const a of run.platforms) if(a.type==='spring' && a.active!==false && visible(a)) spring(c,a,time);
    for(const b of run.balloons) if(!b.used && visible(b)) balloon(c,b.x,b.y,time);
    for(const b of run.boxes) if(visible(b)) box(c,b.x,b.y,b.used,particles.force('box',b.x,b.y,24)*6);
    for(const s of run.stars) if(!s.taken && visible(s)) {
      const phase=time*3.05+s.x*.025+s.y*.01, yy=s.y+Math.sin(phase)*2;
      star(c,s.x,yy,10.8+Math.sin(phase*.7)*.35,Math.sin(phase)*.085);
      const glint=Math.sin(phase*.87);
      if(glint>.58) twinkle(c,s.x+10.5,yy-9,1.0+(glint-.58)*4.5,'#fff8d3');
    }
    for(const i of run.items) if(!i.taken && visible(i)) item(c,i,time);
    for(const e of run.enemies) if(e.alive!==false && visible(e)) inkling(c,e,time);
    if(pl.balloon) balloon(c,pl.x,pl.y-78,time,true);
    if(pl.grounded) oval(c,'#374e4033',pl.x-1,pl.y+.8,16,2.7);
    foxAuras(c,run,time,false);
    c.save();
    if(pl.invuln>0 && !run.rainbow) c.globalAlpha=.72+.28*(.5+.5*Math.sin(time*28));
    fox(c,pl,time,particles.force('land',pl.x,pl.y,28));
    c.restore();
    foxAuras(c,run,time,true);
    particles.draw(c);
    // Alerts stay in front of decorative scraps and away from the HUD.
    for(const b of run.bombs) if(across(b)) danger(c,b,time);
    c.restore();
    if(grain) {c.globalAlpha=.31;c.fillStyle=grain;c.fillRect(0,0,view.w,view.h);c.globalAlpha=1;}
  }
  return {draw};
}
