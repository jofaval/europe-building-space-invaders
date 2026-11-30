import { City } from './city.js';
import { W, H, PLAYER_Y } from './game.js';
import { drawEnemy, drawShip, ENEMY_COLORS } from './sprites.js';

function glow(radius, color) {
  const s=document.createElement('canvas');
  s.width=s.height=radius*2;
  const c=s.getContext('2d'),g=c.createRadialGradient(radius,radius,0,radius,radius,radius);
  g.addColorStop(0,`${color}b0`);g.addColorStop(.4,`${color}39`);g.addColorStop(1,`${color}00`);
  c.fillStyle=g;c.fillRect(0,0,s.width,s.height);
  return s;
}

export class Renderer {
  constructor(canvas, game) {
    this.c=canvas.getContext('2d',{alpha:false});
    this.c.imageSmoothingEnabled=false;
    this.game=game;
    this.city=new City();
    this.t=1.5;
    this.motion=matchMedia('(prefers-reduced-motion: reduce)');
    this.shine=[glow(22,'#43e4e6'),glow(22,'#ae6aee'),glow(22,'#ff6795')];
    this.clear();
    this.sy=1;
    this.resize=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      if(width<1||height<1)return;
      const h=Math.round(W*height/width);
      if(canvas.height!==h){
        canvas.height=h;this.sy=h/H;this.c.imageSmoothingEnabled=false;
        this.city.resize(this.sy);
        this.draw(0);
      }
    });
    this.resize.observe(canvas.parentElement);
  }
  clear(){
    this.dust=[];this.rings=[];this.words=[];this.shake=0;this.banner=null;
  }
  burst(x,y,type,big=false){
    const n=big?38:22,colors=[ENEMY_COLORS[type],'#fff4d8','#ffb68f',ENEMY_COLORS[type]];
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2,speed=(18+Math.random()*65)*(big?1.35:1);
      const life=.22+Math.random()*.38;
      this.dust.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life,max:life,size:1+Math.floor(Math.random()*3),color:colors[i%4]});
    }
    this.rings.push({x,y,type,life:.27,big});
    this.shake=big?2.8:.65;
  }
  onEvent(kind,data){
    if(kind==='start'){this.clear();return;}
    if(kind==='wave'||kind==='clear'){
      this.banner={text:kind==='clear'?'SECTOR DESPEJADO':`OLEADA ${String(this.game.wave).padStart(2,'0')}`,life:1.55};return;
    }
    if(kind==='kill'){
      this.burst(data.x,data.y,data.type);
      this.words.push({x:data.x,y:data.y-8,text:`+${data.points}`,life:.66});
    }
    if(kind==='hit')this.burst(data.x,data.y,2,true);
    if(kind==='shot')this.rings.push({x:data.x,y:data.y,type:0,life:.065,muzzle:true});
  }
  bolt(x,y,enemy=false){
    const c=this.c;
    x=Math.round(x);y=Math.round(y*this.sy);
    c.drawImage(this.shine[enemy?2:0],x-8,y-10,16,24);
    if(enemy){
      c.fillStyle='#ff5a9c';c.fillRect(x-2,y-5,3,6);c.fillRect(x,y,3,5);
      c.fillStyle='#ffdedc';c.fillRect(x,y-2,1,6);
    }else{
      c.fillStyle='#20dce4';c.fillRect(x-2,y-4,4,11);
      c.fillStyle='#dbfff6';c.fillRect(x-1,y-6,2,11);
      c.fillStyle='#69eee780';c.fillRect(x-1,y+7,2,4);
    }
  }
  updateEffects(dt){
    for(const p of this.dust){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=62*dt;p.life-=dt;}
    for(const ring of this.rings)ring.life-=dt;
    for(const word of this.words){word.life-=dt;word.y-=dt*16;}
    this.dust=this.dust.filter(p=>p.life>0);this.rings=this.rings.filter(p=>p.life>0);this.words=this.words.filter(p=>p.life>0);
    if(this.banner && (this.banner.life-=dt)<=0)this.banner=null;
    this.shake=Math.max(0,this.shake-dt*7);
  }
  draw(dt){
    const g=this.game,c=this.c,ready=g.state==='ready',reduced=this.motion.matches;
    if(g.state==='playing'||(ready&&!reduced))this.t+=dt;
    if(g.state==='playing')this.updateEffects(dt);
    const t=this.t,sy=this.sy,k=Math.min(1,sy+.06);
    c.save();
    if(this.shake&&!reduced)c.translate(Math.round(Math.sin(t*84)*this.shake),Math.round(Math.cos(t*69)*this.shake*.5));
    const playerX=ready?W/2+Math.sin(t*.56)*8:g.player.x;
    c.save();c.scale(1,sy);
    this.city.draw(c,(W/2-playerX)/W*(reduced?0:12));
    const comet=(t%17)/.85;
    if(comet<1&&!reduced){
      const x=75+comet*43,y=19+comet*14;
      c.strokeStyle=`rgba(202,204,238,${Math.sin(comet*Math.PI)*.74})`;
      c.beginPath();c.moveTo(x-13,y-4);c.lineTo(x,y);c.stroke();
    }
    c.restore();
    const frame=Math.floor(t*2.7)%2;
    for(const e of g.enemies){
      const x=e.x+(ready?Math.sin(t*.36)*9:0),y=(e.y+(ready?Math.sin(t*1.1+e.col*.33)*1.8:g.entryOffset))*sy;
      c.globalAlpha=.34;c.drawImage(this.shine[e.type],Math.round(x)-19,Math.round(y)-15,38,30);c.globalAlpha=1;
      drawEnemy(c,e.type,x,y,frame,1.8*k);
    }
    for(const shot of g.hostile)this.bolt(shot.x,shot.y,true);
    for(const shot of g.shots)this.bolt(shot.x,shot.y);
    if(ready){
      for(let i=0;i<2;i++){
        const u=(t*.66+i*.5)%1;
        this.bolt(playerX+Math.sin(t*.56-u)*4,PLAYER_Y-26-u*165);
      }
      const p=(t*.25)%1;
      this.bolt(230+p*12,113+p*116,true);
    }
    if(g.lives>0 && (g.player.shield<=0||Math.floor(g.player.shield*12)%2)){
      c.save();c.translate(Math.round(playerX),Math.round((PLAYER_Y+(ready?Math.sin(t*2)*1.3:0))*sy));c.scale(k,k);
      drawShip(c,0,0,t,ready?.18*Math.cos(t*.56):g.player.lean);
      c.restore();
    }
    if(g.player.shield>0&&g.lives>0){
      c.strokeStyle='#72f8ee88';c.lineWidth=1;c.beginPath();c.ellipse(playerX,PLAYER_Y*sy,22*k,23*k,0,0,Math.PI*2);c.stroke();
    }
    for(const ring of this.rings){
      const progress=ring.muzzle?1-ring.life/.065:1-ring.life/.27;
      const rr=ring.muzzle?4:4+progress*(ring.big?28:17);
      c.globalAlpha=1-progress*.88;c.drawImage(this.shine[ring.type],ring.x-rr*1.6,ring.y*sy-rr*1.6,rr*3.2,rr*3.2);
      if(!ring.muzzle){c.strokeStyle=ENEMY_COLORS[ring.type];c.lineWidth=1.5;c.beginPath();c.arc(ring.x,ring.y*sy,rr,0,2*Math.PI);c.stroke();}
    }
    for(const p of this.dust){
      c.globalAlpha=Math.min(1,p.life/p.max*2);c.fillStyle=p.color;c.fillRect(Math.round(p.x),Math.round(p.y*sy),p.size,p.size);
    }
    c.globalAlpha=1;c.textAlign='center';c.font='15px Jersey,monospace';
    for(const word of this.words){
      c.globalAlpha=Math.min(1,word.life*4);
      c.fillStyle='#1a1832';c.fillText(word.text,word.x+1,word.y*sy+1);c.fillStyle='#edffc4';c.fillText(word.text,word.x,word.y*sy);
    }
    c.globalAlpha=1;
    if(this.banner&&g.state!=='over'){
      const w=c.measureText(this.banner.text).width+29;
      c.globalAlpha=Math.min(1,this.banner.life*4);
      c.fillStyle='#151924e8';c.fillRect((W-w)/2,114*sy,w,21);
      c.fillStyle='#beff82';c.fillRect((W-w)/2,114*sy,2,21);c.fillText(this.banner.text,W/2,114*sy+15);
    }
    c.restore();
  }
}
