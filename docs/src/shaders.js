'use strict';
// Shared lighting, atmosphere, mountain, lake, building and canopy shaders.
let U, wallMat, treeMat, shapeMat;
const shared = `
uniform float uTime;
uniform float dusk,night,dtime,source,grid,photo,cover,buildings;
uniform vec3 tint,horizon,topcol,lightdir;
uniform sampler2D noiseMap;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 fogged(vec3 c,vec3 wp){
 vec3 D=wp-cameraPosition;float d=length(D);
 float u=clamp(.000165*(wp.y-930.),0.,.52);
 float f=(1.-exp(-d*(.000084+night*.000046)*(1.-u)))*.82;
 vec3 air=mix(vec3(.457,.644,.842),vec3(.846,.546,.435),dusk);
 air=mix(air,vec3(.079,.119,.216),night);
 air=mix(air,horizon,smoothstep(13500.,49000.,d));
 f=clamp(f+smoothstep(29000.,49000.,d)*.78,0.,1.);
 return mix(c,air,f);
}
float gridLine(vec2 coord){
 vec2 fw=max(fwidth(coord),vec2(.0001));
 vec2 px=abs(fract(coord-.5)-.5)/fw;
 return 1.-min(min(px.x,px.y),1.);
}
`;
function shader(v, f, details = {}) {
  return new T.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: v,
    fragmentShader: shared + f,
    side: T.DoubleSide,
    ...details,
  });
}
const basicVertex = `
varying vec3 wp,nn;
void main(){
 wp=position;
 nn=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`;
const scenery = `
uniform sampler2D wideMap,cityMap,detail,customMap,streetMap;
uniform vec3 streetCenter;
uniform vec4 rect;
uniform vec2 offset;
uniform float detailed,ownPhoto;
varying vec3 wp,nn;
uniform sampler2D reliefData, stoneData, bankData, mirrorMap;
uniform mat4 mirrorVP;
uniform float reflecting, mirrorValid, snowline;
vec3 alpineSurface(vec3 ground,vec3 n,vec2 x,float d,float nd) {
 vec2 uv=(x+vec2(30720.,-3840.)+15.)/vec2(61440.,42240.);
 vec3 topo=texture2D(reliefData,vec2(uv.x,1.-uv.y)).rgb;
 float amplitude=smoothstep(1120.,1800.,wp.y);
 float aspect=dot(n,normalize(vec3(.88,.0,-.39)));
 vec2 rockUV=(x+wp.y*vec2(.46,-.53))*.00083;
 vec3 outcrop=texture2D(stoneData,rockUV).rgb;
 vec3 grain=texture2D(stoneData,mat2(.56,.828,-.828,.56)*rockUV*6.24).rgb;
 float cut=(outcrop.b-.5)*1.65+(grain.b-.5)*.49;
 float veg=smoothstep(.012,.12,ground.g-ground.r);
 float h=wp.y;
 float incline=1.-n.y;
 float rockiness=smoothstep(.048,.32,incline+cut*.067+.19*(1.-veg))*(1.-veg*.83);
 vec3 grad=vec3(outcrop.r-.5,0.,outcrop.g-.5)+vec3(grain.r-.5,0.,grain.g-.5)*.65;
 vec3 ns=normalize(n+grad*(.17+rockiness*.79));
 float ice=smoothstep(.73,.985,ground.b)*smoothstep(.8,.985,ground.g)*smoothstep(3000.,3650.,h);
 float level=h-snowline-n.z*245.+(topo.b-.5)*-130.+cut*275.+(1.-veg)*65.;
 float snow=smoothstep(-155.,160.,level)*smoothstep(.536,.869,n.y-cut*.29);
 snow=max(snow*.97,ice*.77);
 float ridge=(topo.b-.5)*.42;
 float ao=clamp(1.14-topo.r*.78+ridge,.48,1.17);
 float penumbra=smoothstep(.39-dusk*.28,.64-dusk*.31,topo.g);
 vec3 stone=mix(vec3(.266,.248,.237),vec3(.462,.425,.379),ground.r);
 vec3 alpine=mix(ground*.84+vec3(.035,.039,.025),stone,rockiness*.59);
 alpine=mix(alpine,vec3(.145,.282,.125)*(.77+ground.g*.87)+ground*.22,veg*.6);
 alpine*=1.+cut*(.28+rockiness*.32);
 vec3 shadow=vec3(.455,.557,.714)*ao;
 vec3 direct=vec3(.84,.705,.53)*(1.-penumbra*.86)*pow(max(0.,dot(ns,lightdir)),.85);
 vec3 sunlit=alpine*(shadow+direct);
 vec3 snowColor=vec3(.90,.934,1.)*(shadow*.96+direct*.9+.06)*(1.+cut*.067);
 vec3 darkSnow=vec3(.275,.367,.52);
 snowColor=mix(snowColor,darkSnow,rockiness*(1.-n.y)*.28);
 vec3 result=mix(sunlit,snowColor,snow);
 float border=smoothstep(0.,.04,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 result=mix(ground*.74,result,border);
 return result;
}
vec3 glacialWater(vec2 x,float depth, float d) {
 vec3 E=normalize(cameraPosition-wp);
 float t=uTime;
 vec2 p=x*.00075;
 vec3 chop=texture2D(stoneData,p*vec2(1.8,4.2)+t*vec2(-.0015,.0032)).rgb;
 vec3 breeze=texture2D(stoneData,p*vec2(7.8,22.)+t*vec2(.005,-.012)).rgb;
 vec3 wind=texture2D(stoneData,p*vec2(29.,73.)-t*vec2(.006,.024)).rgb;
 vec2 wake=(chop.xy-.5)*.52+(breeze.xy-.5)*.84+(wind.xy-.5)*.72;
 vec3 norm=normalize(vec3(wake.x*.14,1.,wake.y*.17));
 float facing=clamp(dot(norm,E),.0,1.);
 float fresnel=.085+.84*pow(1.-facing,3.5);
 vec3 reflected=mix(topcol,horizon,pow(1.-facing,3.));
 if(mirrorValid>.5){
  vec4 pr=mirrorVP*vec4(wp.x,2508.5,wp.z,1.);
  vec2 uv=.5+.5*pr.xy/pr.w+wake*vec2(.015,.048);
  reflected=mix(reflected,texture2D(mirrorMap,clamp(uv,.001,.999)).rgb,smoothstep(0.,.045,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))));
 }
 float cloudShadow=texture2D(stoneData,p*.43+vec2(-.00041,.00028)*t).b;
 vec3 turquoise=mix(vec3(.032,.335,.396),vec3(.027,.575,.597),cloudShadow*.84+chop.z*.25);
 turquoise=mix(vec3(.347,.776,.715),turquoise,smoothstep(1.,83.,depth+chop.z*13.));
 float spark=pow(max(0.,dot(normalize(E+lightdir),norm)),320.);
 vec3 lake=mix(turquoise*tint,reflected,fresnel)+vec3(1.,.87,.67)*spark*1.25*(1.-night);
 float edge=(1.-smoothstep(1.,4.,depth))*.30;
 return lake+edge*vec3(.64,.96,.91)*breeze.z*tint;
}

void main(){
 if(reflecting>.5&&wp.y<2509.5)discard;
 vec2 x=wp.xz;float d=distance(cameraPosition,wp);
 vec2 uv=(x+vec2(38400.,23040.))/76800.;
 vec2 small=(x+vec2(20480.,11240.))/40960.;
 vec3 farGround=texture2D(wideMap,vec2(uv.x,1.-uv.y)).rgb;
 vec3 ground=texture2D(cityMap,vec2(small.x,1.-small.y)).rgb;
 vec2 edge=min(small,1.-small);
 vec3 c=mix(farGround,ground,smoothstep(.001,.025,min(edge.x,edge.y)));
 float veg=clamp((c.g-c.r)*4.+(c.g-c.b)*2.3,0.,1.);
 float city=1.-smoothstep(950.,1290.,wp.y);
 float grit=texture2D(noiseMap,x*.0029).r*.68+texture2D(noiseMap,x*.019).g*.32;
 vec3 albedo=c;
 albedo=mix(c,vec3(.21,.286,.155)*(.69+grit*.65),veg*.45);
 albedo=mix(albedo,vec3(.412,.389,.343),city*.37*(1.-veg));
 albedo=mix(albedo,vec3(.121,.224,.135)+c*.24,veg*.27*(1.-city));
 vec4 a=vec4(0.);
 if(detailed>.5){
  vec2 dt=(wp.xz-offset)/960.;
  a=texture2D(detail,vec2(dt.x,1.-dt.y));

 }
 vec3 n=normalize(nn);float nd=max(0.,dot(n,lightdir));
 vec3 terrainLight=vec3(.61,.685,.79)+nd*vec3(.62,.53,.395);
 float altitude=smoothstep(1170.,1730.,wp.y);
 albedo*=terrainLight*(.918+.18*grit);
 if(altitude>.0001&&photo<.5){
  albedo=mix(albedo,alpineSurface(c,n,x,d,nd),altitude);
  if(abs(x.x-3570.)<1249.&&abs(x.y-21610.)<1249.){
   vec2 suv=(x-vec2(2320.,20360.))/2500.;
   float depth=(texture2D(bankData,vec2(suv.x,1.-suv.y)).r-.5)*360.+(grit-.5)*5.;
   float gravel=smoothstep(-36.,-5.,depth)+smoothstep(.48,.98,albedo.b)*smoothstep(-100.,-25.,depth);
   albedo=mix(albedo,vec3(.485,.466,.412)*(.58+.75*grit)*terrainLight,clamp(gravel,0.,1.));
   if(depth>-1.5&&reflecting<.5)albedo=mix(albedo,glacialWater(x,depth,d)/tint,smoothstep(-1.5,1.6,depth));
  }
 }
 albedo=mix(albedo,a.rgb*terrainLight,a.a*(1.-smoothstep(2230.,3390.,d)));
 // A local camera-scale texture keeps painted lines sharp at pedestrian height.
 if(streetCenter.z>.5 && d<52.){
   vec2 uvLocal=(x-streetCenter.xy)/96.+.5;
   vec4 asphalt=texture2D(streetMap,vec2(uvLocal.x,1.-uvLocal.y));
   float fade=1.-smoothstep(.30,.49,max(abs(uvLocal.x-.5),abs(uvLocal.y-.5)));
   float shade=mix(.63,1.,smoothstep(.13,.33,albedo.r));
   float pebble=hash(floor(x*61.))-.5;
   float grain=(texture2D(noiseMap,x*.145).g-.5)*.13+pebble*.068*(1.-smoothstep(3.,19.,d));
   albedo=mix(albedo,(asphalt.rgb+grain)*terrainLight*shade,asphalt.a*fade);
 }
 albedo=mix(albedo,c,photo);
 vec2 highUV=(wp.xz-rect.xy)/rect.zw;
 if(ownPhoto>.5&&min(highUV.x,highUV.y)>=0.&&max(highUV.x,highUV.y)<=1.){
   vec4 hi=texture2D(customMap,vec2(highUV.x,1.-highUV.y));albedo=mix(albedo,hi.rgb,hi.a);
 }
 c=albedo*tint;
 float lum=hash(floor(x/vec2(12.,11.)));
 c+=night*city*(1.-veg)*step(.80,lum)*vec3(.8,.44,.13)*max(.05,albedo.r)*smoothstep(1000.,3200.,d);
 if(a.a>.4&&a.r>.29&&a.r<.52)c+=night*vec3(.328,.166,.045)*a.a;
 if(grid>.5){
  float g=gridLine((x+vec2(658000.,-4790000.))/100.)*(1.-smoothstep(1200.,5000.,d));
  g=max(g,gridLine((x+vec2(658000.,-4790000.))/1000.)*.86);
  c=mix(c,vec3(.39,1.,.94),g*.72);
 }
 gl_FragColor=vec4(fogged(c,wp),1.);
}`;
const wallvert = `
attribute vec4 fac;
attribute vec3 paint;
varying vec3 wp,nn,baseColor;
varying vec4 coord;
void main(){
 wp=position;nn=normal;coord=fac;baseColor=paint;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const wallfrag = `
varying vec3 wp,nn,baseColor;
varying vec4 coord;
void main(){
 float d=length(cameraPosition-wp);
 float wet=coord.w;
 float code=floor(coord.z+.001),hue=fract(coord.z);
 float tag=floor(wet+.001);
 vec3 n=normalize(nn), col=baseColor;float glow=0.;
 float light=max(0.,dot(n,lightdir));
 float sky=.5+.5*n.y;
 vec3 refcol=mix(vec3(.15,.253,.31),vec3(.57,.75,.84),clamp(dot(reflect(normalize(wp-cameraPosition),n),vec3(.06,.46,.21))+.48,.0,1.));
 vec3 wn=wp;float roofGrain=texture2D(noiseMap,wn.xz*.005).g;
 if(code<3.5){
  vec2 u=coord.xy;
  vec2 st=fract(u);
  vec2 diff=fwidth(u);float fine=1.-smoothstep(.45,1.25,max(diff.x,diff.y));
  float i=hash(floor(u)+floor(hue*501.));
  float same=hash(vec2(floor(u.x),hue));
  float glass=smoothstep(.12,.147,st.x)*(1.-smoothstep(.775,.803,st.x))*smoothstep(.235,.26,st.y)*(1.-smoothstep(.83,.85,st.y));
  if(code==1.)glass*=.85;
  if(code==2.||code==3.)glass=(1.-smoothstep(.92,.977,st.x))*(1.-smoothstep(.76,.86,st.y));
  glass=mix(code>=2.?.77:.33,glass,fine);
  vec3 windowCol=mix(vec3(.069,.099,.129),refcol,.27+i*.44);
  if(code==2.)windowCol=refcol*vec3(.68,.89,1.)*(.78+i*.25);
  if(code==3.){windowCol=vec3(.161,.21,.23)*(.62+i*.63);glass=mix(.62,smoothstep(.12,.159,st.x)*(1.-smoothstep(.865,.89,st.x))*smoothstep(.24,.3,st.y),fine);}
  if(code<2.){
   col=mix(col,col*.816,step(same,.23));
   col=mix(col,vec3(.17,.176,.17),(.24+.26*hue)*smoothstep(.86,.975,st.y)*fine);
   col*=1.-.18*step(.925,st.x)*fine;
   if(st.y<.257&&st.y>.195&&st.x>.08&&st.x<.855)col+=.105*fine;
   if(same>.76 && st.y<.41 && st.y>.12)windowCol=mix(windowCol,col*.72,fine);
  }
  if(code<2.){
    float frame=(1.-smoothstep(.012,.031,abs(st.x-.443)))+(1.-smoothstep(.009,.024,abs(st.y-.66)));
    windowCol=mix(windowCol,vec3(.594,.631,.637),clamp(frame*fine*.75,0.,1.));
    float curtain=smoothstep(.57,.60,i)*smoothstep(.43,.73,st.x);
    windowCol=mix(windowCol,col*.67,curtain*fine*.79);
    windowCol*=mix(1.,.53+.47*smoothstep(.0,.17,.84-st.y),fine);
    if(i>.74&&st.y>.8)col*=.77;
    col*=.97+.06*hash(floor(wp.xz*.68)+floor(wp.y));
  }
  col=mix(col,windowCol,glass);
  glow=step(.725-.15*dusk,i)*glass*(.39+.7*same);
  col*=mix(.73,1.,smoothstep(0.,1.8,coord.y));
 }else if(code==4.||code==5.){
  vec2 tile=fract(coord.xy);
  col*=.77+roofGrain*.33;
  if(code==4.)col*=.91+.12*smoothstep(.0,.08,min(tile.x,tile.y));
  if(code==5.)col*=.83+.22*smoothstep(.06,.19,tile.x);
 }else if(code==7.)glow=.64;
 vec3 L=vec3(.39,.461,.546)+vec3(.67,.57,.449)*light+.16*max(0.,n.y);
 col*=mix(L,vec3(.31,.32,.47),.37*night);
 col=col*tint+glow*(night+dusk*.48)*vec3(1.,.694,.313);
 if(source>.5&&tag<3.){
  vec3 src=tag==0.?vec3(.11,.91,.76):(tag==1.?vec3(.23,.56,1.):vec3(.99,.575,.19));
  col=mix(col,src*(.61+.39*light),.82);
 }
 gl_FragColor=vec4(fogged(col,wp),1.);
}`;
const treevert = `
attribute vec4 instance;
attribute float entropy;
varying vec2 vUv;
varying vec3 wp;
varying float seed;
void main(){
 seed=entropy;float s=instance.w;
 vec3 cameraRight=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
 vec3 cameraUp=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 vec3 ctr=instance.xyz+vec3(0.,s*.47,0.);
 wp=ctr+cameraRight*position.x*s*(.81+.36*fract(seed*78.))+normalize(cameraUp+vec3(0.,.28,0.))*position.y*s;
 vUv=vec2((uv.x+floor(entropy*3.27))*.25,uv.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const treefrag = `
uniform sampler2D crowns;
varying vec2 vUv;
varying vec3 wp;
varying float seed;
void main(){
 vec2 st=vUv*vec2(4.,1.);
 float closeUp=1.-smoothstep(70.,420.,distance(wp,cameraPosition));
 vec2 ripple=texture2D(noiseMap,st*.143+seed).rg-.5;
 float crownGaps=texture2D(noiseMap,st*.578+seed*.26).g-.5;
 vec4 a=texture2D(crowns,vUv+(ripple+.47*crownGaps)*vec2(.009,.033)*closeUp);
 if(a.a<.42+closeUp*max(0.,crownGaps)*.68)discard;
 a.r=clamp(a.r+closeUp*(ripple.x*.18+crownGaps*.32),0.,1.);
 vec3 c=mix(vec3(.083,.208,.143),vec3(.405,.483,.125),fract(seed*15.)*.85);
 c=mix(c,vec3(.208,.345,.112),fract(seed*567.)*.45);
 c=mix(vec3(.047,.092,.077),c*vec3(1.34,1.31,1.05),a.r*a.r*1.21);
 c*=.70+.39*fract(seed*102.0);
 c=mix(c,vec3(.026,.084,.072)+c*vec3(.51,.75,.69),smoothstep(.88,.94,seed));
 c=mix(c,vec3(dot(c,vec3(.315,.545,.14))),.15);
 gl_FragColor=vec4(fogged(c*tint,wp),1.);
}`;
function initShaders() {
  const dat = new Uint8Array(256 * 256 * 4);
  for (let k = 0; k < dat.length; k++) dat[k] = rnd() * 256;
  let noise = new T.DataTexture(dat, 256, 256);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = T.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  U = {
    uTime: { value: 0 },
    snowline: { value: 3550 },
    reliefData: { value: tex(alpMaps[0]) },
    stoneData: { value: tex(alpMaps[1], true) },
    bankData: { value: tex(alpMaps[2]) },
    mirrorMap: { value: mirrorFallback },
    mirrorVP: { value: new T.Matrix4() },
    reflecting: { value: 0 },
    mirrorValid: { value: 0 },
    cityMap: { value: tex(sat) },
    wideMap: { value: tex(coarse) },
    noiseMap: { value: noise },
    crowns: { value: tex(leaves) },
    dtime: { value: 0 },
    tint: { value: new V3(1, 1, 1) },
    lightdir: { value: new V3(0.79, 0.7, -0.41).normalize() },
    horizon: { value: rgb(0xc5e0f5) },
    topcol: { value: rgb(0x2a75bc) },
    dusk: { value: 0 },
    night: { value: 0 },
    source: { value: 0 },
    grid: { value: 0 },
    photo: { value: 0 },
    buildings: { value: 1 },
    customMap: { value: null },
    ownPhoto: { value: 0 },
    streetMap: { value: null },
    streetCenter: { value: new V3(0,0,0) },
    rect: { value: new T.Vector4(0, 0, 1, 1) },
  };
  wallMat = shader(wallvert, wallfrag);
  treeMat = shader(treevert, treefrag);
  sky = new T.Mesh(
    new T.SphereGeometry(57000, 32, 16),
    shader(
      `
 varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      `
 varying vec3 dir;
 float noise(vec2 uv){return texture2D(noiseMap,uv/256.).r;}
 float cirrus(vec2 x){
  float n=.0,q=.53;
  for(int i=0;i<6;i++){ n+=noise(x)*q; x=mat2(1.68,1.17,-1.17,1.68)*x; q*=.49; } return n;
 }
 void main(){
  vec3 D=normalize(dir);
  float h=max(0.,D.y);vec3 c=mix(horizon,topcol,pow(smoothstep(-.04,.58,h),.44));
  vec2 st=D.xz/(h+.052);st*=vec2(1.7,2.6);st.x+=dtime*.002;
  float n=cirrus(st);
  float cloud=smoothstep(.502,.764,n)*smoothstep(.028,.162,h);
  float sun=pow(max(0.,dot(D,normalize(vec3(.72,.23,.62)))),12.);
  c+=sun*vec3(.194,.149,.102)*(1.-night);
  c=mix(c,mix(vec3(1.,.987,.955),vec3(1.,.697,.557),dusk),cloud*(1.-night)*.76);
  c+=night*smoothstep(.15,.54,h)*step(.9983,hash(floor(D.xy*440.)))*.5;
  gl_FragColor=vec4(c,1.);
 }`,
      { side: T.BackSide, depthWrite: false },
    ),
  );
  sky.renderOrder = -11;
  sky.frustumCulled = false;
  scene.add(sky);
}
function updateLight(dt) {
  lightCycle = lerp(lightCycle, mode, 1 - Math.exp(-4.3 * dt));
  if (Math.abs(lightCycle - mode) < 0.002) lightCycle = mode;
  let a = Math.min(1, lightCycle),
    b = Math.max(0, lightCycle - 1);
  U.dusk.value = a - b;
  U.night.value = b;
  U.horizon.value.copy(rgb(0xe2effa)).lerp(rgb(0xffca8b), a).lerp(rgb(0x263e66), b);
  U.topcol.value.copy(rgb(0x1a68aa)).lerp(rgb(0x59578c), a).lerp(rgb(0x050f27), b);
  U.tint.value
    .set(1.065, 1.059, 1.05)
    .lerp(new V3(1.12, 0.749, 0.561), a)
    .lerp(new V3(0.192, 0.262, 0.416), b);
  U.lightdir.value.set(0.94, 0.565 - a * 0.355, -0.34).normalize();
  U.dtime.value = age;
  U.uTime.value = age;
}
