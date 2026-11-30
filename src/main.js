import { Game, W, clamp } from './game.js';
import { Renderer } from './renderer.js';
import { drawEnemy } from './sprites.js';
import { Sound } from './audio.js';

const $ = id => document.getElementById(id);
const canvas = $('game'), cabinet = $('cabinet'), dialog = $('dialog');
const digits = n => String(n).padStart(6, '0');
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
let noticeTimer;
function notify(text) {
  $('notice').textContent = text;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 3500);
}
function read(key, fallback) {
  try {
    const text = localStorage.getItem(`arcadeos.vlc.${key}`);
    return text ? JSON.parse(text) : fallback;
  } catch (error) {
    console.warn('Datos locales no disponibles:', error);
    notify('No se pudieron leer los datos locales. Puedes jugar igualmente.');
    return fallback;
  }
}
function write(key, data) {
  try {
    localStorage.setItem(`arcadeos.vlc.${key}`, JSON.stringify(data));
  } catch (error) {
    console.warn('No se pudo guardar en este navegador:', error);
    notify('Los datos de esta sesión no se pueden guardar en este navegador.');
  }
}
const loaded = read('settings', {}) ?? {};
const settings = {
  muted: loaded.muted === true,
  musicOn: loaded.musicOn !== false,
  crt: loaded.crt !== false,
  music: Number.isFinite(loaded.music) ? clamp(loaded.music, 0, 1) : .59,
  effects: Number.isFinite(loaded.effects) ? clamp(loaded.effects, 0, 1) : .74,
};
const saved = read('records', []);
const records = (Array.isArray(saved) ? saved : []).filter(r => r && Number.isSafeInteger(r.score)
  && r.score >= 0 && Number.isSafeInteger(r.wave) && r.wave > 0 && Number.isFinite(Date.parse(r.date)))
  .sort((a,b) => b.score - a.score).slice(0,5);
const keys = new Set(), touches = new Map();
let target = null, pointer = null, previewTrack = false, overReason = '';
const sound = new Sound(settings, notify), game = new Game(event);
const renderer = new Renderer(canvas, game);
let raf = 0, last = performance.now(), accumulator = 0;
const step = 1 / 60;

function resetInput() {
  keys.clear(); touches.clear(); target = pointer = null;
}
function inputs() {
  let left = keys.has('ArrowLeft') || keys.has('KeyA');
  let right = keys.has('ArrowRight') || keys.has('KeyD');
  let fire = keys.has('Space') || pointer !== null;
  for (const action of touches.values()) {
    left ||= action === 'left'; right ||= action === 'right'; fire ||= action === 'fire';
  }
  return { left, right, fire, target: (left || right) ? null : target };
}
function audioUI() {
  const musicWanted = !settings.muted && settings.musicOn && !document.hidden && !dialog.open
    && (game.state === 'playing' || previewTrack);
  sound.setMusic(musicWanted);
  sound.levels();
  const active = sound.timer !== null;
  $('sound').setAttribute('aria-pressed', String(!settings.muted));
  const soundLabel = settings.muted ? 'Activar sonido' : 'Silenciar sonido';
  $('sound').setAttribute('aria-label', soundLabel);
  $('sound').title = `${soundLabel} (M)`;
  $('sound-icon').setAttribute('href', settings.muted ? '#i-muted' : '#i-volume');
  $('track').setAttribute('aria-pressed', String(active));
  const trackLabel = active ? 'Pausar la banda sonora' : 'Escuchar la banda sonora';
  $('track').title = trackLabel; $('track').setAttribute('aria-label', trackLabel);
}
function wakeAudio() {
  if (!settings.muted) void sound.unlock().then(audioUI);
}
function updateHud() {
  $('score').textContent = $('compact-score').textContent = digits(game.score);
  $('best').textContent = digits(records[0]?.score ?? 0);
  $('wave').textContent = String(game.wave).padStart(2, '0');
  $('hearts').setAttribute('aria-label', game.lives===1 ? '1 vida' : `${game.lives} vidas`);
  [...$('hearts').children].forEach((el,i) => el.classList.toggle('lost', i >= game.lives));
  $('compact-lives').textContent = '♥'.repeat(game.lives);
}
const states = {
  ready: ['EN ESPERA','Iniciar partida','play','↵'],
  playing: ['EN JUEGO','Pausar','pause','P'],
  paused: ['EN PAUSA','Continuar','play','P'],
  over: ['FIN DE PARTIDA','Volver a jugar','retry','↵'],
};
function updateState() {
  const state = game.state, [signal, action, glyph, key] = states[state];
  cabinet.classList.toggle('is-playing', state === 'playing');
  $('signal-text').textContent = signal;
  $('action-text').textContent = action;
  $('action-key').textContent = key;
  $('action-icon').setAttribute('href', `#i-${glyph}`);
  $('screen-hud').hidden = state === 'ready';
  $('overlay').hidden = state !== 'paused' && state !== 'over';
  if (!$('overlay').hidden) {
    const paused = state === 'paused';
    $('overlay-kicker').textContent = paused ? 'TRANSMISIÓN EN ESPERA' : 'FIN DE LA TRANSMISIÓN';
    $('overlay-title').textContent = paused ? 'EN PAUSA' : 'MISIÓN TERMINADA';
    const reason = { invasion:'Han alcanzado el edificio.', ship:'Sin vidas restantes.', exit:'Regreso a la base.' };
    $('overlay-description').textContent = paused ? 'Tu nave está a salvo. Continúa cuando quieras.'
      : `${reason[overReason]} ${game.score.toLocaleString('es-ES')} puntos · Oleada ${game.wave}`;
    $('overlay-action').lastElementChild.textContent = paused ? 'Continuar' : 'Volver a jugar';
    $('overlay-exit').textContent = paused ? 'Terminar partida' : 'Volver a la consola';
  }
  updateHud(); audioUI();
}
function event(type, data) {
  renderer.onEvent(type, data);
  if (['start','pause','resume','over'].includes(type)) {
    resetInput(); previewTrack = false;
    if (type === 'over') {
      overReason = data.reason;
      records.push({ score: game.score, wave: game.wave, date: new Date().toISOString() });
      records.sort((a,b) => b.score - a.score);
      records.splice(5);
      write('records', records);
      $('announcer').textContent = `Fin de partida. ${game.score} puntos.`;
      sound.effect('over');
    }
    if (type === 'pause') $('announcer').textContent = 'Partida en pausa.';
    if (type === 'resume') $('announcer').textContent = 'Continúa la partida.';
    last = performance.now(); accumulator = 0;
    updateState(); renderer.draw(0); requestFrame();
  }
  if (['wave','kill','hit','clear'].includes(type)) {
    updateHud();
    if (type === 'wave') $('announcer').textContent = `Oleada ${game.wave}.`;
    if (type === 'hit') $('announcer').textContent = game.lives===1 ? 'Impacto. Te queda una vida.' : `Impacto. Te quedan ${game.lives} vidas.`;
    sound.effect(type, data?.x);
  }
  if (type === 'shot') sound.effect(type, data.x);
}
function requestFrame() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
}
function tick(now) {
  raf = 0;
  const dt = Math.min(.09,Math.max(0,(now-last)/1000));
  if (game.state === 'ready' && dt < 1 / 30) { requestFrame(); return; }
  last = now;
  if (game.state === 'playing') {
    accumulator += dt;
    const input = inputs();
    while (accumulator >= step && game.state === 'playing') {
      accumulator -= step;
      game.update(step,input);
    }
  }
  renderer.draw(dt);
  if (game.state === 'playing' || (game.state === 'ready' && !renderer.motion.matches)) requestFrame();
}
function playAction() {
  if (game.state === 'playing') game.pause();
  else {
    wakeAudio();
    if (game.state === 'paused') game.resume(); else game.start();
    canvas.focus({ preventScroll:true });
  }
}
function toggleSound() {
  settings.muted = !settings.muted;
  if (!settings.muted) wakeAudio();
  write('settings',settings); audioUI();
  if (game.state === 'playing') canvas.focus({preventScroll:true});
}
$('action').addEventListener('click',playAction);
$('overlay-action').addEventListener('click',playAction);
$('overlay-exit').addEventListener('click',() => {
  if (game.state==='paused') game.end('exit');
  else if (game.state==='over') {
    game.reset(); renderer.clear(); updateState(); renderer.draw(0); requestFrame();
    $('action').focus({preventScroll:true});
  }
});
$('sound').addEventListener('click',toggleSound);
$('track').addEventListener('click',() => {
  if (sound.timer !== null) {
    previewTrack = false;
    if (game.state === 'playing') settings.musicOn = false;
  } else {
    settings.muted = false; settings.musicOn = true;
    if (!settings.music) settings.music = .59;
    previewTrack = game.state !== 'playing';
    wakeAudio();
  }
  write('settings',settings); audioUI();
  if (game.state === 'playing') canvas.focus({preventScroll:true});
});
function isFull() { return !!document.fullscreenElement || cabinet.classList.contains('theater'); }
function fullUI() {
  $('full-icon').setAttribute('href',isFull()?'#i-small':'#i-full');
  const label = isFull() ? 'Salir de pantalla completa' : 'Pantalla completa';
  $('fullscreen').setAttribute('aria-label',label);$('fullscreen').title=`${label} (F)`;
}
async function fullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (cabinet.classList.contains('theater')) cabinet.classList.remove('theater');
  else if (cabinet.requestFullscreen && document.fullscreenEnabled) {
    try { await cabinet.requestFullscreen(); }
    catch (error) {
      console.warn('Pantalla completa no disponible:',error);
      cabinet.classList.add('theater');
      notify('Pantalla completa bloqueada. Modo ampliado activado.');
    }
  } else cabinet.classList.add('theater');
  fullUI();
  if (game.state === 'playing') canvas.focus({preventScroll:true});
}
$('fullscreen').addEventListener('click',fullscreen);
document.addEventListener('fullscreenchange',fullUI);

function toggleHTML(id,label,on) {
  return `<div class="settings-row"><label id="${id}-label">${label}</label><button class="toggle" role="switch" id="${id}" aria-labelledby="${id}-label" aria-checked="${on}"></button></div>`;
}
function volumeHTML(id,label,value) {
  const percent = Math.round(value * 100);
  return `<div class="settings-row"><label for="${id}">${label}</label><input id="${id}" type="range" min="0" max="100" step="1" value="${percent}"><output for="${id}">${percent}%</output></div>`;
}
function openDialog(kind) {
  game.pause(); previewTrack = false; resetInput();
  const content = $('dialog-content');
  if (kind === 'settings') {
    $('dialog-title').textContent = 'Ajustes';
    content.innerHTML = toggleHTML('master-toggle','Sonido',!settings.muted)
      + toggleHTML('music-toggle','Banda sonora',settings.musicOn)
      + volumeHTML('music-level','Volumen de música',settings.music)
      + volumeHTML('fx-level','Volumen de efectos',settings.effects)
      + toggleHTML('crt-toggle','Líneas de monitor CRT',settings.crt)
      + '<p class="dialog-foot">Tus preferencias se guardan en este navegador.</p>';
    for (const [id,key] of [['master-toggle','muted'],['music-toggle','musicOn'],['crt-toggle','crt']]) {
      $(id).onclick = () => {
        settings[key] = !settings[key];
        $(id).setAttribute('aria-checked',String(key==='muted'?!settings[key]:settings[key]));
        document.body.classList.toggle('no-crt',!settings.crt);
        write('settings',settings); audioUI();
      };
    }
    for (const [id,key] of [['music-level','music'],['fx-level','effects']]) {
      $(id).oninput = () => {
        settings[key] = Number($(id).value)/100;
        $(id).nextElementSibling.value = `${$(id).value}%`;
        audioUI();
      };
      $(id).onchange = () => {
        write('settings',settings);
        if (key==='effects' && !settings.muted) void sound.unlock().then(ok => { if(ok) sound.effect('shot'); });
      };
    }
  } else if (kind==='records') {
    $('dialog-title').textContent = 'Récords locales';
    content.innerHTML = records.length ? '<p>Tus cinco mejores partidas en este navegador.</p>'
      + records.map((r,i) => `<div class="record-row"><span>${String(i+1).padStart(2,'0')}</span><strong>${digits(r.score)} <small>PTS</small></strong><small>OLEADA ${String(r.wave).padStart(2,'0')}</small></div>`).join('')
      : `<div class="empty-record">${icon('trophy')}<strong>El primer puesto es tuyo.</strong><p>Completa una partida para registrar tu primera puntuación.</p></div>`;
  } else {
    $('dialog-title').textContent = 'Cómo jugar';
    content.innerHTML = '<p>Protege el Edificio Europa. Derriba cada formación antes de que llegue a tu altura y esquiva el fuego enemigo. Cada oleada será más rápida.</p>'
      + '<div class="guide-row"><span>Mover la nave</span><kbd>←</kbd><kbd>→</kbd> o <kbd>A</kbd><kbd>D</kbd></div>'
      + '<div class="guide-row"><span>Disparar (mantener)</span><kbd>Espacio</kbd></div>'
      + '<div class="guide-row"><span>Pausar / continuar</span><kbd>P</kbd></div>'
      + '<div class="guide-row"><span>Sonido / pantalla completa</span><kbd>M</kbd><kbd>F</kbd></div>'
      + '<p class="dialog-foot">También puedes mantener pulsado el campo de juego y arrastrar para pilotar y disparar. Al salir de la pestaña, la partida se pausa.</p>';
  }
  dialog.showModal(); audioUI();
}
document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click',() => openDialog(button.dataset.open)));
$('dismiss').addEventListener('click',() => dialog.close());
dialog.addEventListener('click',e => {
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
dialog.addEventListener('close',audioUI);

const controls = new Set(['ArrowLeft','ArrowRight','KeyA','KeyD','Space']);
window.addEventListener('keydown',e => {
  if (dialog.open || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
  if ((e.code==='Enter'||e.code==='Space') && e.target.closest?.('button,a')) return;
  if (controls.has(e.code)) {
    if (game.state==='ready' && e.code==='Space') playAction();
    if (game.state==='playing') { e.preventDefault(); keys.add(e.code); }
    return;
  }
  if (e.repeat) return;
  if(e.code==='Escape' && cabinet.classList.contains('theater')){void fullscreen();return;}
  if(e.code==='Enter' || ((e.code==='KeyP' || e.code==='Escape') && ['playing','paused'].includes(game.state))) {
    e.preventDefault(); playAction();
  } else if(e.code==='KeyM') toggleSound();
  else if(e.code==='KeyF') { e.preventDefault(); void fullscreen(); }
});
window.addEventListener('keyup',e => keys.delete(e.code));
const targetX = e => { const r=canvas.getBoundingClientRect();return (e.clientX-r.left)*W/r.width; };
canvas.addEventListener('pointerdown',e => {
  if(e.button!==0 || pointer!==null)return;
  if(game.state==='ready')playAction();
  if(game.state!=='playing')return;
  e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  pointer=e.pointerId;target=targetX(e);
});
canvas.addEventListener('pointermove',e => { if(e.pointerId===pointer)target=targetX(e); });
function release(e) {
  touches.delete(e.pointerId);
  if(pointer===e.pointerId)pointer=target=null;
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,release);
document.querySelectorAll('[data-touch]').forEach(button => {
  button.addEventListener('pointerdown',e => {
    e.preventDefault();
    if(game.state==='ready')playAction();
    if(game.state!=='playing')return;
    button.setPointerCapture(e.pointerId);touches.set(e.pointerId,button.dataset.touch);
  });
});
function away() {
  resetInput();previewTrack=false;game.pause();audioUI();
}
window.addEventListener('blur',away);
document.addEventListener('visibilitychange',() => {
  if(document.hidden){away();cancelAnimationFrame(raf);raf=0;}
  else {last=performance.now();requestFrame();}
});
window.addEventListener('pagehide',away);
renderer.motion.addEventListener('change',requestFrame);
document.querySelectorAll('[data-sprite]').forEach(node => {
  const c=node.getContext('2d');c.imageSmoothingEnabled=false;
  drawEnemy(c,Number(node.dataset.sprite),21,15,0,2);
});
document.body.classList.toggle('no-crt',!settings.crt);
updateState(); renderer.draw(0); requestFrame();
