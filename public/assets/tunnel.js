// 첫 화면 3D 터널: 실제 작업 화면으로 벽을 세우고 앞으로 날아간다
import * as THREE from 'three';

(function init(){
  var hero=document.getElementById('top');
  var canvas=hero&&hero.querySelector('.tn-canvas');
  if(!canvas)return;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small=window.matchMedia('(max-width: 640px)').matches;

  var renderer;
  try{renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:!small,powerPreference:'high-performance'})}
  catch(e){return}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,small?1.5:1.75));
  renderer.outputColorSpace=THREE.SRGBColorSpace;

  var BG=0xf2f4f8;
  var scene=new THREE.Scene();
  scene.background=new THREE.Color(BG);
  scene.fog=new THREE.Fog(BG,6,small?26:34);
  var camera=new THREE.PerspectiveCamera(small?70:58,1,0.1,200);
  camera.position.set(0,0,6);

  // 둥근 모서리
  var ac=document.createElement('canvas');ac.width=320;ac.height=200;
  var ag=ac.getContext('2d');ag.fillStyle='#000';ag.fillRect(0,0,320,200);ag.fillStyle='#fff';
  var r=14;ag.beginPath();ag.moveTo(r,0);ag.arcTo(320,0,320,200,r);ag.arcTo(320,200,0,200,r);ag.arcTo(0,200,0,0,r);ag.arcTo(0,0,320,0,r);ag.fill();
  var alpha=new THREE.CanvasTexture(ac);

  var manager=new THREE.LoadingManager();
  var loader=new THREE.TextureLoader(manager);
  var shots=['seorim.webp','ocean.webp','yeongil.jpg','locallink.webp','skillprint.webp','gyeol.webp','youngduck.webp'];
  var mats=shots.map(function(s){
    var t=loader.load('/work/'+s);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return new THREE.MeshBasicMaterial({map:t,alphaMap:alpha,transparent:true,side:THREE.DoubleSide});
  });

  var tunnel=new THREE.Group();scene.add(tunnel);
  var R=5.2,RINGS=small?7:10,PER=7,GAP=4.2;
  var geo=new THREE.PlaneGeometry(3.4,2.12);
  for(var i=0;i<RINGS;i++){for(var k=0;k<PER;k++){
    var a=k/PER*Math.PI*2+(i%2)*0.45;
    var m=new THREE.Mesh(geo,mats[(i*3+k)%shots.length]);
    m.position.set(Math.cos(a)*R,Math.sin(a)*R,-i*GAP);m.lookAt(0,0,-i*GAP);tunnel.add(m);
  }}

  function size(){
    var w=hero.clientWidth,h=hero.clientHeight;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  size();
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){size();if(!running)draw()},120)});

  var px=0,py=0;
  window.addEventListener('pointermove',function(e){px=e.clientX/window.innerWidth-0.5;py=e.clientY/window.innerHeight-0.5},{passive:true});

  function draw(){camera.lookAt(0,0,-20);renderer.render(scene,camera)}

  var running=false,visible=true,last=0;
  function frame(ts){
    if(!running)return;
    var dt=last?Math.min((ts-last)/1000,0.05):0.016;last=ts;
    tunnel.position.z+=2.1*dt;if(tunnel.position.z>GAP)tunnel.position.z-=GAP;
    tunnel.rotation.z+=0.048*dt;
    camera.position.x+=(px*1.4-camera.position.x)*0.05;
    camera.position.y+=(-py*1.0-camera.position.y)*0.05;
    draw();requestAnimationFrame(frame);
  }
  function setRun(on){
    if(reduce)on=false;
    if(on&&!running){running=true;last=0;requestAnimationFrame(frame)}
    else if(!on){running=false}
  }

  manager.onLoad=function(){hero.classList.add('tn-ready');draw();setRun(visible&&!document.hidden)};
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){visible=es[0].isIntersecting;setRun(visible&&!document.hidden)}).observe(hero);
  }
  document.addEventListener('visibilitychange',function(){setRun(visible&&!document.hidden)});
})();
