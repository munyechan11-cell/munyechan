// 3D 터널: 실제 작업 화면으로 벽을 세우고 끝없이 날아간다.
// 화면에 고정되고, 스크롤하면 더 깊이 들어가다가 본문이 시작되기 전에 안개 속으로 사라진다(본문 뒤에서는 멈춘다).
import * as THREE from 'three';

(function init(){
  var root=document.documentElement;
  var hero=document.getElementById('top');
  var canvas=document.querySelector('.tn-canvas');
  if(!hero||!canvas)return;
  var veil=document.querySelector('.tn-veil');
  var mid=hero.querySelector('.tn-mid');
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small=window.matchMedia('(max-width: 640px)').matches;

  var renderer;
  // 안티에일리어싱은 끈다: 2배 화면에서 프레임을 크게 떨어뜨리고(400프레임 중 45개가 33ms 초과),
  // 카드 테두리는 아래 둥근 모서리 그림이 부드럽게 처리한다.
  try{renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:false,powerPreference:'high-performance'})}
  catch(e){return}
  // WebGL이 켜졌을 때만 본문을 유리판으로 바꾼다(안 되면 지금의 단색 본문 그대로)
  root.classList.add('tn-3d');
  // 화면 배율 그대로 그린다(1.5배로 그려 늘리면 작은 글씨가 움직이며 지글거린다). 최대 2배.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;

  var BG=0xf2f4f8;
  var scene=new THREE.Scene();
  scene.background=new THREE.Color(BG);
  scene.fog=new THREE.Fog(BG,6,small?26:34);
  var camera=new THREE.PerspectiveCamera(small?70:58,1,0.1,200);
  camera.position.set(0,0,6);

  // 둥근 모서리. 가장자리 2px를 비워 두어 테두리가 계단 없이 부드럽게 사라지게 한다.
  var ac=document.createElement('canvas');ac.width=320;ac.height=200;
  var ag=ac.getContext('2d');ag.fillStyle='#000';ag.fillRect(0,0,320,200);ag.fillStyle='#fff';
  var r=14,x0=2,y0=2,x1=318,y1=198;ag.beginPath();ag.moveTo(x0+r,y0);ag.arcTo(x1,y0,x1,y1,r);ag.arcTo(x1,y1,x0,y1,r);ag.arcTo(x0,y1,x0,y0,r);ag.arcTo(x0,y0,x1,y0,r);ag.fill();
  var alpha=new THREE.CanvasTexture(ac);

  var manager=new THREE.LoadingManager();
  var loader=new THREE.TextureLoader(manager);
  var shots=['seorim.webp','ocean.webp','yeongil.jpg','locallink.webp','skillprint.webp','gyeol.webp','youngduck.webp'];
  var mats=shots.map(function(s){
    var t=loader.load('/work/'+s);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return new THREE.MeshBasicMaterial({map:t,alphaMap:alpha,transparent:true,side:THREE.DoubleSide});
  });

  // 고리마다 따로 움직인다. 카메라 뒤로 지나간 고리는 안개 너머 맨 끝으로 돌아가므로 이음매가 보이지 않는다.
  var tunnel=new THREE.Group();scene.add(tunnel);
  var R=5.2,RINGS=small?8:11,PER=7,GAP=4.2,LEN=RINGS*GAP;
  var NEAR=8.5,FAR=NEAR-LEN; // NEAR는 카메라(z=6) 뒤, FAR는 안개가 다 덮는 거리보다 멀다
  var geo=new THREE.PlaneGeometry(3.4,2.12);
  var rings=[];
  for(var i=0;i<RINGS;i++){
    var g=new THREE.Group();
    for(var k=0;k<PER;k++){
      var a=k/PER*Math.PI*2;
      var m=new THREE.Mesh(geo,mats[(i*3+k)%shots.length]);
      m.position.set(Math.cos(a)*R,Math.sin(a)*R,0);m.lookAt(0,0,0);g.add(m);
    }
    g.rotation.z=(i%2)*0.45;
    g.userData.base=-i*GAP;
    tunnel.add(g);rings.push(g);
  }
  var travel=0,vel=0;
  function place(){
    for(var j=0;j<rings.length;j++){
      var z=rings[j].userData.base+travel;
      rings[j].position.z=((z-FAR)%LEN+LEN)%LEN+FAR;
    }
  }
  place();

  var cw=0,ch=0;
  function size(){
    var w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||(w===cw&&h===ch))return;
    cw=w;ch=h;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  size();

  var px=0,py=0;
  window.addEventListener('pointermove',function(e){var W=window.innerWidth||1,H=window.innerHeight||1;px=e.clientX/W-0.5;py=e.clientY/H-0.5},{passive:true});

  function draw(){camera.lookAt(0,0,-20);renderer.render(scene,camera)}

  // 스크롤 속도만큼 더 빨리 들어간다(부드럽게 따라붙고 서서히 원래 속도로)
  var BASE=2.4,K=0.011,MAXV=36;
  // 2026-11-27 고침: 탭을 숨겼다 돌아오면 멈춰 있던 프레임 예약과 새 예약이 겹쳐 같은 시각에 두 번 불렸고,
  // 그때 dt=0으로 나눠 NaN이 생겨 터널이 영영 사라졌다. 예약은 하나만 두고, dt가 0이면 건너뛰고, 값이 깨지면 되돌린다.
  var running=false,last=0,lastY=window.scrollY,rafId=0;
  function frame(ts){
    if(!running)return;
    rafId=requestAnimationFrame(frame);
    var dt=last?(ts-last)/1000:0.016;last=ts;
    if(!(dt>0))return;
    if(dt>0.05)dt=0.05;
    var y=window.scrollY,dy=y-lastY;lastY=y;
    var target=Math.max(-MAXV,Math.min(MAXV,dy*K/dt));
    vel+=(target-vel)*(1-Math.exp(-dt*5));
    if(!isFinite(vel))vel=0;
    travel+=(BASE+vel)*dt;
    if(!isFinite(travel))travel=0;
    place();
    tunnel.rotation.z+=0.048*dt;
    camera.position.x+=(px*1.4-camera.position.x)*0.05;
    camera.position.y+=(-py*1.0-camera.position.y)*0.05;
    if(!isFinite(camera.position.x)||!isFinite(camera.position.y)){camera.position.x=0;camera.position.y=0}
    draw();
  }
  var fogged=false,ready=false; // fogged: 본문 구간이라 막이 터널을 다 덮었으니 그리지 않는다
  function setRun(on){
    if(reduce||fogged||!ready)on=false;
    if(on&&!running){running=true;last=0;lastY=window.scrollY;cancelAnimationFrame(rafId);rafId=requestAnimationFrame(frame)}
    else if(!on&&running){running=false;cancelAnimationFrame(rafId)}
  }

  // 첫 화면을 지나는 동안 터널이 안개(배경색)에 묻히고, 이름은 앞으로 지나가듯 커지며 사라진다.
  // 본문이 시작될 때는 터널이 완전히 가려진다(본문 뒤에서 움직이면 어지럽다는 지적, 2026-11-27).
  var vh=window.innerHeight,hh=hero.offsetHeight;
  function scrollFx(){
    var y=window.scrollY;
    var v=Math.min(1,Math.max(0,y/((hh||1)*0.75))); // 수상 띠 글씨가 지나갈 때쯤 터널이 거의 다 묻히도록
    // 맨 위에서도 막을 15% 깔아 작업 화면이 '약간 희미하게' 보이게 한다(2026-11-27 본인 요청)
    if(veil)veil.style.opacity=v<1?(0.15+0.85*v).toFixed(3):'1';
    var f=v>=1;
    if(f!==fogged){fogged=f;setRun(!document.hidden)}
    if(mid&&!reduce){
      var p=Math.min(1,Math.max(0,y/(hh||1)));
      mid.style.transform=p?'scale('+(1+p*0.35).toFixed(4)+')':'';
      mid.style.opacity=p?Math.max(0,1-p*1.5).toFixed(3):'';
    }
  }
  var queued=false;
  window.addEventListener('scroll',function(){if(!queued){queued=true;requestAnimationFrame(function(){queued=false;scrollFx()})}},{passive:true});
  scrollFx();

  var rt;
  window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){vh=window.innerHeight;hh=hero.offsetHeight;size();scrollFx();if(!running)draw()},120)});

  manager.onLoad=function(){
    // 화면에 띄우기 전에 그림과 셰이더를 GPU에 미리 올려 첫 몇 프레임의 멈칫을 없앤다
    mats.forEach(function(mt){renderer.initTexture(mt.map)});
    renderer.compile(scene,camera);
    draw();
    hero.classList.add('tn-ready');root.classList.add('tn-live');
    ready=true;setRun(!document.hidden);
  };
  document.addEventListener('visibilitychange',function(){setRun(!document.hidden)});
})();
