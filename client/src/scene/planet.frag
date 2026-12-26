#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform vec2 view;
uniform int scene;

// Orthographic camera looking down -Z. All distances are in planet radii.
const vec3 sun = vec3(-.82, .54, -.188);
const vec3 silver = vec3(1.,.97,.92);
const vec3 pearl = vec3(.67,.67,.65);
float hash(vec2 q) {
  vec3 p=fract(q.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float clouds(vec2 p) {
  float n=0., w=.52;
  for(int i=0;i<6;i++) {
    n+=w*noise(p);
    p=mat2(1.75,-1.13,1.13,1.75)*p+3.5;
    w*=.49;
  }
  return n;
}
float belt(float r, float a, float b, float blur) {
  return smoothstep(a-blur,a+blur,r)*(1.-smoothstep(b-blur,b+blur,r));
}
float rings(float r) {
  return .24*belt(r,1.18,1.42,.045) + .8*belt(r,1.435,1.69,.009)
    + .54*belt(r,1.74,1.93,.01) + .18*belt(r,1.94,2.02,.016)
    + .7*belt(r,2.079,2.089,.005) + .28*belt(r,2.14,2.148,.004);
}
vec3 atmosphere(vec3 n, vec3 pole) {
  float lat=dot(n,pole);
  float lon=dot(n,normalize(cross(pole,vec3(0,0,1))))+view.x*.18;
  vec2 st=vec2(lon,lat);
  float swirl=clouds(st*vec2(4.,9.)+7.1);
  float storm=clouds(st*vec2(10.,25.)+3.*swirl);
  float h=lat+.064*swirl+.029*storm;
  float stripes=clouds(vec2(lon*.95,h*32.));
  float mist=clouds(vec2(lon*9.,h*112.));
  float value=clamp(stripes*.74+mist*.5+storm*.32-.24,0.,1.);
  vec3 color=mix(vec3(.075,.072,.067),vec3(.52,.51,.49),smoothstep(.16,.66,value));
  color=mix(color,vec3(.78,.72,.62),.6*smoothstep(.3,.82,noise(vec2(h*6.,5.))));
  color=mix(color,vec3(1.,.99,.96),smoothstep(.55,.85,value));
  color*=.68+.45*mist+.24*storm;
  float light=dot(n,sun);
  // Projection of the rings onto the daylight hemisphere.
  float d=-lat/dot(sun,pole);
  float shade=d>0. ? 1.-.52*rings(length(n+sun*d)) : 1.;
  float diffuse=pow(max(0.,light+.065),.62)*shade;
  vec3 shadeColor=vec3(.009,.009,.009)+color*(.038+.07*max(0.,light+.6));
  vec3 c=shadeColor+color*diffuse*1.27;
  float edge=pow(1.-n.z,3.);
  c+=pearl*.18*pow(1.-n.z,1.2);
  c+=mix(pearl,silver,smoothstep(-.3,.5,n.y))*edge*(.32+1.55*diffuse);
  c+=vec3(1.,.95,.87)*smoothstep(.64,1.,light)*(.34+.7*edge);
  return c - .70*max(c-.84,vec3(0.));
}
vec3 moon(vec2 p, vec3 background) {
  float r=length(p);
  if(r>=1.) return background;
  vec3 n=vec3(p,sqrt(1.-r*r));
  float light=pow(max(0.,dot(n,sun)),.64);
  float rock=clouds(n.xy*5.+n.z*2.);
  return vec3(.025,.025,.025)+vec3(.88,.86,.81)*light*(.46+rock)
       +silver*pow(1.-n.z,4.)*.6;
}
// Narrow views use the same camera as Home. The light source moves behind
// the foreground body, exposing the corona or grazing the lunar surface.
float flare(vec2 p) {
  float d=length(p);
  return .48*exp(-d*5.)+1.5*exp(-d*36.)
    +.32*exp(-abs(p.y)*145.-abs(p.x)*1.65)
    +.23*exp(-abs(p.x)*125.-abs(p.y)*10.);
}
vec4 landscape() {
  vec2 p=(uv-.5)*vec2(6.,2.)-view*vec2(.115,.066);
  bool horizon=scene==3;
  bool eclipse=scene==2;
  float radius=horizon ? 3.65 : .68;
  vec2 center=horizon ? vec2(-.38,-3.49) : vec2(0.);
  vec2 q=(p-center)/radius;
  float r=length(q);
  vec2 radial=q/max(r,.0001);
  float angle=(horizon ? 1.25 : 2.58)+view.x*.12;
  vec2 light=vec2(cos(angle),sin(angle));
  float distanceToRim=abs(r-1.)*radius;
  float shine=max(dot(radial,light),0.);
  float rim=(.11+.9*shine)*exp(-distanceToRim*22.);
  float haze=(.12+.33*shine)*exp(-distanceToRim*4.8);
  if(eclipse){
    float rays=clouds(radial*21.+view*.25);
    haze*=.58+1.18*rays;
    rim+=.63*exp(-distanceToRim*65.);
  }
  vec3 c=silver*(haze+rim);
  float alpha=haze+rim;
  if(r<1.) {
    vec3 n=vec3(q,sqrt(1.-r*r));
    float diffuse=max(dot(n,normalize(vec3(light,horizon ? -.34 : -.12))),0.);
    vec2 surface=n.xy*6.+n.z*vec2(3.,1.)+view*.21;
    float rock=clouds(surface)*.67+clouds(surface*4.)*.33;
    float pits=clouds(surface*10.);
    float albedo=smoothstep(.18,.82,rock)*(.48+pits);
    float brightness=pow(diffuse,.62)*(.15+1.48*albedo);
    if(horizon) brightness*=.18+.57*clouds(surface*vec2(8.,36.)+rock*7.);
    if(eclipse) brightness=.018*albedo;
    c=vec3(.007+brightness)+silver*rim*.66;
    alpha=1.;
  }
  if(eclipse || horizon){
    float star=flare(p-center-radius*light);
    c+=star*vec3(1.,.88,.68);
    alpha+=star;
  }
  // Small satellites move at different depths relative to the main body.
  vec2 a=(p-vec2(-1.53,.31)+view*.06)/.155;
  vec2 b=(p-vec2(1.78,horizon ? .41 : -.2)-view*.15)/.083;
  if(!eclipse){
    c=moon(a,moon(b,c));
    if(min(length(a),length(b))<1.) alpha=1.;
  }
  float fade=(1.-smoothstep(.83,1.,abs(uv.y-.5)*2.))*(1.-smoothstep(.62,1.,abs(uv.x-.5)*2.));
  if(horizon) fade*=smoothstep(.06,.38,uv.y);
  return vec4(c,clamp(alpha,0.,1.))*fade;
}
void main() {
  if(scene>0 && scene<4) {
    frag=landscape();
    return;
  }
  vec2 p=(uv-.5)*(scene==4 ? vec2(8.7,2.9) : vec2(4.65,3.1))-view*vec2(.13,.08);
  float rot=(scene==4 ? -.24 : .42)+view.x*.092;
  vec2 axis=vec2(cos(rot),sin(rot));
  vec2 up=vec2(-axis.y,axis.x);
  float tilt=.212+view.y*.07;
  vec3 pole=vec3(up*sqrt(1.-tilt*tilt),tilt);
  float r=length(p);
  float distanceToEdge=max(0.,r-1.);
  float light=max(0.,dot(p,sun.xy)/max(r,.001));
  vec3 glow=mix(pearl,silver,smoothstep(.0,.85,light));
  float halo=(.16+.84*light)*(exp(-distanceToEdge*6.)*.43+exp(-distanceToEdge*45.)*.73);
  vec3 c=glow*halo;
  float alpha=halo;
  if(r<1.) {
    vec3 n=vec3(p,sqrt(1.-r*r));
    c=atmosphere(n,pole);
    alpha=1.;
  }
  // Intersect the view ray with the equatorial plane and test for sphere occlusion.
  float z=-dot(p,pole.xy)/pole.z;
  vec3 q=vec3(p,z);
  float radius=length(q);
  if(radius>1.08 && radius<2.24 && (r>1. || z>0.)) {
    float grain=noise(vec2(radius*315.,1.));
    float lanes=.47+.44*noise(vec2(radius*59.,8.))+.31*grain;
    float density=rings(radius)*lanes;
    float shadow=dot(q,sun)<0. ? smoothstep(.93,1.1,length(cross(q,sun))) : 1.;
    vec3 tint=mix(vec3(.46,.46,.44),vec3(1.,.93,.82),.45+.45*sin(radius*13.));
    vec3 dust=tint*(.28+shadow*.88);
    dust+=silver*.23*belt(radius,1.73,1.93,.04)*shadow;
    density+=.13*exp(-abs(radius-1.62)*4.);
    c=mix(c,dust,density);
    alpha=mix(alpha,1.,density);
  }
  vec2 farMoon=(p-(scene==4 ? vec2(-2.26,-.42) : vec2(-1.28,.96))+view*.15)/.105;
  vec2 nearMoon=(p-(scene==4 ? vec2(2.56,.64) : vec2(1.43,-.78))-view*.085)/.161;
  c=moon(farMoon,moon(nearMoon,c));
  if(min(length(farMoon),length(nearMoon))<1.) alpha=1.;
  float edge=1.-smoothstep(1.26,1.55,abs(p.y));
  if(scene!=4) edge*=1.-smoothstep(2.15,2.32,abs(p.x));
  // Premultiplied alpha keeps the glow transparent over the page's sky.
  frag=vec4(c+(hash(gl_FragCoord.xy)-.5)*.013*alpha,clamp(alpha,0.,1.))*edge;
}
