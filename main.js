{
const PAL=PALETTE;
const stage=document.getElementById('stage'),tagEl=document.getElementById('tag');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d};

/* ---------- world ---------- */
const WX=30,WZ=20,GX=120,GZ=80,TW=960,TH=640,PX=TW/GX;
const FIELD=0,WATER=1,BANK=2,PATH=3,VEG=4,BED=5,OUT=6,HOUSE=7;
const type=new Uint8Array(GX*GZ),h=new Float32Array(GX*GZ),boost=new Float32Array(GX*GZ);
const toCell=(x,z)=>{const c=Math.floor((x/WX+.5)*GX),r=Math.floor((z/WZ+.5)*GZ);return(c<0||r<0||c>=GX||r>=GZ)?-1:r*GX+c};
const cx=i=>((i%GX+.5)/GX-.5)*WX,cz=i=>((((i/GX)|0)+.5)/GZ-.5)*WZ;
const typeAt=(x,z)=>{const i=toCell(x,z);return i<0?OUT:type[i]};
/* garden layout, in world units: a cottage at the back, stepping stones from its door
   to the front, a lily pond on the left, a vegetable patch front right, flower beds
   along the back and round a little island bed, and a striped lawn everywhere else */
const HOME={x:0,z:-7.3,w:4.2,d:2.6};
const stoneX=z=>2.2*Math.sin((z+6)*.27);
const POND={x:-7.6,z:2.2,r:3};
const pondR=a=>POND.r*(1+.08*Math.sin(a*3+1)+.05*Math.sin(a*5));
const VEGBOX={x0:6.4,x1:12,z0:2.4,z1:7.6};
const ISLAND={x:9.2,z:-3.6,r:1.7};
const toPx=(x,z)=>[(x/WX+.5)*TW,(z/WZ+.5)*TH];
const hex=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
const base=document.createElement('canvas');base.width=TW;base.height=TH;const bx=base.getContext('2d');
const ov=document.createElement('canvas');ov.width=GX;ov.height=GZ;const ox=ov.getContext('2d');const ovImg=ox.createImageData(GX,GZ);
const tex=document.createElement('canvas');tex.width=TW;tex.height=TH;const tx=tex.getContext('2d');

function groundType(x,z){
  if(Math.abs(x-HOME.x)<HOME.w/2+.25&&Math.abs(z-HOME.z)<HOME.d/2+.25)return HOUSE;
  const px=x-POND.x,pz=z-POND.z,pd=Math.hypot(px,pz),pr=pondR(Math.atan2(pz,px));
  if(pd<pr)return WATER;
  if(pd<pr+.4)return BANK;
  if(z>-6.2&&z<-5.2&&Math.abs(x-HOME.x)<1.2)return PATH; /* doorstep */
  if(z>-5.4&&Math.abs(x-stoneX(z))<.72)return PATH;
  const vx=Math.max(VEGBOX.x0-x,0,x-VEGBOX.x1),vz=Math.max(VEGBOX.z0-z,0,z-VEGBOX.z1);
  if(Math.hypot(vx,vz)<.35)return VEG;
  if(Math.hypot(x-ISLAND.x,z-ISLAND.z)<ISLAND.r*(1+.06*Math.sin(Math.atan2(z-ISLAND.z,x-ISLAND.x)*4)))return BED;
  if(z<-7.1+.45*Math.sin(x*.7)&&Math.abs(x-HOME.x)>HOME.w/2+.5)return BED; /* back border */
  return FIELD;
}
function paintMap(){
  const img=bx.createImageData(TW,TH),d=img.data;
  const water=[hex(PAL.water.shallow),hex(PAL.water.deep)],lawnL=hex(PAL.lawn.light),lawnD=hex(PAL.lawn.dark),bank=hex(PAL.stone.shade),patio=hex(PAL.stone.patio);
  const bedSoil=hex(PAL.bed.soil),vegSoil=hex(PAL.veg.soil),furrow=hex(PAL.veg.furrow),fade=hex(PAL.edgeFade);
  for(let y=0;y<TH;y++){
    const z=(y/TH-.5)*WZ;
    for(let x=0;x<TW;x++){
      const wx=(x/TW-.5)*WX,o=(y*TW+x)*4;
      /* a little wobble so edges look hand-cut rather than ruled */
      const ux=wx+.12*Math.sin(z*2.3+wx*.7),uz=z+.12*Math.sin(wx*1.9+z*.5);
      const t=groundType(ux,uz);
      let c,sh=1;
      if(t===WATER){const k=Math.pow(Math.max(0,Math.min(1,1-Math.hypot(ux-POND.x,uz-POND.z)/POND.r)),.7);c=[0,1,2].map(i=>water[0][i]+(water[1][i]-water[0][i])*k)}
      else if(t===BANK){c=bank;sh=1+.06*Math.sin(wx*9)*Math.sin(z*11)}
      else if(t===PATH||t===HOUSE){c=t===PATH&&z>-5.2?lawnL:patio}
      else if(t===VEG){const r=Math.abs(((uz-VEGBOX.z0)%.75+.75)%.75-.375);c=r>.27?furrow:vegSoil}
      else if(t===BED){c=bedSoil;sh=1+.04*Math.sin(wx*5+z*3)}
      else{const st=Math.max(-1,Math.min(1,Math.sin((ux+uz*.3)*Math.PI/1.7)*3)),m=.5+.5*st;c=[0,1,2].map(i=>lawnL[i]+(lawnD[i]-lawnL[i])*m)}
      let r=c[0]*sh,g=c[1]*sh,b=c[2]*sh;
      const e=Math.min(x,TW-1-x,y,TH-1-y);
      if(e<70){const f=(1-e/70)*.45;r+=(fade[0]-r)*f;g+=(fade[1]-g)*f;b+=(fade[2]-b)*f}
      const n=(Math.random()-.5)*10;
      d[o]=r+n;d[o+1]=g+n;d[o+2]=b+n*.6;
      const en=e/30+(Math.random()-.5)*.9+.3*Math.sin(x*.045+y*.011)*Math.sin(y*.06+x*.004);
      d[o+3]=en>.62?255:0;
      if(x%PX===PX/2&&y%PX===PX/2){const i=((y/PX)|0)*GX+((x/PX)|0);type[i]=e<44?OUT:t}
    }
  }
  bx.putImageData(img,0,0);
  const at=(x,y)=>type[Math.min(GZ-1,(y/PX)|0)*GX+Math.min(GX-1,(x/PX)|0)];
  const S=TW/WX; /* pixels per world unit */
  const blob=(x,y,rx,ry,col)=>{bx.fillStyle=col;bx.beginPath();bx.ellipse(x,y,rx,ry,0,0,7);bx.fill()};
  /* grass blades on the lawn, leaves in the beds */
  bx.lineCap='round';
  for(let k=0;k<11000;k++){
    const x=Math.random()*TW,y=Math.random()*TH,t=at(x,y);if(t!==FIELD&&t!==BED)continue;
    const a=-.75+rand(-.25,.25),L=rand(5,13);
    bx.globalAlpha=t===BED?.35:.17;bx.strokeStyle=t===BED?PAL.bed.leaf:pick(PAL.blades.grass);
    bx.lineWidth=rand(1.5,2.6);bx.beginPath();bx.moveTo(x,y);bx.lineTo(x+Math.cos(a)*L,y+Math.sin(a)*L);bx.stroke();
  }
  bx.globalAlpha=1;
  /* flower beds: dense dabs of colour in clumps */
  for(let k=0;k<1400;k++){
    const x0=Math.random()*TW,y0=Math.random()*TH;if(at(x0,y0)!==BED)continue;
    const col=pick(PAL.bed.petals);
    for(let j=0;j<14;j++){const x=x0+rand(-9,9),y=y0+rand(-7,7);if(at(x,y)===BED)blob(x,y,2.4,2,Math.random()<.15?PAL.flowers.highlight:col)}
  }
  /* daisies on the lawn */
  for(let k=0;k<60;k++){
    const x0=Math.random()*TW,y0=Math.random()*TH;if(at(x0,y0)!==FIELD)continue;
    const col=pick(PAL.flowers.petals);
    for(let j=0;j<22;j++){const x=x0+(Math.random()+Math.random()-1)*30,y=y0+(Math.random()+Math.random()-1)*20;if(at(x,y)!==FIELD)continue;bx.fillStyle=Math.random()<.2?PAL.flowers.highlight:col;bx.fillRect(x,y,2.2,2.2)}
  }
  /* vegetable rows: leafy rosettes along each ridge */
  for(let z=VEGBOX.z0+.2;z<VEGBOX.z1;z+=.75)for(let x=VEGBOX.x0+.3;x<VEGBOX.x1-.1;x+=rand(.5,.7)){
    const [px,py]=toPx(x,z);if(at(px,py)!==VEG)continue;
    for(let j=0;j<5;j++){const a=j*1.26+rand(-.3,.3);blob(px+Math.cos(a)*4,py+Math.sin(a)*3,rand(4,5.5),rand(3,4.2),pick(PAL.veg.leaves))}
    blob(px,py,3,2.4,PAL.veg.leaves[1]);
  }
  /* stepping stones from the doorstep down to the front */
  for(let z=-4.9,k=0;z<WZ/2-1.4;z+=.95,k++){
    const [px,py]=toPx(stoneX(z)+(k%2?.2:-.2),z),rx=rand(.38,.46)*S,ry=rand(.26,.32)*S,a=rand(-.3,.3);
    bx.fillStyle=PAL.stone.shade;bx.beginPath();bx.ellipse(px,py+2,rx,ry,a,0,7);bx.fill();
    bx.fillStyle=PAL.stone.light;bx.beginPath();bx.ellipse(px,py,rx,ry,a,0,7);bx.fill();
  }
  /* pebbles round the pond rim */
  for(let k=0;k<150;k++){const a=rand(0,Math.PI*2),r=pondR(a)+rand(.05,.38),[px,py]=toPx(POND.x+Math.cos(a)*r,POND.z+Math.sin(a)*r);blob(px,py,rand(3,5.5),rand(2.4,4),Math.random()<.5?PAL.stone.light:PAL.stone.patio)}
  /* lily pads, a few flowers, and glints on the water */
  for(let k=0;k<11;k++){
    const a=rand(0,Math.PI*2),r=rand(.2,.8)*POND.r,[px,py]=toPx(POND.x+Math.cos(a)*r,POND.z+Math.sin(a)*r),pr=rand(.28,.42)*S,n=rand(0,6);
    bx.fillStyle=PAL.lily.padShade;bx.beginPath();bx.moveTo(px,py+2);bx.ellipse(px,py+2,pr,pr*.72,0,n+.35,n+Math.PI*2-.35);bx.closePath();bx.fill();
    bx.fillStyle=PAL.lily.pad;bx.beginPath();bx.moveTo(px,py);bx.ellipse(px,py,pr,pr*.72,0,n+.35,n+Math.PI*2-.35);bx.closePath();bx.fill();
    if(k%3===0){for(let j=0;j<6;j++){const b=j*1.05;blob(px+Math.cos(b)*4,py-3+Math.sin(b)*2.6,3.2,2.4,PAL.lily.flower)}blob(px,py-3,2,1.6,PAL.lily.centre)}
  }
  bx.strokeStyle=PAL.water.sparkle;bx.lineWidth=1.6;bx.lineCap='round';
  for(let k=0;k<40;k++){const a=rand(0,Math.PI*2),r=rand(0,.85)*POND.r,[px,py]=toPx(POND.x+Math.cos(a)*r,POND.z+Math.sin(a)*r);if(at(px,py)!==WATER)continue;bx.beginPath();bx.moveTo(px,py);bx.lineTo(px+rand(8,16),py+rand(-1,1));bx.stroke()}
}
function initGrass(){
  for(let i=0;i<h.length;i++){const x=i%GX,y=(i/GX)|0;h[i]=Math.min(1,Math.max(.1,.8+.25*Math.sin(x*.13)*Math.sin(y*.17+1)+rand(-.05,.05)))}
  for(let k=0;k<3;k++){let x=rand(-10,10),z=rand(-6,6);const a=rand(0,6);for(let s=0;s<16;s++){for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const j=toCell(x+dx*.25,z+dz*.25);if(j>=0)h[j]*=.2}x+=Math.cos(a)*.3;z+=Math.sin(a)*.3}}
}
const worn=hex(PAL.grazed.worn),soil=hex(PAL.grazed.soil);
function paintGrass(){
  const d=ovImg.data;
  for(let i=0;i<h.length;i++){const o=i*4;if(type[i]!==FIELD){d[o+3]=0;continue}const k=1-h[i],m=Math.min(1,k*1.6);d[o]=worn[0]+(soil[0]-worn[0])*m;d[o+1]=worn[1]+(soil[1]-worn[1])*m;d[o+2]=worn[2]+(soil[2]-worn[2])*m;d[o+3]=Math.min(.92,k*1.3)*255}
  ox.putImageData(ovImg,0,0);
  tx.globalCompositeOperation='copy';tx.drawImage(base,0,0);
  tx.globalCompositeOperation='source-atop';tx.imageSmoothingEnabled=true;tx.drawImage(ov,0,0,TW,TH);
  tx.globalCompositeOperation='source-over';
  groundTex.needsUpdate=true;
}

/* ---------- three ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(30,1,.1,300);
const hemi=new THREE.HemisphereLight(PAL.light.morning.sky,PAL.light.morning.ground,.9);scene.add(hemi);
const sun=new THREE.DirectionalLight(PAL.light.morning.sun,.42);sun.position.set(-22,11,7);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-20,right:20,top:16,bottom:-16,near:1,far:70});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;
scene.add(sun);scene.add(sun.target);
const groundTex=new THREE.CanvasTexture(tex);groundTex.anisotropy=renderer.capabilities.getMaxAnisotropy();
const groundGeo=new THREE.PlaneGeometry(WX,WZ);groundGeo.rotateX(-Math.PI/2);
const ground=new THREE.Mesh(groundGeo,new THREE.MeshLambertMaterial({map:groundTex,alphaTest:.5}));ground.receiveShadow=true;scene.add(ground);
const SPH=new THREE.SphereGeometry(1,18,12);
/* cat torso: one smooth lathe from rump to chest, with the underside of the chest dropped a little deeper */
const TORSO=(()=>{
  const prof=[[0,-.43],[.11,-.41],[.17,-.35],[.195,-.25],[.198,-.15],[.185,-.04],[.19,.07],[.2,.17],[.185,.27],[.14,.35],[.07,.4],[0,.415]];
  const pts=new THREE.SplineCurve(prof.map(([r,z])=>new THREE.Vector2(r,z))).getPoints(30).map(v=>new THREE.Vector2(Math.max(0,v.x),v.y));
  pts[0].x=0;pts[pts.length-1].x=0;
  const g=new THREE.LatheGeometry(pts,28);g.rotateX(Math.PI/2);g.rotateZ(-Math.PI/2);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i);if(y<0)p.setY(i,y*(1+.16*Math.min(1,Math.max(0,(z+.05)/.3))))}
  g.computeVertexNormals();return g;
})();
const FLEG=new THREE.CylinderGeometry(.056,.044,.32,10);FLEG.translate(0,-.16,0);
const SHIN=new THREE.CylinderGeometry(.046,.038,.22,10);SHIN.translate(0,-.11,0);
const EAR=new THREE.ConeGeometry(.1,.2,10);EAR.translate(0,.1,0);
const LM=c=>new THREE.MeshLambertMaterial({color:c});
function mesh(geo,mat,sx,sy,sz,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.scale.set(sx,sy??sx,sz??sx);m.position.set(x,y,z);m.castShadow=true;return m}

/* fruit trees, the cottage and the pond are things cats walk round */
const obst=[];
function tree(u,v,sc,col,fruit){
  const x=(u-.5)*WX,z=(v-.5)*WZ,g=new THREE.Group();g.position.set(x,0,z);
  g.add(mesh(new THREE.CylinderGeometry(.16,.22,1.2,8),LM(PAL.tree.trunk),sc,sc,sc,0,.6*sc,0));
  const c=new THREE.Color(col);
  for(let k=0;k<16;k++){const a=k*2.4,r=k===0?0:rand(.35,.75),y=1.45+(k===0?.5:rand(-.2,.7));const m=LM(c.clone().offsetHSL(0,0,rand(-.04,.06)));g.add(mesh(SPH,m,rand(.42,.62)*sc,null,null,Math.cos(a)*r*sc,y*sc,Math.sin(a)*r*sc))}
  if(fruit){const fm=LM(PAL.tree.fruit);for(let k=0;k<9;k++){const a=rand(0,Math.PI*2),r=rand(.55,.85);g.add(mesh(SPH,fm,.09*sc,null,null,Math.cos(a)*r*sc,rand(1.2,2.1)*sc,Math.sin(a)*r*sc))}}
  scene.add(g);obst.push({x,z,r:.55*sc});
}
[[.1,.12,1.1,PAL.tree.leaf,true],[.3,.09,.9,PAL.tree.blossom],[.72,.1,.85,PAL.tree.fresh,true],[.91,.16,1,PAL.tree.leaf],[.08,.9,.95,PAL.tree.sage,true],[.93,.47,.9,PAL.tree.deep],[.62,.94,.75,PAL.tree.lime,true]].forEach(t=>tree(...t));
/* cottage: walls and gables in one extrusion, two roof slabs, a door, windows and a chimney */
{
  const {w,d}=HOME,eave=1.9,ridge=3.05,g=new THREE.Group();g.position.set(HOME.x,0,HOME.z);
  const sh=new THREE.Shape();sh.moveTo(-d/2,0);sh.lineTo(d/2,0);sh.lineTo(d/2,eave);sh.lineTo(0,ridge);sh.lineTo(-d/2,eave);sh.closePath();
  const bodyGeo=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:false});bodyGeo.rotateY(Math.PI/2);bodyGeo.translate(-w/2,0,0);
  const walls=new THREE.Mesh(bodyGeo,LM(PAL.cottage.wall));walls.castShadow=walls.receiveShadow=true;g.add(walls);
  const slope=Math.atan2(ridge-eave,d/2),len=Math.hypot(d/2,ridge-eave)+.5,roofM=LM(PAL.cottage.roof);
  for(const s of[-1,1]){const r=mesh(new THREE.BoxGeometry(w+.5,.16,len),roofM,1,1,1,0,(eave+ridge)/2+.06,s*(d/4+.12));r.rotation.x=s*slope;g.add(r)}
  g.add(mesh(new THREE.BoxGeometry(.44,1.1,.44),LM(PAL.cottage.chimney),1,1,1,w*.28,ridge-.05,-d*.18));
  g.add(mesh(new THREE.BoxGeometry(.82,1.36,.06),LM(PAL.cottage.frame),1,1,1,0,.68,d/2+.02));
  g.add(mesh(new THREE.BoxGeometry(.68,1.26,.08),LM(PAL.cottage.door),1,1,1,0,.63,d/2+.03));
  for(const s of[-1,1]){
    g.add(mesh(new THREE.BoxGeometry(.74,.66,.06),LM(PAL.cottage.frame),1,1,1,s*1.35,1.15,d/2+.02));
    g.add(mesh(new THREE.BoxGeometry(.6,.52,.08),LM(PAL.cottage.window),1,1,1,s*1.35,1.15,d/2+.03));
    g.add(mesh(SPH,LM(PAL.cottage.shrub),.5,.42,.4,s*(w/2-.15),.3,d/2+.35));
  }
  scene.add(g);
  obst.push({x:HOME.x-1.05,z:HOME.z,r:1.6},{x:HOME.x+1.05,z:HOME.z,r:1.6});
}
obst.push({x:POND.x,z:POND.z,r:POND.r*1.13+.25});
const cloud=new THREE.Group();
{const m=new THREE.MeshLambertMaterial({color:PAL.cloud.base,emissive:PAL.cloud.glowMorning});for(let k=0;k<11;k++){const a=k*2.1,r=k?rand(.6,1.4):0;cloud.add(mesh(SPH,m,rand(.7,1.1),rand(.6,.9),rand(.7,1),Math.cos(a)*r*1.4,rand(-.2,.5),Math.sin(a)*r*.7))}cloud.position.set(4,5.2,-7);scene.add(cloud)}

/* ---------- cats ---------- */
const NAMES=['Miso','Pickle','Tofu','Biscuit','Noodle','Pepper','Mochi','Olive','Pumpkin','Sardine','Waffle','Juniper','Pip','Clover','Bean','Nutmeg','Ginger','Saffron','Maple','Toffee','Fudge','Truffle','Pudding','Crumpet','Muffin','Scone','Bagel','Pretzel','Dumpling','Wonton','Sushi','Wasabi','Nori','Udon','Ramen','Kimchi','Paprika','Basil','Sage','Thyme','Rosemary','Fennel','Chive','Parsnip','Turnip','Radish','Sprout','Kale','Peaches','Plum','Apricot','Quince','Fig','Damson','Cherry','Berry','Mango','Kiwi','Lychee','Papaya','Coconut','Hazel','Acorn','Chestnut','Pecan','Cashew','Marble','Pebble','Flint','Slate','Ember','Cinder','Smudge','Socks','Mittens','Boots','Whiskers','Patches','Tuppence','Penny','Button','Thimble','Bobbin','Velvet','Luna','Stella','Comet','Nova','Orion','Pluto','Juno','Atlas','Cosmo','Ziggy','Bowie','Elvis','Dolly','Cher','Prince','Freddie','Mabel','Hattie','Winnie','Elsie','Edna','Agnes','Percy','Rupert','Otis','Arlo','Milo','Ollie','Bertie','Alfie','Archie','Wilbur','Gus','Hugo','Iggy','Dot','Twig','Moss','Fern','Willow','Poppy','Daisy','Bramble','Thistle','Heather','Bluebell','Marigold','Tansy','Wren','Robin','Finch','Pippin','Sparrow','Teacup','Kettle','Crouton','Nacho','Tater','Gnocchi','Ravioli','Biscotti','Cannoli','Tiramisu','Churro','Mochaccino','Latte','Chai','Cocoa','Marshmallow','Sherbet','Jellybean','Gumdrop','Sprinkles'];
/* if the list ever runs out, make up a fresh name from soft syllables (never a numbered repeat) */
const SYL=[['Bo','Fi','Lu','Mo','Pi','Zu','Ki','Ta','Ru','No','Wi','Ja','Pe','Do','Su','Ko'],['bble','nkie','mble','ppet','zzle','ffin','ndy','cket','lly','sko','mmo','tsu','rkin','mpkin','dle','zo']];
function freshName(used){for(;;){let n=pick(SYL[0])+pick(SYL[1]);if(Math.random()<.35)n=pick(SYL[0])+pick(SYL[0]).toLowerCase()+pick(SYL[1]);if(!used.has(n))return n}}
const COATS=[
 {k:'Ginger tabby',...PAL.coats.ginger,p:'tabby'},
 {k:'Black',...PAL.coats.black,p:'solid'},
 {k:'Tuxedo',...PAL.coats.tuxedo,p:'tux'},
 {k:'Grey tabby',...PAL.coats.grey,p:'tabby'},
 {k:'Calico',...PAL.coats.calico,p:'calico'},
 {k:'Siamese',...PAL.coats.siamese,p:'point'},
 {k:'Cream',...PAL.coats.cream,p:'tabby'}
];
function coatTex(C){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle=C.b;g.fillRect(0,0,128,128);
  if(C.p==='calico'){for(let k=0;k<7;k++){g.fillStyle=k%2?PAL.cat.patchBlack:PAL.cat.patchOrange;g.beginPath();g.ellipse(rand(50,125),rand(10,118),rand(12,24),rand(10,20),rand(0,3),0,7);g.fill()}}
  if(C.p==='tabby'){g.strokeStyle=C.d;g.lineWidth=5;for(let y=14;y<124;y+=13){g.beginPath();for(let x=40;x<=128;x+=4)g.lineTo(x,y+Math.sin(x*.12+y)*3);g.stroke()}}
  if(C.p==='point'){const gr=g.createLinearGradient(0,60,0,128);gr.addColorStop(0,PAL.cat.pointShadeClear);gr.addColorStop(1,PAL.cat.pointShade);g.fillStyle=gr;g.fillRect(0,60,128,68)}
  const bw=C.p==='tux'?34:20;const gr=g.createLinearGradient(32-bw,0,32+bw,0);gr.addColorStop(0,C.belly+'00');gr.addColorStop(.5,C.belly);gr.addColorStop(1,C.belly+'00');g.fillStyle=gr;g.fillRect(0,0,64,128);
  if(C.p==='tux'){g.fillStyle=C.belly;g.beginPath();g.ellipse(32,0,40,26,0,0,7);g.fill()}
  const t=new THREE.CanvasTexture(c);return t;
}
function buildCat(c){
  const C=COATS[c.coat],coat=new THREE.MeshLambertMaterial({map:coatTex(C)}),fur=LM(C.b),light=LM(C.belly),pt=LM(C.p==='point'?C.pt:C.b),dark=LM(C.d),pink=LM(PAL.cat.nose);
  const eyeMat=LM(PAL.cat.pupil),bib=C.p==='tux'||C.p==='calico'?light:coat,paw=C.p==='tux'?light:pt,snout=C.p==='point'?pt:light;
  const root=new THREE.Group();root.userData.cat=c;
  /* torso: deep chest, a waist, a rounded rump */
  const body=new THREE.Group();root.add(body);
  body.add(mesh(TORSO,coat,1,1,1,0,.01,0));
  if(bib!==coat)body.add(mesh(SPH,bib,.14,.17,.11,0,-.035,.29));
  /* neck is stretched between chest and head every frame */
  const neck=mesh(SPH,fur,1);root.add(neck);
  /* head: round skull, cheek fluff, whisker pads, chin */
  const head=new THREE.Group();root.add(head);
  head.add(mesh(SPH,fur,.18,.17,.18,0,.03,0));
  head.add(mesh(SPH,fur,.2,.13,.15,0,-.04,.03));
  if(C.p==='calico')head.add(mesh(SPH,LM(PAL.cat.patchOrange),.12,.1,.12,-.09,.09,.02));
  if(C.p==='tabby')for(const x of[-.04,0,.04])head.add(mesh(SPH,dark,.014,.016,.07,x,.18,.05));
  for(const s of[-1,1])head.add(mesh(SPH,snout,.045,.036,.04,s*.034,-.06,.155));
  head.add(mesh(SPH,snout,.036,.026,.03,0,-.095,.13));
  head.add(mesh(SPH,pink,.02,.015,.015,0,-.03,.185));
  const eyes=[-1,1].map(s=>{const e=mesh(SPH,eyeMat,.032,.03,.016,s*.075,.035,.165);e.rotation.z=-s*.25;e.userData.sy=.03;head.add(e);return e});
  [-1,1].forEach(s=>{const em=C.p==='calico'?(s<0?LM(PAL.cat.patchOrange):LM(PAL.cat.patchBlack)):pt;const e=mesh(EAR,em,1,.95,.45,s*.105,.14,-.01);e.rotation.set(-.1,0,-s*.35);head.add(e);const ie=mesh(EAR,pink,.6,.62,.25,s*.103,.15,.012);ie.rotation.set(-.1,0,-s*.35);head.add(ie)});
  /* front legs: shoulder, forearm, paw */
  const fronts=[-1,1].map(s=>{const g=new THREE.Group();g.add(mesh(SPH,fur,.085,.13,.095,0,-.06,0));g.add(mesh(FLEG,pt,1,1,1,0,-.08,0));g.add(mesh(SPH,paw,.06,.04,.075,0,-.41,.025));root.add(g);return{g,s}});
  /* hind legs: big thigh, then a knee group so the shin can fold under when sitting */
  const hinds=[-1,1].map(s=>{const g=new THREE.Group();g.add(mesh(SPH,coat,.09,.15,.12,0,-.08,0));const knee=new THREE.Group();knee.position.set(0,-.2,-.02);g.add(knee);knee.add(mesh(SHIN,pt,1));knee.add(mesh(SPH,paw,.06,.04,.075,0,-.22,.025));root.add(g);return{g,knee,s}});
  const tail=[];for(let k=0;k<TAIL;k++){const m=mesh(SPH,C.p==='point'?pt:(C.p==='tabby'&&(k>>2)%2)?dark:fur,1);m.userData.r=.046-k*.02/TAIL;root.add(m);tail.push(m)}
  scene.add(root);
  c.m={root,body,neck,head,eyes,fronts,hinds,tail,eyeMat};
}
/* f*: front leg pivot and angle, lf: front leg length; hp*: hip pivot and angle, kr: knee angle, fs: shin length */
const POSE={
  stand:{by:.44,bz:0,pitch:0,sy:1,hy:.7,hz:.5,hp:0,hr:0,fy:.45,fz:.2,frx:0,lf:1,hpy:.46,hpz:-.22,hrx:0,kr:0,fs:1,tw:0,eye:1},
  graze:{by:.43,bz:0,pitch:.1,sy:1,hy:.26,hz:.62,hp:.7,hr:0,fy:.44,fz:.2,frx:0,lf:1,hpy:.46,hpz:-.22,hrx:0,kr:0,fs:1,tw:0,eye:1},
  sit:{by:.36,bz:-.1,pitch:-.75,sy:1,hy:.88,hz:.26,hp:-.12,hr:0,fy:.44,fz:.12,frx:0,lf:1,hpy:.17,hpz:-.12,hrx:-1.4,kr:1.4,fs:.5,tw:1,eye:1},
  nap:{by:.2,bz:0,pitch:0,sy:.78,hy:.22,hz:.44,hp:.35,hr:.45,fy:.1,fz:.24,frx:-1.45,lf:.5,hpy:.15,hpz:-.16,hrx:-1.45,kr:1.45,fs:.01,tw:1,eye:.12},
  play:{by:.26,bz:0,pitch:0,sy:.95,hy:.34,hz:.5,hp:-.25,hr:0,fy:.28,fz:.2,frx:-.6,lf:.7,hpy:.28,hpz:-.2,hrx:-.8,kr:1.2,fs:.8,tw:1,eye:1}
};
const easeBack=x=>{const u=x-1;return 1+2.70158*u*u*u+1.70158*u*u};
/* how each cat likes to play when clicked: roll on its back, hop about, hunt butterflies or chase its tail */
const TOYS=['roll','hop','butterfly','spin'];
const TAIL=18,tailPts=Array.from({length:TAIL},()=>new THREE.Vector3());
const NECK_BODY=new THREE.Vector3(0,.07,.2),NECK_HEAD=new THREE.Vector3(0,-.04,-.05),UP=new THREE.Vector3(0,1,0),va=new THREE.Vector3(),vb=new THREE.Vector3();
function mkCat(o={}){
  const used=new Set(cats.map(c=>c.name));
  /* every cat gets a name no other cat has: the starting six in order, then any unused name at random, then made-up ones */
  const free=NAMES.filter(n=>!used.has(n));
  const name=o.name||(free.length?(cats.length<6?free[0]:pick(free)):freshName(used));
  const counts=COATS.map((_,k)=>cats.filter(c=>c.coat===k).length);
  const coat=o.coat??counts.indexOf(Math.min(...counts));
  const tc=TOYS.map(k=>cats.filter(c=>c.toy===k).length),tm=Math.min(...tc),toy=o.toy||pick(TOYS.filter((_,k)=>tc[k]===tm));
  const p=o.x!=null?{x:o.x,z:o.z}:randSpot();
  const c={name,coat,toy,x:p.x,z:p.z,hd:rand(-3,3),th:0,st:'sit',t:2,tx:0,tz:0,next:null,fast:false,ph:rand(0,6),mv:0,hunger:rand(.35,.9),energy:rand(.5,1),s:rand(1.35,1.6),seed:rand(0,9),prey:null,off:null,at:false,bare:0,hb:0,lift:0,roll:0,rollT:0,rt:0,pop:1,hunt:0,hopP:0,spin:1,q:{...POSE.stand}};
  c.th=c.hd;buildCat(c);return c;
}
function randSpot(fieldOnly){for(let k=0;k<200;k++){const x=rand(-WX/2+1.5,WX/2-1.5),z=rand(-WZ/2+1.5,WZ/2-1.5),t=typeAt(x,z);if((fieldOnly?t===FIELD:(t===FIELD||t===PATH||t===VEG))&&obst.every(o=>Math.hypot(o.x-x,o.z-z)>o.r))return{x,z}}return{x:4,z:0}}
function findGrass(c){let best=randSpot(true),bs=-9;for(let k=0;k<26;k++){const p=randSpot(true),i=toCell(p.x,p.z);let s=0;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const j=toCell(p.x+dx*.25,p.z+dz*.25);if(j>=0&&type[j]===FIELD)s+=h[j]}s=s/9-Math.hypot(p.x-c.x,p.z-c.z)/30;if(i>=0&&s>bs){bs=s;best=p}}return best}
function setSt(c,st,dur){c.st=st;c.t=dur;c.at=false}
function nearBug(c,max=1e9){let b=null,bd=max;for(const g of bugs){const d=Math.hypot(g.x-c.x,g.z-c.z);if(g.flee<=0&&d<bd){bd=d;b=g}}return b}
function play(c){
  c.hb=.4;c.fast=false;c.next=null;c.prey=null;c.hunt=0;
  const prey=c.toy==='butterfly'?nearBug(c):null;
  if(prey){c.prey=prey;c.fast=true;c.hunt=2;return setSt(c,'chase',8)}
  if(c.toy==='hop'||c.toy==='butterfly'){c.hopP=0;return setSt(c,'hop',rand(4,6))}
  if(c.toy==='spin'){c.spin=Math.random()<.5?-1:1;return setSt(c,'spin',rand(3.5,5))}
  setSt(c,'play',rand(4,6));c.rollT=Math.PI;c.rt=.6;
}
function goTo(c,x,z,next,fast){c.tx=x;c.tz=z;c.next=next||null;c.fast=!!fast;setSt(c,'walk',fast?7:22)}
function decide(c){
  c.fast=false;c.next=null;c.prey=null;c.hunt=0;const r=Math.random();
  if(c.energy<.25)return setSt(c,'nap',rand(9,18));
  if(c.hunger>.45&&r<.8){const g=findGrass(c);return goTo(c,g.x,g.z,'graze')}
  if(r<.14&&bugs.length){c.prey=pick(bugs);return setSt(c,'chase',7)}
  if(r<.22){const p=randSpot();return goTo(c,p.x,p.z,'sit',true)}
  if(r<.42)return setSt(c,'sit',rand(3,7));
  if(r<.58)return setSt(c,'groom',rand(3,6));
  const p=randSpot();goTo(c,p.x,p.z);
}
function step(c,tx,tz,sp,dt){
  const dx=tx-c.x,dz=tz-c.z,d=Math.hypot(dx,dz);if(d<.06)return d;
  const m=Math.min(d,sp*dt),nx=c.x+dx/d*m,nz=c.z+dz/d*m;
  if(typeAt(nx,nz)===OUT){c.t=0;return d}
  c.x=nx;c.z=nz;c.ph+=m*5.5;c.th=Math.atan2(dx,dz);c.mvT=1;return d;
}
function update(c,dt){
  c.hunger=Math.min(1,c.hunger+dt*.012);c.t-=dt;c.mvT=0;const st=c.st;
  if(st==='walk'||st==='chase'||(st==='treat'&&!c.at)){
    let tx=c.tx,tz=c.tz;
    if(st==='chase'){if(!c.prey||c.prey.flee>0||c.t<=0){decide(c);return}tx=c.prey.x;tz=c.prey.z}
    if(st==='treat'){if(!bag){decide(c);return}tx=bag.x+c.off.x;tz=bag.z+c.off.z}
    const sp=(c.fast||st==='treat'?3.1:st==='chase'?2.4:.95)*c.s;
    const d=step(c,tx,tz,sp,dt);
    c.energy=Math.max(0,c.energy-dt*(c.fast||st!=='walk'?.04:.007));
    if(st==='chase'&&d<.7&&c.prey.y<1.7){c.prey.flee=1.8;setSt(c,'pounce',.6);c.prey=null}
    else if(st==='treat'&&d<.08){c.at=true;c.th=Math.atan2(bag.x-c.x,bag.z-c.z);c.hunger=Math.max(0,c.hunger-.3)}
    else if(st==='walk'&&(d<.08||c.t<=0)){const nx=c.next;c.fast=false;c.next=null;if(nx==='graze')setSt(c,'graze',rand(7,13));else if(nx==='sit')setSt(c,'sit',rand(2,5));else decide(c)}
    if(st==='walk')for(const o of cats){if(o===c||o.st==='held')continue;const ox=c.x-o.x,oz=c.z-o.z,od=Math.hypot(ox,oz);if(od<1.4&&od>.01){c.x+=ox/od*dt*.8;c.z+=oz/od*dt*.8}}
  }else if(st==='graze'){
    const mx=c.x+Math.sin(c.hd)*.72*c.s,mz=c.z+Math.cos(c.hd)*.72*c.s,i0=toCell(mx,mz);
    let eaten=0,sum=0,n=0;
    if(i0>=0){const cc=i0%GX,rr=(i0/GX)|0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const r=rr+dr,col=cc+dc;if(r<0||col<0||r>=GZ||col>=GX)continue;const i=r*GX+col;if(type[i]!==FIELD)continue;const w=(dr||dc)?.4:1,e=Math.min(h[i],dt*.5*w);h[i]-=e;eaten+=e;sum+=h[i];n++}}
    c.hunger=Math.max(0,c.hunger-eaten*.07);
    c.th+=rand(-.4,.4)*dt;
    const nx=c.x+Math.sin(c.hd)*.14*dt,nz=c.z+Math.cos(c.hd)*.14*dt;
    if(typeAt(nx,nz)===FIELD){c.x=nx;c.z=nz;c.ph+=.14*dt*5.5;c.mvT=.3}else c.th+=Math.PI*dt;
    if(!n||sum/n<.12){c.bare+=dt;if(c.bare>2.2){c.bare=0;const g=findGrass(c);goTo(c,g.x,g.z,'graze')}}else c.bare=0;
    if(c.hunger<.04||c.t<=0)decide(c);
  }else if(st==='pounce'){
    if(c.t>0)return;
    const b=c.hunt>0?nearBug(c,6):null;
    if(b){c.hunt--;c.prey=b;c.fast=true;setSt(c,'chase',8)}else{c.hunt=0;c.fast=false;setSt(c,Math.random()<.5?'groom':'sit',rand(2,4))}
  }
  else if(st==='hop'){
    /* a hop every .6s: airborne for the first three quarters, then a short crouch and a new direction */
    c.hb-=dt;if(c.hb<=0){c.hb=rand(.8,1.3);spawnHeart(c)}
    c.hopP+=dt/.6;
    if(c.hopP>=1){c.hopP=0;if(c.t<=0){c.energy=Math.max(0,c.energy-.05);return setSt(c,Math.random()<.5?'groom':'sit',rand(2,4))}c.th=c.hd+rand(-1.4,1.4)}
    if(c.hopP<.75){const m=1.25*c.s*dt,nx=c.x+Math.sin(c.th)*m,nz=c.z+Math.cos(c.th)*m,tp=typeAt(nx,nz);if(tp===OUT||tp===WATER)c.th+=Math.PI;else{c.x=nx;c.z=nz}}
  }
  else if(st==='spin'){
    /* chasing its own tail: trots in a tight circle */
    c.hb-=dt;if(c.hb<=0){c.hb=rand(.8,1.3);spawnHeart(c)}
    c.th+=c.spin*6.5*dt;c.hd=c.th;
    const m=1.1*c.s*dt,nx=c.x+Math.sin(c.th)*m,nz=c.z+Math.cos(c.th)*m,tp=typeAt(nx,nz);if(tp!==OUT&&tp!==WATER){c.x=nx;c.z=nz}
    c.ph+=m*7;c.mvT=1;c.energy=Math.max(0,c.energy-dt*.02);
    if(c.t<=0)setSt(c,'sit',rand(2.5,4));
  }
  else if(st==='play'){
    c.hb-=dt;if(c.hb<=0){c.hb=rand(.7,1.2);spawnHeart(c)}
    c.rt-=dt;if(c.rt<=0){c.rt=rand(.7,1.5);const back=Math.round((c.roll-Math.PI)/(Math.PI*2))*Math.PI*2+Math.PI;c.rollT=back+rand(-1.3,1.3)+(Math.random()<.3?(Math.random()<.5?-1:1)*Math.PI*2:0)}
    c.energy=Math.max(0,c.energy-dt*.02);
    if(c.t<=0)setSt(c,Math.random()<.6?'groom':'sit',rand(2,4));
  }
  else if(st==='nap'){c.energy=Math.min(1,c.energy+dt*.07);if(c.t<=0)setSt(c,'sit',rand(1.5,3))}
  else if(st==='treat'){if(!bag)decide(c)}
  else if(st==='sit'||st==='groom'){c.energy=Math.min(1,c.energy+dt*.012);if(c.t<=0)decide(c)}
  for(const o of obst){const ox=c.x-o.x,oz=c.z-o.z,od=Math.hypot(ox,oz);if(od<o.r&&od>.01){c.x=o.x+ox/od*o.r;c.z=o.z+oz/od*o.r}}
}
function applyCat(c,dt,t){
  const sitting=c.st==='sit'||c.st==='groom'||(c.st==='treat'&&c.at);
  const P=c.st==='play'?POSE.play:c.st==='nap'?POSE.nap:sitting?POSE.sit:c.st==='graze'?POSE.graze:POSE.stand;
  const q=c.q,k=Math.min(1,dt*7);for(const key in P)q[key]+=(P[key]-q[key])*k;
  c.hd+=angDiff(c.th,c.hd)*Math.min(1,dt*7);
  c.mv+=((c.mvT||0)-c.mv)*Math.min(1,dt*10);
  let lt=0;
  if(c.st==='held')lt=1.1;
  else if(c.st==='pounce')lt=Math.sin((1-Math.max(0,c.t)/.6)*Math.PI)*.8;
  else if(c.st==='hop')lt=c.hopP<.75?Math.sin(c.hopP/.75*Math.PI)*.55:0;
  else if(typeAt(c.x,c.z)===WATER)lt=.42;
  c.lift+=(lt-c.lift)*Math.min(1,dt*(c.st==='pounce'||c.st==='hop'?30:9));
  /* rolling: ease the roll toward its target, and roll across the ground as it turns */
  if(c.st!=='play'){c.rollT=0;c.roll=angDiff(c.roll,0)}
  const r0=c.roll;c.roll+=(c.rollT-c.roll)*Math.min(1,dt*(c.st==='play'?4:6));
  if(c.st==='play'){const d=-(c.roll-r0)*.19*c.s,nx=c.x+Math.cos(c.hd)*d,nz=c.z-Math.sin(c.hd)*d,tp=typeAt(nx,nz);if(tp!==OUT&&tp!==WATER){c.x=nx;c.z=nz}}
  const rollLift=Math.max(0,.19-q.by*Math.cos(c.roll))*c.s;
  c.pop=Math.min(1,c.pop+dt*2.2);
  const m=c.m;
  m.root.position.set(c.x,c.lift+rollLift,c.z);m.root.rotation.y=c.hd;m.root.scale.setScalar(c.s*Math.max(.001,easeBack(c.pop)));
  m.root.rotation.z=c.st==='held'?(reduce?0:Math.sin(t*3)*.12):c.roll;
  const br=c.st==='nap'&&!reduce?1+Math.sin(t*2+c.seed)*.04:1;
  const air=c.st==='hop'&&c.hopP<.75&&!reduce?c.hopP/.75:-1;
  m.body.position.set(0,q.by,q.bz);m.body.rotation.x=q.pitch+(air>=0?-.3*Math.cos(air*Math.PI):0);m.body.scale.set(1,q.sy*br,1);
  let bob=0,hr=q.hr,hp=q.hp;
  if(c.st==='groom'&&!reduce){bob=Math.sin(t*9)*.05-.12;hr=.6;hp=.5}
  if(c.st==='graze'&&!reduce)bob=Math.sin(t*12)*.015;
  if(c.st==='spin'){hr=c.spin*.7;hp=.25}
  m.head.position.set(0,q.hy+bob,q.hz);m.head.rotation.set(hp,hr,c.st==='nap'?.3:0);
  va.copy(NECK_BODY).multiply(m.body.scale).applyEuler(m.body.rotation).add(m.body.position);
  vb.copy(NECK_HEAD).applyEuler(m.head.rotation).add(m.head.position);
  m.neck.position.addVectors(va,vb).multiplyScalar(.5);
  const nl=vb.sub(va).length();m.neck.quaternion.setFromUnitVectors(UP,vb.divideScalar(nl||1));m.neck.scale.set(.125,nl/2+.08,.115);
  const blink=((t+c.seed)%4.5)<.12?.15:1;
  for(const e of m.eyes)e.scale.y=e.userData.sy*Math.min(q.eye,blink);
  const held=c.st==='held';
  const bat=(s,front)=>reduce?0:c.st==='play'?Math.sin(t*(front?9:7)+s*1.7)*(front?.55:.4):air>=0?Math.sin(air*Math.PI)*(front?-.75:.7):0;
  const swing=(s,front)=>bat(s,front)+(held?Math.sin(t*4+s*3+(front?0:1.5))*.25:Math.sin(c.ph+(front?0:Math.PI)+(s>0?Math.PI:0))*.6*c.mv);
  for(const L of m.fronts){
    L.g.position.set(L.s*.095,q.fy,q.fz);L.g.rotation.x=q.frx+swing(L.s,true);
    L.g.scale.y=Math.max(.01,q.lf);L.g.visible=q.lf>.05;
  }
  for(const L of m.hinds){
    const sw=swing(L.s,false);
    L.g.position.set(L.s*.11,q.hpy,q.hpz);L.g.rotation.x=q.hrx+sw;
    L.knee.rotation.x=q.kr-Math.max(0,sw)*.8;L.knee.scale.y=Math.max(.01,q.fs);L.knee.visible=q.fs>.05;
  }
  const sway=c.st==='spin'?c.spin*1.8:reduce?0:Math.sin(t*2.2+c.seed),flick=reduce?0:Math.sin(t*1.7+c.seed)*.35;
  const n=m.tail.length,R=c.st==='nap'?.5:.44;
  for(let i=0;i<n;i++){
    const s=i/(n-1);
    const ux=sway*s*s*.35,uy=.5+s*.5-(held?s*.9:0),uz=-.42-s*.32+s*s*.12;
    const ph=s*1.9+flick*s,wx=Math.sin(ph)*R,wy=.08+.05*(1-s),wz=-Math.cos(ph)*R*.95-.04;
    tailPts[i].set(ux+(wx-ux)*q.tw,uy+(wy-uy)*q.tw,uz+(wz-uz)*q.tw);
  }
  for(let i=0;i<n;i++){
    const seg=m.tail[i],r=seg.userData.r,a=tailPts[i],b=tailPts[Math.min(n-1,i+1)],p=tailPts[Math.max(0,i-1)];
    va.subVectors(b,p);const len=va.length();
    seg.position.copy(a);if(len>1e-4)seg.quaternion.setFromUnitVectors(UP,va.divideScalar(len));
    seg.scale.set(r,Math.max(r,len*.85),r);
  }
}

/* ---------- sprites, bugs, bag ---------- */
function canvasTex(w,draw){const c=document.createElement('canvas');c.width=c.height=w;draw(c.getContext('2d'));return new THREE.CanvasTexture(c)}
const heartTex=canvasTex(64,g=>{g.fillStyle=PAL.heart;g.beginPath();g.moveTo(32,56);g.bezierCurveTo(-4,32,12,4,32,20);g.bezierCurveTo(52,4,68,32,32,56);g.fill()});
const zTex=canvasTex(64,g=>{g.font='bold 48px sans-serif';g.textAlign='center';g.lineWidth=6;g.strokeStyle=PAL.snooze.outline;g.strokeText('z',32,46);g.fillStyle=PAL.snooze.fill;g.fillText('z',32,46)});
const hearts=[];
function spawnHeart(c){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:heartTex,transparent:true,depthWrite:false}));s.scale.set(.38,.38,1);s.position.set(c.x+rand(-.2,.2),1.4*c.s,c.z);scene.add(s);hearts.push({s,life:1,vx:rand(-.2,.2)})}
const zMat=new THREE.SpriteMaterial({map:zTex,transparent:true,depthWrite:false});
const zs=[];function mkZ(){const s=new THREE.Sprite(zMat.clone());s.visible=false;scene.add(s);zs.push(s);return s}for(let k=0;k<36;k++)mkZ();
const bugs=[];
function mkBug(){
  const g=new THREE.Group(),col=pick(PAL.butterfly.wings);
  const wm=new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide});
  const wg=new THREE.PlaneGeometry(.22,.2);wg.rotateX(-Math.PI/2);
  const L=new THREE.Group(),R=new THREE.Group();const lw=new THREE.Mesh(wg,wm);lw.position.x=-.11;L.add(lw);const rw=new THREE.Mesh(wg,wm);rw.position.x=.11;R.add(rw);
  lw.castShadow=rw.castShadow=true;g.add(L,R,mesh(SPH,LM(PAL.butterfly.body),.025,.025,.09));
  g.scale.setScalar(1.7);scene.add(g);
  const p=randSpot();return{g,L,R,x:p.x,z:p.z,y:rand(.9,1.6),a:rand(0,6),ph:rand(0,6),flee:0};
}
function updBug(b,dt,t){
  b.a+=rand(-1,1)*dt*3;const sp=b.flee>0?2:.8;
  b.x+=Math.cos(b.a)*sp*dt;b.z+=Math.sin(b.a)*sp*dt;
  const lx=WX/2-2.5,lz=WZ/2-2.5;
  if(Math.abs(b.x)>lx){b.a=Math.PI-b.a;b.x=Math.sign(b.x)*lx}if(Math.abs(b.z)>lz){b.a=-b.a;b.z=Math.sign(b.z)*lz}
  if(b.flee>0){b.flee-=dt;if(b.flee<=0){const p=randSpot();b.x=p.x;b.z=p.z;b.y=6}}
  const yt=b.flee>0?6:1.2+Math.sin(t*1.3+b.ph)*.35;b.y+=(yt-b.y)*Math.min(1,dt*(b.flee>0?2.5:1.2));
  const f=reduce?.5:Math.sin(t*16+b.ph)*.9;
  b.g.position.set(b.x,b.y,b.z);b.g.rotation.y=-b.a+Math.PI/2;b.L.rotation.z=-f;b.R.rotation.z=f;
}
let bag=null;
const bagMesh=new THREE.Group();
bagMesh.add(mesh(new THREE.BoxGeometry(1,1,1),LM(PAL.treatBag.body),.38,.44,.28,0,.22,0));
bagMesh.add(mesh(new THREE.BoxGeometry(1,1,1),LM(PAL.treatBag.band),.39,.1,.3,0,.48,0));
bagMesh.add(mesh(SPH,LM(PAL.treatBag.label),.1,.06,.02,0,.24,.145));
bagMesh.visible=false;scene.add(bagMesh);

/* ---------- loop ---------- */
const cats=[];let T=0,last=0,lastGrass=0,drag=null,hover=null,press=null,sowing=false,lastSow=0;
function sow(x,z){
  const i0=toCell(x,z);if(i0<0)return;
  for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){const d=Math.hypot(dx,dz);if(d>3.5)continue;const i=toCell(x+dx*.25,z+dz*.25);if(i<0||type[i]!==FIELD)continue;boost[i]=Math.min(1,boost[i]+.55*(1-d/3.5*.7))}
}
function frame(now){
  const dt=Math.min(.05,(now-(last||now))/1000);last=now;T+=dt;const t=T;
  const k=.12*dt;
  for(let i=0;i<h.length;i++){let v=h[i];if(boost[i]>0){const m=Math.min(boost[i],dt*1.3);boost[i]-=m;v+=m}v+=k*(.08+v)*(1-v);h[i]=v>1?1:v}
  if(now-lastGrass>110){lastGrass=now;paintGrass()}
  for(const c of cats){if(c.st!=='held')update(c,dt);applyCat(c,dt,t)}
  for(const b of bugs)updBug(b,dt,t);
  if(bag){bag.t-=dt;bagMesh.position.set(bag.x,0,bag.z);bagMesh.rotation.z=bag.t>6.8&&!reduce?Math.sin(t*30)*.15:0;if(bag.t<=0){bag=null;bagMesh.visible=false}}
  for(let i=hearts.length-1;i>=0;i--){const p=hearts[i];p.life-=dt*.8;p.s.position.y+=dt*.8;p.s.position.x+=p.vx*dt;p.s.material.opacity=Math.max(0,p.life);if(p.life<=0){scene.remove(p.s);p.s.material.dispose();hearts.splice(i,1)}}
  let zi=0;for(const c of cats)if(c.st==='nap')for(let j=0;j<3;j++){const s=zs[zi]||mkZ();zi++;const p=(t*.35+j/3)%1;s.visible=true;s.position.set(c.x+Math.sin(c.hd)*.3+p*.3,.7+p*1.1,c.z+Math.cos(c.hd)*.3);const sc=.22+p*.18;s.scale.set(sc,sc,1);s.material.opacity=Math.sin(p*Math.PI)}
  for(;zi<zs.length;zi++)zs[zi].visible=false;
  if(!reduce){cloud.position.x+=dt*.35;if(cloud.position.x>WX/2+6)cloud.position.x=-WX/2-6}
  renderer.render(scene,camera);
  /* name tag over the hovered (or carried) cat */
  const tc=drag?drag.cat:hover;
  if(tc&&cats.includes(tc)){const v=new THREE.Vector3(tc.x,tc.lift+(tc.st==='nap'||tc.st==='play'?.9:1.45)*tc.s,tc.z).project(camera);tagEl.style.display='block';tagEl.textContent=tc.name;tagEl.style.left=((v.x+1)/2*stage.clientWidth)+'px';tagEl.style.top=((1-v.y)/2*stage.clientHeight)+'px'}
  else tagEl.style.display='none';
  updHover(now);
  updSketch(dt,now);
  requestAnimationFrame(frame);
}

/* bring a new cat out where the garden was clicked; returns false if it can't */
function spawnAt(x,z){
  const tp=typeAt(x,z);if(tp!==FIELD&&tp!==PATH&&tp!==VEG)return false;
  const c=mkCat({x,z});c.pop=0;c.th=c.hd=rand(-.6,.6);setSt(c,'sit',rand(2.5,4));cats.push(c);return true;
}
/* treat shaker button: the bag lands somewhere central and every cat runs over */
const treatBtn=document.getElementById('treat');
treatBtn.addEventListener('click',()=>{
  interacted=true;
  let p=randSpot();for(let k=0;k<40&&(Math.abs(p.x)>9||Math.abs(p.z)>5);k++)p=randSpot();
  bag={x:p.x,z:p.z,t:8};bagMesh.visible=true;bagMesh.position.set(bag.x,0,bag.z);
  /* seat the cats in rings round the bag, inner ring first, with room for tails so nobody sits on anybody.
     Slots in the pond, the beds or under trees are skipped, and each slot goes to the nearest free cat. */
  const free=cats.filter(c=>c.st!=='held'),slots=[];
  for(let ring=0;slots.length<free.length&&ring<10;ring++){
    const r=1.25+ring*1.55,m=Math.max(5,Math.floor(Math.PI*2*r/1.45)),a0=rand(0,Math.PI*2); /* a sitting cat's curled tail reaches ~.6 either side */
    for(let j=0;j<m;j++){const a=a0+j/m*Math.PI*2,x=bag.x+Math.cos(a)*r,z=bag.z+Math.sin(a)*r,tp=typeAt(x,z);if((tp===FIELD||tp===PATH||tp===VEG)&&obst.every(o=>Math.hypot(o.x-x,o.z-z)>o.r+.3))slots.push({x,z})}
  }
  for(const sl of slots){
    if(!free.length)break;
    let bi=0,bd=Infinity;free.forEach((c,i)=>{const d=Math.hypot(c.x-sl.x,c.z-sl.z);if(d<bd){bd=d;bi=i}});
    const c=free.splice(bi,1)[0];c.off={x:sl.x-bag.x,z:sl.z-bag.z};c.fast=false;c.next=null;setSt(c,'treat',10);
  }
  if(!reduce){treatBtn.classList.remove('shake');void treatBtn.offsetWidth;treatBtn.classList.add('shake')}
});
treatBtn.addEventListener('animationend',()=>treatBtn.classList.remove('shake'));

/* ---------- pointer ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),gplane=new THREE.Plane(new THREE.Vector3(0,1,0),0),gp=new THREE.Vector3();
let ptr=null; /* last pointer position over the garden, in client pixels */
const hv=new THREE.Vector3();
function aimAt(x,y){const r=renderer.domElement.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera)}
function aim(e){ptr={x:e.clientX,y:e.clientY};aimAt(ptr.x,ptr.y)}
/* a cat under the pointer; cats are small on screen, so a pointer just beside one counts too */
function hitCat(){
  const hs=ray.intersectObjects(cats.map(c=>c.m.root),true);for(const x of hs){let o=x.object;while(o&&!o.userData.cat)o=o.parent;if(o)return o.userData.cat}
  if(!ptr)return null;
  const r=renderer.domElement.getBoundingClientRect();let best=null,bd=22;
  for(const c of cats){hv.set(c.x,c.lift+.4*c.s,c.z).project(camera);const d=Math.hypot(r.left+(hv.x+1)/2*r.width-ptr.x,r.top+(1-hv.y)/2*r.height-ptr.y);if(d<bd){bd=d;best=c}}
  return best;
}
/* cats move under a still pointer, so re-check what's under it a few times a second */
let lastHover=0;
function updHover(now){
  if(!ptr||drag||press||now-lastHover<100)return;lastHover=now;
  aimAt(ptr.x,ptr.y);hover=hitCat();el.style.cursor=hover?'grab':'pointer';
}
function groundPt(){return ray.ray.intersectPlane(gplane,gp)}
const el=renderer.domElement;
el.addEventListener('pointerdown',e=>{
  interacted=true;aim(e);const c=hitCat();el.setPointerCapture(e.pointerId);
  if(c){drag={cat:c,sx:e.clientX,sy:e.clientY,moved:false};el.style.cursor='grabbing'}
  else{const p=groundPt();if(p)press={sx:e.clientX,sy:e.clientY,x:p.x,z:p.z}}
});
el.addEventListener('pointermove',e=>{
  aim(e);
  if(drag){
    if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>6){drag.moved=true;setSt(drag.cat,'held',0)}
    if(drag.moved){const p=groundPt();if(p){const c=drag.cat;const dx=p.x-c.x;if(Math.abs(dx)>.01)c.th=dx>0?Math.PI/2:-Math.PI/2;c.x=Math.max(-WX/2+1.5,Math.min(WX/2-1.5,p.x));c.z=Math.max(-WZ/2+1.5,Math.min(WZ/2-1.5,p.z))}}
    return;
  }
  if(press&&!sowing&&Math.hypot(e.clientX-press.sx,e.clientY-press.sy)>6){sowing=true;lastSow=performance.now();sow(press.x,press.z)}
  if(sowing){if(performance.now()-lastSow>60){lastSow=performance.now();const p=groundPt();if(p)sow(p.x,p.z)}return}
  hover=hitCat();el.style.cursor=hover?'grab':'pointer';
});
function up(){
  if(drag){const c=drag.cat;if(!drag.moved)play(c);else{if(typeAt(c.x,c.z)===WATER||typeAt(c.x,c.z)===OUT){const p=randSpot();c.x=p.x;c.z=p.z}setSt(c,Math.random()<.6?'groom':'sit',rand(2,4))}drag=null;el.style.cursor=hover?'grab':'pointer'}
  if(press&&!sowing&&!spawnAt(press.x,press.z))sow(press.x,press.z);
  press=null;sowing=false;
}
el.addEventListener('pointerup',up);el.addEventListener('pointercancel',()=>{press=null;up()});
el.addEventListener('pointerleave',()=>{ptr=null;if(!drag)hover=null});

/* ---------- sketch hint ----------
   Instead of written instructions, a cursor draws a pencil ring on an empty patch,
   taps inside it and a cat pops out, showing what a click on the garden does.
   It plays up to three times, ten seconds apart, until the visitor clicks, drags
   or shakes the treats themselves. */
const sketchEl=document.getElementById('sketch'),SVGNS='http://www.w3.org/2000/svg';
let sketch=null,hintN=0,hintAt=0,interacted=false;
/* prefers the middle of the garden, where the eye lands first */
function hintSpot(){for(let k=0;k<120;k++){const p=randSpot(true),m=k<60?.55:1;if(Math.abs(p.x)<(WX/2-4)*m&&Math.abs(p.z)<(WZ/2-3)*m&&cats.every(c=>Math.hypot(c.x-p.x,c.z-p.z)>2.6)&&obst.every(o=>Math.hypot(o.x-p.x,o.z-p.z)>o.r+2.2)&&[0,1,2,3,4,5,6,7].every(k=>{const t=typeAt(p.x+Math.cos(k*.785)*2,p.z+Math.sin(k*.785)*2);return t!==WATER&&t!==OUT}))return p}return null}
function svg(tag,attrs){const n=document.createElementNS(SVGNS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);return n}
function startSketch(){
  const p=hintSpot();if(!p)return false;
  const w=el.clientWidth,hh=el.clientHeight,a0=rand(0,6),ph=rand(0,6),N=60,v=new THREE.Vector3();
  const scr=()=>[(v.x+1)/2*w,(1-v.y)/2*hh];
  let d='';
  for(let i=0;i<=N;i++){
    const u=i/N,a=a0+u*Math.PI*2.25,r=1.7*(1+.06*Math.sin(a*2+ph)+.06*u); /* a little past a full turn, drifting outward like a hand-drawn loop */
    v.set(p.x+Math.cos(a)*r,.02,p.z+Math.sin(a)*r).project(camera);const [x,y]=scr();
    d+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
  }
  v.set(p.x,.02,p.z).project(camera);const centre=scr();
  const path=svg('path',{d});sketchEl.appendChild(path);
  const len=path.getTotalLength();path.style.strokeDasharray=len;path.style.strokeDashoffset=len;
  const ripple=svg('circle',{class:'ripple',cx:centre[0],cy:centre[1],r:0});ripple.style.opacity=0;sketchEl.appendChild(ripple);
  /* an arrow pointer with its tip at 0,0 */
  const cur=svg('g',{class:'cursor'});cur.appendChild(svg('path',{d:'M0 0L0 17L4.5 13L7.6 20L10.4 18.8L7.4 12L13 12Z'}));sketchEl.appendChild(cur);
  sketch={p,path,len,ripple,cur,centre,t:0,done:false};return true;
}
function updSketch(dt,now){
  /* wall-clock timing: the first ring starts half a second after the garden appears */
  if(!hintAt)hintAt=now+500;
  if(!sketch){if(!interacted&&hintN<3&&!drag&&!press&&!bag&&now>=hintAt){hintAt=now+10000;if(startSketch())hintN++}return}
  const s=sketch;s.t+=dt;const t=s.t;
  const ease=x=>1-(1-x)*(1-x);
  /* 0–.9s draw the ring with the cursor at the pencil tip, glide to the middle, tap at 1.2s, cat at 1.3s */
  const drawn=reduce?1:ease(Math.min(1,t/.9));
  s.path.style.strokeDashoffset=s.len*(1-drawn);
  const tip=s.path.getPointAtLength(s.len*drawn),g=reduce?1:ease(Math.min(1,Math.max(0,(t-.9)/.3)));
  const cx=tip.x+(s.centre[0]-tip.x)*g,cy=tip.y+(s.centre[1]-tip.y)*g;
  const tap=reduce?0:Math.max(0,Math.sin(Math.min(1,Math.max(0,(t-1.2)/.2))*Math.PI));
  s.cur.setAttribute('transform',`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${(1-tap*.18).toFixed(3)})`);
  if(t>=(reduce?.4:1.2)){const r=Math.min(1,(t-(reduce?.4:1.2))/.5);s.ripple.setAttribute('r',(6+r*22).toFixed(1));s.ripple.style.opacity=(1-r).toFixed(2)}
  if(!s.done&&t>=(reduce?.5:1.3)){s.done=true;spawnAt(s.p.x,s.p.z)}
  const fade=Math.max(0,Math.min(1,1-(t-1.9)/.6));s.path.style.opacity=fade;s.cur.style.opacity=Math.min(fade,reduce?1:Math.min(1,t/.15));
  if(t>2.5){s.path.remove();s.ripple.remove();s.cur.remove();sketch=null}
}

/* ---------- size ---------- */
function fit(){
  const w=stage.clientWidth,hh=stage.clientHeight;if(!w||!hh)return;
  renderer.setSize(w,hh,false);camera.aspect=w/hh;camera.updateProjectionMatrix();
  const dir=new THREE.Vector3(0,.84,.55).normalize(),tgt=new THREE.Vector3(0,0,.4);
  const pts=[[-WX/2,0,-WZ/2],[WX/2,0,-WZ/2],[-WX/2,0,WZ/2],[WX/2,0,WZ/2],[0,3.4,-WZ/2],[-WX/2,3,-WZ/2],[WX/2,3,-WZ/2],[0,6.4,-7]].map(p=>new THREE.Vector3(...p));
  for(let d=12;d<220;d+=.5){camera.position.copy(tgt).addScaledVector(dir,d);camera.lookAt(tgt);camera.updateMatrixWorld();if(pts.every(p=>{const q=p.clone().project(camera);return Math.abs(q.x)<.97&&Math.abs(q.y)<.95}))break}
}
const ro=new ResizeObserver(fit);

/* ---------- start ---------- */
function start(d){
  d=d||{};
  paintMap();initGrass();
  stage.prepend(el);
  fit();ro.observe(stage);
  if(Array.isArray(d.cats)&&d.cats.length){for(const o of d.cats)cats.push(mkCat({name:o.name,coat:o.coat,x:o.x,z:o.z}))}
  else for(let k=0;k<6;k++)cats.push(mkCat());
  const opening=['graze','nap','groom','walk','graze','sit'];
  cats.forEach((c,k)=>{const s=opening[k%opening.length];if(s==='walk')decide(c);else setSt(c,s,rand(5,12))});
  for(let k=0;k<4;k++)bugs.push(mkBug());
  paintGrass();
  window.claude?.hot?.snapshot?.(()=>({cats:cats.map(c=>({name:c.name,coat:c.coat,x:c.x,z:c.z}))}));
  requestAnimationFrame(frame);
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
