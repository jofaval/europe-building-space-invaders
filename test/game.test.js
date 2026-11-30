import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, W, PLAYER_Y } from '../src/game.js';

const idle = { left:false, right:false, fire:false, target:null };
function advance(game,frames,input=idle) {
  for(let i=0;i<frames;i++)game.update(1/60,input);
}
function match(){
  const events=[];
  const game=new Game((kind,data)=>events.push({kind,data}),()=>.45);
  game.start();
  return {game,events};
}

test('La pausa congela la simulación y el movimiento queda dentro de la pantalla',()=>{
  const {game}=match();
  advance(game,40,{...idle,left:true});
  assert.ok(game.player.x<W/2);
  game.pause();
  const before=JSON.stringify(game);
  advance(game,120,{...idle,right:true,fire:true});
  assert.equal(JSON.stringify(game),before);
  game.resume();
  advance(game,240,{...idle,right:true});
  assert.ok(game.player.x<=W-16 && game.player.x>W-25);
});

test('Un disparo puntúa una sola baja y terminar la formación abre otra oleada',()=>{
  const {game,events}=match();
  game.entry=0;
  game.enemies=[{x:320,y:100,type:2,col:3}];
  game.shots=[{x:320,y:110}];
  advance(game,2);
  assert.equal(game.score,300);
  assert.equal(game.enemies.length,0);
  assert.equal(events.filter(e=>e.kind==='kill').length,1);
  advance(game,100);
  assert.equal(game.wave,2);
  assert.ok(game.enemies.length>1);
  assert.ok(game.entryOffset<0,'La nueva formación entra desde arriba');
  assert.equal(game.score,300);
  assert.equal(game.lives,3);
});

test('Los impactos respetan el escudo y una nueva partida restaura la nave',()=>{
  const {game,events}=match();
  const collide=()=>{
    game.hostile.push({x:game.player.x,y:PLAYER_Y,vy:0,vx:0});
    advance(game,1);
  };
  collide(); collide();
  assert.equal(game.lives,2);
  for(let i=0;i<2;i++){
    advance(game,135,{...idle,target:20});
    collide();
  }
  assert.equal(game.state,'over');
  assert.equal(events.filter(e=>e.kind==='over').length,1);
  game.start();
  assert.equal(game.lives,3); assert.equal(game.state,'playing');
  assert.equal(game.score,0); assert.equal(game.hostile.length,0);
});

test('Una formación que alcanza el edificio finaliza la misión aunque queden vidas',()=>{
  const {game,events}=match();
  game.entry=0;
  game.enemies=[{x:W-24,y:PLAYER_Y-19,type:1,col:0}];
  advance(game,1);
  assert.equal(game.state,'over');
  assert.equal(events.at(-1).data.reason,'invasion');
});

test('Se puede superar una oleada usando solo movimiento y fuego normales',()=>{
  const {game}=match();
  for(let frame=0;frame<60*90 && game.wave===1 && game.state==='playing';frame++){
    const target=[...game.enemies].sort((a,b)=>Math.abs(a.x-game.player.x)-Math.abs(b.x-game.player.x))[0];
    game.update(1/60,{...idle,fire:true,target:target?target.x+game.direction*15:W/2});
  }
  assert.equal(game.wave,2);
  assert.equal(game.score,4200);
});
