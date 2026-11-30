import { W, H, clamp } from './game.js';
import { poly } from './sprites.js';

const PAD = 12;
function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const mix = (a, b, t) => {
  const rgb = [1, 3, 5].map(i => {
    const n = parseInt(a.slice(i, i + 2), 16);
    return Math.round(n + (parseInt(b.slice(i, i + 2), 16) - n) * t);
  });
  return `rgb(${rgb.join(',')})`;
};
function surface() {
  const canvas = document.createElement('canvas');
  canvas.width = W + PAD * 2;
  canvas.height = H;
  const c = canvas.getContext('2d');
  c.translate(PAD, 0);
  return [canvas, c];
}
function line(c, x1, y1, x2, y2, color, width = 1) {
  c.strokeStyle = color; c.lineWidth = width;
  c.beginPath(); c.moveTo(Math.round(x1) + .5, Math.round(y1) + .5);
  c.lineTo(Math.round(x2) + .5, Math.round(y2) + .5); c.stroke();
}
function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function mountain(c, ridge, color, rand) {
  const pts = [];
  for (let i = 1; i < ridge.length; i++) {
    const [xa, ya] = ridge[i - 1], [xb, yb] = ridge[i];
    for (let x = xa; x < xb; x += 3) {
      const y = Math.round(ya + (yb - ya) * (x - xa) / (xb - xa) + rand() * 2);
      pts.push([x, y], [x + 3, y]);
    }
  }
  poly(c, [...pts, [660, 200], [-20, 200]], color);
}

function createSky(verticalScale = 1) {
  const [canvas, c] = surface();
  const rand = seeded(1743);
  const sky = c.createLinearGradient(0, 0, 0, 177);
  for (const [t, color] of [[0,'#10132e'],[.19,'#25204a'],[.42,'#583066'],[.63,'#aa4f83'],[.76,'#ef8198'],[.90,'#ffaf92'],[1,'#ffcc99']]) sky.addColorStop(t,color);
  c.fillStyle = sky; c.fillRect(-PAD, 0, W + PAD * 2, H);
  for (let i = 0; i < 145; i++) {
    const x = rand() * 665 - 12, y = rand() ** 1.65 * 129;
    rect(c, x, y, 1, 1, `rgba(208,220,255,${.2 + rand() * .65})`);
    if (i % 25 === 0) {
      rect(c, x - 2, y, 5, 1, '#d3b3db9c'); rect(c, x, y - 2, 1, 5, '#d3b3db9c');
      rect(c,x,y,1,1,'#f8f2f0');
    }
  }
  const sx = 530, sy = 91, radius = 30;
  c.save();c.translate(sx,sy);c.scale(1,1/verticalScale);
  const halo = c.createRadialGradient(0,0,7,0,0,72);
  halo.addColorStop(0,'#ffae8b55');halo.addColorStop(1,'#ff957800');
  c.fillStyle = halo;c.fillRect(-73,-73,146,146);
  for (let j = -radius; j <= radius; j++) {
    if (j > 2 && ((j > 16 && j % 5 < 3) || j % 5 === 0)) continue;
    const half = Math.floor(Math.sqrt(radius * radius - j * j));
    rect(c,-half,j,half*2,1,mix('#ffe4a0','#ff829b',(j+radius)/(radius*2)));
  }
  c.restore();
  for (const [cx, cy, width] of [[35,67,86],[141,86,54],[432,54,55],[596,94,105],[23,107,105],[395,104,75],[194,118,63],[563,38,61]]) {
    for (let j = 0; j < 11; j++) {
      const rx = (rand() - .5) * width, y = cy + rand() * 6;
      rect(c,cx+rx, y,4+rand()*width*.58,1+rand()*2,j%4 ? '#b967932b' : '#f69aa247');
    }
  }
  mountain(c,[[-15,127],[12,117],[27,121],[48,110],[62,114],[88,95],[104,104],[120,101],[146,123],[173,115],[195,127],[228,113],[250,119],[271,108],[301,128],[326,120],[345,107],[361,114],[395,99],[420,116],[439,112],[476,129],[509,124],[531,129],[568,113],[587,115],[608,99],[627,108],[641,101],[661,112]],'#9c6389',rand);
  mountain(c,[[-15,139],[22,123],[40,127],[72,113],[90,127],[108,122],[139,139],[160,128],[178,133],[206,123],[227,130],[251,120],[273,134],[305,129],[328,135],[356,119],[387,130],[407,127],[432,137],[461,123],[473,126],[491,118],[515,132],[538,127],[551,133],[581,124],[611,131],[640,119],[662,128]],'#80577e',rand);
  mountain(c,[[-15,142],[23,132],[61,137],[97,131],[133,144],[163,136],[205,141],[246,135],[292,144],[329,139],[366,143],[401,133],[434,139],[475,131],[511,142],[554,135],[580,143],[620,137],[662,132]],'#6c527c',rand);

  for (let layer = 0; layer < 3; layer++) {
    const base = 152 + layer * 8;
    const wall = ['#7d6484','#706184','#5c577b'][layer];
    rect(c,-PAD,base,664,40,wall);
    for (let x = -PAD; x < W + PAD;) {
      const w = 3 + Math.floor(rand() * (7 + layer * 3)), h = 2 + rand() * (10 + layer * 4);
      rect(c,x,base-h,w,h,wall);
      rect(c,x,base-h,w,1,['#ae8195','#997b94','#8b7890'][layer]);
      if (rand() < .23) rect(c,x+2,base-h-3,w*.46,3,wall);
      for (let i = 1; i < w; i+=3) for (let j = 2; j < h-1; j+=4) {
        if (rand() < .43) rect(c,x+i,base-h+j,1+layer*.4,1,rand()<.52?'#d29caa':'#a48da9');
      }
      x += w + Math.floor(rand()*3);
    }
  }
  // The old city's domes and belfry break the silhouette of the office blocks.
  for (const [x,y,k] of [[62,151,.9],[155,153,.65],[602,151,.8]]) {
    c.save();c.translate(x,y);c.scale(k,k);
    rect(c,-8,-10,16,15,'#605273');
    poly(c,[[-8,-10],[-6,-15],[-3,-18],[0,-19],[4,-17],[7,-14],[8,-10]],'#776383');
    rect(c,-1,-24,2,6,'#675773');rect(c,-3,-23,6,1,'#675773');
    c.restore();
  }
  rect(c,110,127,7,28,'#665372');rect(c,109,134,9,2,'#ac8190');rect(c,111,121,5,7,'#705a77');
  poly(c,[[110,122],[113,117],[117,122]],'#675271');rect(c,113,113,1,6,'#685372');
  return canvas;
}

const depth = (u, v) => 9.35 + u * .76 + v * 1.23;
function ground(u, v) {
  const z = depth(u,v);
  return [346 + (u * 1.56 - v * .92) * 217 / z, 139 + 1090 / z];
}
function box(u0,v0,u1,v1) {
  return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>ground(u,v));
}
function bevel(u0,v0,u1,v1,r) {
  return [[u0+r,v0],[u1-r,v0],[u1,v0+r],[u1,v1-r],[u1-r,v1],[u0+r,v1],[u0,v1-r],[u0,v0+r]].map(([u,v])=>ground(u,v));
}
function roof(c,pts,z,color) { poly(c,pts.map(([x,y])=>[x,y-z]),color); }

// Each visible face has its own affine drawing plane; windows follow the street perspective.
function volume(c,pts,base,top,face,cap) {
  for (let i=0;i<pts.length;i++) {
    const a=pts[i],b=pts[(i+1)%pts.length],w=b[0]-a[0];
    if (w < .6) continue;
    c.save();
    c.transform(1,(b[1]-a[1])/w,0,1,a[0],a[1]-top);
    face(w,top-base,i,b[1]<a[1]);
    c.restore();
  }
  roof(c,pts,top,cap);
}

const MATERIALS = [
  ['#282643','#414466','#686580','#a68caa','#303454'],
  ['#352a49','#5c4265','#8c667d','#bc91a1','#403750'],
  ['#2b2e50','#495574','#73758d','#9c9caf','#343c5d'],
  ['#362740','#62465d','#9b6877','#c18b93','#47374f'],
  ['#232c48','#394d67','#617188','#92a1af','#2a3953'],
  ['#332d4b','#5b5073','#84758f','#ad96a9','#3c3657']
];
function cityBlock(c, lot) {
  const {u,v,d,s,h,r} = lot;
  const fog=clamp((d-8)/28,0,.82);
  const tint = col => mix(col,'#9c7496',fog);
  const colors=MATERIALS[Math.floor(r()*MATERIALS.length)].map(tint);
  const x0=u-.4+r()*.13,x1=u+.39-r()*.10;
  const y0=v-.4+r()*.14,y1=v+.37-r()*.09;
  const pts = box(x0,y0,x1,y1);
  const floors = Math.max(2,Math.round(h/(s*.145)));
  const pitch = h/floors, style=r(), lit=[tint('#ffd493'),tint('#fca499'),tint('#97e8df'),tint('#afaad6')];
  volume(c,pts,0,h,(w,height,i,right)=>{
    c.fillStyle=colors[right?1:0];c.fillRect(0,0,w+.4,height+.3);
    const cols=Math.max(2,Math.floor(w/(s*.17)));
    const step=w/cols;
    for(let row=0;row<floors;row++){
      const y=row*pitch+pitch*.27;
      if(style>.55){c.fillStyle=colors[4];c.fillRect(.3,y,w-.6,Math.max(1,pitch*.45));}
      for(let col=0;col<cols;col++){
        c.fillStyle=r()<.34 ? lit[Math.floor(r()*lit.length)] : (style>.55?colors[right?1:0]:colors[4]);
        c.fillRect(col*step+step*.16,y,Math.max(.7,step*.59),Math.max(.8,pitch*.49));
      }
      if(style<.18 && !(row%2)){c.fillStyle=colors[2];c.fillRect(0,y+pitch*.53,w,Math.max(.7,pitch*.13));}
    }
    c.fillStyle=colors[3];c.fillRect(0,0,w,Math.max(.8,s*.045));
    if(s>14 && w>14){c.fillStyle=colors[2];c.fillRect(w-1.6,0,1.3,height);}
  },colors[2]);
  const variant = r();
  if(variant<.22){
    const ridge=[ground(u,y0+.025),ground(u,y1-.025)].map(([x,y])=>[x,y-h-s*.165]);
    const corners=pts.map(([x,y])=>[x,y-h]);
    poly(c,[corners[0],ridge[0],ridge[1],corners[3]],tint('#75506a'));
    poly(c,[ridge[0],corners[1],corners[2],ridge[1]],tint('#aa7886'));
    poly(c,[corners[0],corners[1],ridge[0]],colors[1]);
    line(c,...ridge[0],...ridge[1],tint('#c59392'));
    if(s>12){
      for(let k=1;k<6;k++){
        const f=k/6;
        const a=[ridge[0][0]+(corners[1][0]-ridge[0][0])*f,ridge[0][1]+(corners[1][1]-ridge[0][1])*f];
        const b=[ridge[1][0]+(corners[2][0]-ridge[1][0])*f,ridge[1][1]+(corners[2][1]-ridge[1][1])*f];
        line(c,...a,...b,'#64475d90',.7);
      }
    }
    return;
  }
  const lower=box(x0+.045,y0+.05,x1-.055,y1-.05);
  roof(c,lower,h+.6,colors[1]);
  roof(c,box(x0+.075,y0+.075,x1-.07,y1-.07),h+.75,colors[2]);
  if(variant>.8){
    for(let j=0;j<3;j++){
      const start=x0+.08+j*.16;
      roof(c,box(start,y0+.1,start+.12,y1-.12),h+1,tint('#434762'));
      const a=ground(start,y0+.1),b=ground(start+.12,y0+.1);
      line(c,a[0],a[1]-h-1,b[0],b[1]-h-1,tint('#88a4b8'));
    }
    return;
  }
  const machine=variant<.42?box(u-.23,v-.22,u+.26,v+.23):box(u-.14,v-.12,u+.14,v+.17);
  const mh=s*(variant<.42?.23:.07);
  volume(c,machine,h,h+mh,(w,hh,i,right)=>{
    c.fillStyle=colors[right?1:0];c.fillRect(0,0,w+.5,hh+.4);
  },colors[3]);
  if(s>9){
    for(let i=0;i<3;i++){
      const a=ground(u-.08+i*.055,v-.065),b=ground(u-.08+i*.055,v+.1);
      line(c,a[0],a[1]-h-mh,b[0],b[1]-h-mh,colors[1],.8);
    }
    if(r()<.3){
      const [x,y]=ground(u+.21,v+.16),ah=s*(.1+r()*.28);
      line(c,x,y-h,x,y-h-ah,colors[0]);
      if(s>15) line(c,x-2,y-h-ah+1,x+2,y-h-ah,colors[1]);
      if(ah>6)rect(c,x,y-h-ah,1,1,'#fb8b9b');
    }
  }
}

const LETTERS={E:['1111','1000','1110','1000','1111'],U:['1001','1001','1001','1001','0110'],R:['1110','1001','1110','1010','1001'],O:['0110','1001','1001','1001','0110'],P:['1110','1001','1110','1000','1000'],A:['0110','1001','1111','1001','1001']};
function europa(c) {
  const outline=bevel(-1.72,-.83,1.80,.84,.27);
  const r=seeded(610);
  volume(c,bevel(-1.89,-1.03,1.98,1.03,.22),0,8,(w,h,i,right)=>{
    c.fillStyle=right?'#68677b':'#3e445e';c.fillRect(0,0,w+.4,h);
    c.fillStyle='#92b1b8';c.fillRect(0,1,w,1.5);
  },'#9292a0');
  const height=91;
  volume(c,outline,8,height,(w,h,i,right)=>{
    c.fillStyle=right?'#466574':'#294659';c.fillRect(0,0,w+.3,h);
    const floors=14, pitch=h/floors;
    const count=Math.max(2,Math.round(w/4.5));
    const panes=['#35435f','#3a536f','#3a637a','#437c8c','#57999e','#7c9fa7','#aa94a8'];
    for(let j=0;j<floors;j++){
      for(let k=0;k<count;k++){
        const reflection=clamp(.42 + .33*Math.sin(k*.45-j*.26) + (1-j/floors)*.18 + (r()-.5)*.24,0,.99);
        let tone=panes[Math.floor(reflection*panes.length)];
        if(r()<.145)tone=r()<.5?'#dbd5ae':'#e9afa9';
        c.fillStyle=tone;c.fillRect(k*w/count+.35,j*pitch+.6,w/count-.6,pitch*.64);
      }
      c.fillStyle=right?'#8babb1':'#698493';c.fillRect(0,j*pitch+pitch*.75,w,1.1);
      c.fillStyle=right?'#47586b':'#303e55';c.fillRect(0,j*pitch+pitch*.75+1,w,.8);
    }
    for(let k=0;k<=count;k+=4){
      c.fillStyle=right?'#bcc0b3':'#889fa6';c.fillRect(k*w/count,0,1.7,h);
      c.fillStyle='#424f64';c.fillRect(k*w/count+1.7,0,1,h);
    }
    c.fillStyle='#d5c3c0';c.fillRect(0,0,w,2);
  },'#c3b9b7');
  const top=bevel(-1.76,-.88,1.84,.89,.28);
  volume(c,top,height,height+8,(w,h,i,right)=>{
    c.fillStyle=right?'#697889':'#56576e';c.fillRect(0,0,w+.5,h);
    c.fillStyle='#ffb7bd';c.fillRect(0,0,w,1.8);
    c.fillStyle='#9fede3';c.fillRect(0,h-1.6,w,1.4);
  },'#c9bbc1');
  roof(c,bevel(-1.68,-.8,1.76,.81,.26),height+8.1,'#77798c');
  roof(c,bevel(-1.60,-.72,1.68,.73,.23),height+8.4,'#aaa5b1');
  const pent=bevel(-1.04,-.43,1.29,.53,.15);
  volume(c,pent,height+8,height+20,(w,h,i,right)=>{
    c.fillStyle=right?'#6c7d8a':'#566476';c.fillRect(0,0,w+.4,h);
    c.fillStyle='#a7a5aa';c.fillRect(0,0,w,1.4);
    for(let j=4;j<w-2;j+=3){c.fillStyle='#39485f';c.fillRect(j,4,1,5);}
  },'#c8b7b9');
  for(let j=0;j<3;j++){
    const u=-.66+j*.64;
    volume(c,box(u-.16,-.18,u+.2,.22),height+20,height+24,(w,h,i,right)=>{
      c.fillStyle=right?'#7d8390':'#666a80';c.fillRect(0,0,w+.3,h);
    },'#e2ccca');
    for(let k=0;k<4;k++){
      const a=ground(u-.11+k*.067,-.12),b=ground(u-.11+k*.067,.14);
      line(c,a[0],a[1]-height-24,b[0],b[1]-height-24,'#91919f');
    }
  }
  // A hand-lettered illuminated sign is fixed to the front of the crown.
  const [a,b]=outline,w=b[0]-a[0];
  c.save();c.transform(1,(b[1]-a[1])/w,0,1,a[0],a[1]-height-8);
  const pixel=Math.min(1.65,(w-5)/32);
  const labelW=29*pixel;
  c.fillStyle='#304d62';c.fillRect((w-labelW)/2-3,-2,labelW+6,10.6);
  c.fillStyle='#c1fff6';c.fillRect((w-labelW)/2-3,8.5,labelW+6,.9);
  [...'EUROPA'].forEach((ch,n)=>LETTERS[ch].forEach((row,y)=>[...row].forEach((bit,x)=>{
    if(bit==='1'){c.fillStyle='#effff2';c.fillRect((w-labelW)/2+(n*5+x)*pixel,y*1.48-.2,pixel,1.5);}
  })));
  c.restore();
  const [ax,ay]=ground(.78,.32),by=ay-height-22;
  line(c,ax,by,ax,by-23,'#817f93',2);line(c,ax-2,by,ax,by-17,'#b4a1ad');
  line(c,ax-4,by-12,ax+4,by-12,'#8e879d');rect(c,ax,by-24,2,2,'#ff91ae');
  const [bx,yy]=ground(-1.28,.14);
  line(c,bx,yy-height-9,bx,yy-height-22,'#686d82');
  rect(c,bx-2,yy-height-21,6,1,'#d7c0c6');
}

function trees(c, u, v, s, r) {
  const [x,y]=ground(u,v),h=s*(.16+r()*.15);
  rect(c,x,y-h,h*.15,h,'#4e4256');
  const shades=['#3c4755','#435662','#526665','#667670'];
  for(let j=0;j<5;j++){
    const cx=x+(r()-.5)*h,cy=y-h-r()*.5*h,rr=h*(.38+r()*.28);
    poly(c,[[cx-rr,cy],[cx-rr*.6,cy-rr*.8],[cx,cy-rr],[cx+rr*.8,cy-rr*.6],[cx+rr,cy+rr*.3],[cx+rr*.3,cy+rr*.7],[cx-rr*.7,cy+rr*.6]],shades[j%4]);
  }
}

function palm(c,u,v,s){
  const [x,y]=ground(u,v),h=s*.77,top=y-h;
  line(c,x,y,x+1,top,'#3f384a',Math.max(1,s*.075));
  line(c,x+1,y-2,x+2,top+2,'#aa8c87',1);
  for(const [dx,dy] of [[-.40,.18],[-.47,-.02],[-.22,-.19],[.11,-.23],[.41,-.09],[.45,.15],[.17,.23]]){
    const tx=x+dx*s,ty=top+dy*s;
    poly(c,[[x+1,top+1],[(x+tx)*.5,Math.min(top,ty)-2],[tx,ty],[tx+Math.sign(dx),ty+3],[(x+tx)*.5,Math.min(top,ty)],[x+2,top+2]],dx<0?'#344d57':'#567168');
  }
}

function plaza(c) {
  const floor=box(-2.44,-1.43,2.44,1.43);
  roof(c,floor,0,'#a49ba8');
  roof(c,box(-2.40,-1.38,2.4,1.38),0,'#736d85');
  for(let u=-2.2;u<2.4;u+=.27)line(c,...ground(u,-1.37),...ground(u,1.37),'#88819680',.8);
  for(let v=-1.24;v<1.38;v+=.25)line(c,...ground(-2.39,v),...ground(2.39,v),'#97899c70',.8);
  for(let u=-2.11;u<2.2;u+=.86){
    roof(c,box(u,-1.31,u+.55,-1.16),.5,'#4c5765');
    roof(c,box(u+.02,-1.29,u+.52,-1.18),1.6,'#657863');
  }
  const base=bevel(-1.85,-.95,1.94,.97,.22);
  poly(c,[...base.map(([x,y])=>[x-12,y+6])],'#41405884');
  for(let i=0;i<6;i++){
    const a=ground(-2.43+i*.09,-1.45),b=ground(-2.43+i*.09,-1.63);
    line(c,...a,...b,'#e1c4b8',1.8);
  }
}

function oldQuarter(c,obj){
  const {u,v,s}=obj;
  const h=s*.84,body=box(u-.43,v-.44,u+.44,v+.46);
  volume(c,body,0,h,(w,hh,i,right)=>{
    c.fillStyle=right?'#998294':'#655570';c.fillRect(0,0,w+.3,hh);
    for(let n=2;n<w-1;n+=4.5){c.fillStyle='#50445d';c.fillRect(n,hh*.42,2,hh*.43);c.fillStyle='#ccad9f';c.fillRect(n,hh*.36,2,1);}
  },'#ad8b99');
  const [x,base]=ground(u+.07,v+.02),y=base-h,r=s*.52;
  poly(c,[[x-r,y],[x-r*.86,y-r*.44],[x-r*.65,y-r*.72],[x-r*.26,y-r*.94],[x,y-r*1.1],[x+r*.34,y-r*.88],[x+r*.74,y-r*.58],[x+r,y]],'#355c78');
  for(const k of [-.78,-.32,.32,.78])line(c,x,y-r,x+k*r,y,'#b3b0a7',.85);
  line(c,x-r,y,x+r,y,'#e2c29f',1.5);rect(c,x-1,y-r*1.17,3,r*.22,'#ac8d91');
  line(c,x,y-r*1.4,x,y-r,'#776279');line(c,x-2,y-r*1.31,x+2,y-r*1.31,'#776279');
  const tower=bevel(u-.46,v-.43,u-.13,v-.07,.07);
  volume(c,tower,0,h+s*1.16,(w,hh,i,right)=>{
    c.fillStyle=right?'#a18c9a':'#746780';c.fillRect(0,0,w+.4,hh);
    c.fillStyle='#51465e';c.fillRect(w*.31,2,Math.max(1,w*.37),hh*.17);
    c.fillStyle='#d5b9ac';c.fillRect(0,0,w,1.3);c.fillRect(0,hh*.25,w,1.3);c.fillRect(0,hh*.55,w,.9);
  },'#b7a3a5');
  const [bx,by]=ground(u-.3,v-.25);
  rect(c,bx-1,by-h-s*1.45,3,s*.32,'#958197');rect(c,bx,by-h-s*1.67,1,s*.26,'#ae9298');
}

function createCity() {
  const [canvas,c]=surface(),rand=seeded(91391);
  const base=c.createLinearGradient(0,161,0,H);
  base.addColorStop(0,'#84708d');base.addColorStop(.38,'#48405e');base.addColorStop(1,'#24263f');
  c.fillStyle=base;c.fillRect(-PAD,169,W+2*PAD,H-169);
  for(let i=0;i<1200;i++){
    const x=rand()*666-12,y=157+rand()*22;
    rect(c,x,y,1+rand()*6,1,rand()<.5?'#b79ca5':'#72627d');
  }
  const lots=[];
  for(let u=-27;u<43;u++)for(let v=-25;v<35;v++){
    const d=depth(u,v);
    if(d<3.6||d>36)continue;
    const [px,py]=ground(u,v);
    if(px< -110 || px>W+105 || py>H+115)continue;
    const s=192/d,r=seeded((u+33)*73856093 ^ (v+37)*19349663);
    const plaza=Math.abs(u)<=2&&Math.abs(v)<=1;
    const greenway=Math.abs(u-5.8-v*.23-Math.sin(v*.32)*1.1)<1.02;
    const park=!plaza&&(greenway || r()<.075 || (d<6.45&&Math.abs(px-335)<62));
    let h=s*(.3+r()*1.08+(d>9&&r()<.15?1.26:0));
    if(d<6)h*=.76;
    lots.push({u,v,d,s,r,h,plaza,park,greenway});
  }
  lots.sort((a,b)=>b.d-a.d);
  for(const {u,v,d,s,r,plaza:isPlaza,park,greenway} of lots){
    if(isPlaza)continue;
    const roadFog=clamp((d-7)/40,0,.7),boulevard=(u===-3||v===-2);
    const edge=boulevard?.365:.417;
    roof(c,box(u-edge,v-.408,u+.415,v+.41),0,mix('#747083','#a98197',roadFog));
    roof(c,box(u-edge+.025,v-.375,u+.385,v+.377),0,park?'#43545b':mix('#4c475f','#a08194',roadFog));
    if(greenway){
      roof(c,box(u-.46,v-.49,u+.46,v+.49),0,mix('#415654','#827389',roadFog));
      line(c,...ground(u-.19,v-.49),...ground(u+.16,v+.49),'#9a8b8b',s*.06);
    }
    if(d>22)continue;
    for(let k=0;k<3;k++){
      const a=ground(u-.5,v-.35+k*.31),b=ground(u-.5,v-.24+k*.31);
      line(c,...a,...b,'#c7ab9b88',s*.025);
      const q=ground(u-.34+k*.32,v-.5),p=ground(u-.20+k*.32,v-.5);
      line(c,...q,...p,'#d1b19d81',s*.023);
    }
    if(boulevard||r()<.37){
      const n=boulevard?4:1;
      for(let k=0;k<n;k++){
        const a=ground(u-.48+(r()-.5)*.11,v+r()*.8-.4),b=ground(u-.47,v-.1);
        const color=r()<.49?'#eac99e':'#df878e';
        rect(c,a[0],a[1]-1,s*.11,s*.072,'#43435d');rect(c,a[0]-1,a[1],s*.08,1.2,color);
        if(k===0)rect(c,b[0],b[1],s*.028,1,'#9ccac6');
      }
      plaza(c);
    }
  }
  // Paint back-to-front, including the landmark, so nearby roofs occlude its base.
  const objects=lots.filter(l=>!l.plaza);
  objects.push({d:depth(0,0),landmark:true});
  for(let u=-2.08;u<=2.26;u+=.86)objects.push({d:depth(u,-1.25),palm:true,u,v:-1.25});
  for(let v=-.7;v<=1.2;v+=.62)objects.push({d:depth(-2.14,v),palm:true,u:-2.14,v});
  for(const obj of objects.sort((a,b)=>b.d-a.d)){
    if(obj.landmark){europa(c);continue;}
    if(obj.palm){palm(c,obj.u,obj.v,192/obj.d);continue;}
    const {u,v,s,r,park}=obj;
    if(u===-3 && v===3){oldQuarter(c,obj);continue;}
    if(park){
      for(let j=0;j<(obj.greenway?9:6);j++)trees(c,u+(r()-.5)*.7,v+(r()-.5)*.7,s,r);
    }else{
      cityBlock(c,obj);
      if(s>12&&r()<.39)trees(c,u-.38,v-.34,s*.75,r);
    }
  }
  const vignette=c.createRadialGradient(320,218,122,320,215,390);
  vignette.addColorStop(0,'#120e2700');vignette.addColorStop(1,'#14112854');
  c.globalCompositeOperation='source-atop';c.fillStyle=vignette;c.fillRect(-PAD,0,664,H);
  return canvas;
}

export class City {
  constructor() {
    this.sky=createSky();
    this.city=createCity();
  }
  resize(scale){ this.sky=createSky(scale); }
  draw(c,offset){
    c.drawImage(this.sky,-PAD+Math.round(offset*.3),0);
    c.drawImage(this.city,-PAD+Math.round(offset),0);
  }
}
