export const sceneVertex = `#version 300 es
in vec2 aPoint;
uniform vec4 uRect;
uniform vec2 uSize;
out vec2 vUv;
void main(){vUv=aPoint;vec2 p=uRect.xy+aPoint*uRect.zw;gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,0.,1.);}`;
export const sceneFragment = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uImage;
uniform vec4 uCrop;
uniform vec2 uRectSize;
uniform float uRadius;
uniform float uFocus;
uniform float uOpacity;
uniform float uFeather;
uniform float uBottomFade;
out vec4 color;
void main(){
 vec2 p=(vUv-.5)*uRectSize;
 vec2 q=abs(p)-(uRectSize*.5-vec2(uRadius));
 float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uRadius;
 float edge=1.-smoothstep(-.8,.8,d);
 if(uFeather>0.){
  vec2 blend=smoothstep(vec2(0.),vec2(uFeather),vUv)*smoothstep(vec2(0.),vec2(uFeather),1.-vUv);
  edge*=blend.x*blend.y;
 }
 vec4 sampleColor=texture(uImage,uCrop.xy+vUv*uCrop.zw);
 if(uFocus>.5&&d>-2.5)sampleColor=vec4(1.,.95,0.,1.);
 float bottom=mix(1.,1.-smoothstep(.82,1.,vUv.y),uBottomFade);
 // Portrait-only lower corners soften the photograph's cropped shoulders.
 if(uBottomFade>.5&&vUv.y>.5){
  float r=min(uRectSize.x,uRectSize.y)*.24;
  vec2 shoulder=abs(p)-(uRectSize*.5-vec2(r));
  float cut=length(max(shoulder,0.))+min(max(shoulder.x,shoulder.y),0.)-r;
  edge*=1.-smoothstep(-1.5,1.5,cut);
 }
 color=vec4(sampleColor.rgb,sampleColor.a*edge*uOpacity*bottom);
}`;
export const glassVertex = `#version 300 es
in vec2 aPoint;
out vec2 vUv;
void main(){vUv=aPoint;gl_Position=vec4(aPoint.x*2.-1.,1.-aPoint.y*2.,0.,1.);}`;
export const glassFragment = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform vec2 uResolution;
uniform vec2 uPull;
uniform vec3 uDotCamera;
uniform float uTime;
uniform float uCurvature;
uniform float uChroma;
uniform float uSideFringe;
uniform vec2 uSideBand;
uniform float uScan;
uniform float uGrain;
out vec4 color;
float random(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// Scene RGB is premultiplied; alpha masks the board background behind content.
vec3 imageAt(vec2 p,float dots){
 vec4 scene=texture(uScene,vec2(p.x,1.-p.y));
 return scene.rgb+vec3(.066+dots*(1.-.066))*(1.-scene.a);
}
vec3 sideFringeAt(vec2 uv,vec2 split,float reach,float dots){
 vec3 total=vec3(0.);
 float weightSum=0.;
 // Overlapping weighted samples make a soft spectrum, not three hard copies.
 for(int i=0;i<5;i++){
  float t=float(i)*.5-1.;
  float weight=1.-abs(t)*.65;
  vec2 red=vec2(reach*(t*.45+.55),0.);
  vec2 green=vec2(reach*t*.45,0.);
  vec2 blue=vec2(reach*(t*.45-.55),0.);
  total+=weight*vec3(imageAt(clamp(uv+split+red,0.,1.),dots).r,
                    imageAt(clamp(uv+green,0.,1.),dots).g,
                    imageAt(clamp(uv-split+blue,0.,1.),dots).b);
  weightSum+=weight;
 }
 return total/weightSum;
}
void main(){
 vec2 p=vUv*2.-1.;
 vec2 warped=p*vec2(1.+uCurvature*p.y*p.y,1.+uCurvature*p.x*p.x);
 // The glass texture is fixed; only the sampled picture receives drag deformation.
 vec2 glassUv=warped*.5+.5;
 warped+=uPull*.009*(1.-p*p);
 vec2 uv=warped*.5+.5;
 vec2 safe=clamp(uv,vec2(0.),vec2(1.));
 // A single rounded aperture avoids the square inner corner from axis fades.
 // Measure in glass pixels so the rolloff remains even on wide and tall screens.
 float glassSize=min(uResolution.x,uResolution.y);
 float corner=glassSize*.10;
 vec2 aperture=abs((glassUv-.5)*uResolution)-(uResolution*.5-vec2(corner));
 float edgeDistance=length(max(aperture,0.))+min(max(aperture.x,aperture.y),0.)-corner;
 float edge=1.-smoothstep(-glassSize*.045,0.,edgeDistance);
 float radius=dot(p,p)*.5;
 float chroma=uChroma*(.14+3.2*radius*radius);
 vec2 split=normalize(p+vec2(.0001))*chroma;
 // Dots travel with the board; scanlines and clipping remain on fixed glass.
 vec2 pixel=glassUv*uResolution;
 // The dim star image is drawn into the scene before every component.
 float dots=0.;
 vec3 picture=vec3(imageAt(clamp(safe+split,0.,1.),dots).r,imageAt(safe,dots).g,imageAt(clamp(safe-split,0.,1.),dots).b);
 // Only horizontal distance activates the added effect. No top/bottom band.
 float side=smoothstep(uSideBand.x,uSideBand.y,abs(p.x));
 float reach=sign(p.x)*uSideFringe*side*side;
 if(abs(reach)*uResolution.x>.35) picture=sideFringeAt(safe,split,reach,dots);
 float scan=1.-uScan*(.5+.5*sin(pixel.y*3.14159265));
 float noise=(random(floor(gl_FragCoord.xy)+floor(uTime*22.))-.5)*uGrain;
 float vignette=1.-smoothstep(.3,1.35,radius)*.45;
 float rim=1.-smoothstep(-glassSize*.085,0.,edgeDistance);
 picture=(picture*scan+noise)*vignette*mix(.68,1.,rim);
 color=vec4(max(picture,vec3(0.))*edge,1.);
}`;
