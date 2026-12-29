import{A,Bn as te,Ct as z,Dn as B,F as i,Ft as a,Jn as o,L as s,N as c,Nn as l,On as u,P as d,Q as f,R,T,Xn as h,Yn as g,Z,at as v,b as y,bt as b,c as x,ct as S,er as C,gn as w,ht as m,p,s as D,u as O,vn as k}from"./three.core-DYXEd0Lr.js";import{idle as P,warm as j}from"./warm-BQ0Plq7g.js";var M=64,N=`
out vec2 vUv;
void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }
`,e=`
precision highp float;
precision highp int;
#define PERIOD 5.0
in vec2 vUv;
out vec4 outColor;

uvec3 pcg( uvec3 v ) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 rnd( ivec2 c, int k ) { return vec3( pcg( uvec3( uvec2( c + 9000 ), uint( k + 70 ) ) ) >> 8u ) / 16777216.0; }
int wrap_( int a, int n ) { return ( a % n + n ) % n; }
ivec2 around( ivec2 c, int n ) { return ivec2( wrap_( c.x, n ), wrap_( c.y, n ) ); }
// n: how many cells of it fit in one period, so the plane closes on itself without a seam
float noise( vec2 p, int n, int k ) {
  p *= float( n ) / PERIOD;
  ivec2 i = ivec2( floor( p ) );
  vec2 f = fract( p );
  f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
  float a = rnd( around( i, n ), k ).x, b = rnd( around( i + ivec2( 1, 0 ), n ), k ).x, c = rnd( around( i + ivec2( 0, 1 ), n ), k ).x, d = rnd( around( i + ivec2( 1, 1 ), n ), k ).x;
  return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y ) * 2.0 - 1.0;
}

// Pieces between cracks: which one this is, the way to its middle, and the true distance to the nearest crack.
// Some are missing, so splinters lie beside large plates.
struct Piece { ivec2 id; vec2 mine; float crease; };
Piece pieces( vec2 p, int n, int k, float gone ) {
  float S = float( n ) / PERIOD;
  vec2 g = p * S;
  ivec2 at = ivec2( floor( g ) ), who = at;
  vec2 mine = vec2( 9.0 );
  for ( int j = 0; j < 25; j ++ ) {
    ivec2 c = at + ivec2( j % 5 - 2, j / 5 - 2 );
    vec3 r = rnd( around( c, n ), k );
    if ( r.z < gone ) continue;
    vec2 o = vec2( c ) + 0.5 + 0.9 * ( r.xy - 0.5 ) - g;
    if ( dot( o, o ) < dot( mine, mine ) ) { mine = o; who = c; }
  }
  float crease = 9.0;
  for ( int j = 0; j < 49; j ++ ) {
    ivec2 c = who + ivec2( j % 7 - 3, j / 7 - 3 );
    vec3 r = rnd( around( c, n ), k );
    if ( c == who || r.z < gone ) continue;
    vec2 o = vec2( c ) + 0.5 + 0.9 * ( r.xy - 0.5 ) - g;
    crease = min( crease, dot( 0.5 * ( mine + o ), normalize( o - mine ) ) );
  }
  return Piece( around( who, n ), - mine / S, crease / S );
}

// Flakes knocked off: the lower hull of tilted hollows, so two neighbours always meet in a sharp ridge.
// In units of one flake, so the steepness does not depend on their size.
float flakes( vec2 g, int seed, float ring ) {
  ivec2 at = ivec2( floor( g ) );
  float low = 9.0;
  vec2 dist = vec2( 0.0 );
  vec3 id = vec3( 0.0 );
  for ( int k = 0; k < 25; k ++ ) {
    ivec2 c = at + ivec2( k % 5 - 2, k / 5 - 2 );
    vec3 r = rnd( c, seed ), t = rnd( c, seed + 13 );
    vec2 d = g - vec2( c ) - 0.5 - 0.85 * ( r.xy - 0.5 );
    // from nearly flat faces to deep shells
    float f = 0.34 * r.z + dot( t.xy - 0.5, d ) * 1.1 + dot( d, d ) * ( 0.32 + 0.80 * t.z * t.z );
    if ( f < low ) { low = f; dist = d; id = fract( t * 7.31 + r ); }
  }
  // rings run out from the place of the blow, wider and weaker with the distance
  float turn = id.z * 6.2831853;
  vec2 from = dist - vec2( cos( turn ), sin( turn ) ) * ( 0.75 + 0.35 * id.x );
  float far = length( from ), phase = 50.0 * pow( far, 0.8 ) + id.y * 6.0;
  float some = smoothstep( 0.35, 0.85, id.x ) * exp( - far * 0.8 ) * 1.6;
  return low + ring * some * ( sin( phase ) + 0.35 * sin( phase * 2.0 + 0.9 ) );
}

/** height and distance to the gold, for a place on the wall */
vec2 rock( vec2 q ) {
  // cracks run nearly straight and break sideways now and then
  vec2 p = q + 0.050 * vec2( noise( q, 14, 1 ), noise( q, 14, 2 ) ) + 0.012 * vec2( noise( q, 71, 3 ), noise( q, 71, 4 ) );
  Piece plate = pieces( p, 7, 20, 0.36 );
  Piece shard = pieces( p, 17, 24, 0.40 );
  vec3 a = rnd( plate.id, 30 ), b = rnd( plate.id, 31 ), t = rnd( shard.id, 32 ), u = rnd( shard.id, 33 );
  // everything has shifted and leans its own way
  float h = 0.15 * ( a.z - 0.5 ) + dot( b.xy - 0.5, plate.mine ) * 0.40 + 0.07 * ( t.z - 0.5 ) + dot( u.xy - 0.5, shard.mine ) * 0.75;
  // big flakes, then smaller ones struck across them in places
  float big = 1.9 + 2.0 * u.z;
  h += 1.15 * flakes( shard.mine * big + t.xy * 31.0, 40, 0.0070 ) / big;
  float again = smoothstep( 0.0, 0.35, noise( q, 13, 5 ) );
  h += again * ( flakes( shard.mine * 7.5 + u.xy * 17.0, 41, 0.006 ) - 0.12 ) / 7.0;
  // the lips of the long cracks are chipped small
  float lip = exp( - plate.crease / 0.030 ) * smoothstep( - 0.35, 0.3, noise( q, 30, 6 ) );
  h += lip * ( flakes( shard.mine * 19.0 + a.xy * 9.0, 42, 0.0 ) - 0.25 ) / 13.0;
  // gold rises where it finds a way; there the crack stands open
  float way = noise( q, 9, 7 ) + 0.45 * noise( q, 26, 8 ), small = noise( q, 12, 9 ) + 0.4 * noise( q, 31, 10 );
  float gape = smoothstep( - 0.55, 0.25, way ), slit = smoothstep( 0.42, 0.75, small );
  h -= ( 0.014 + 0.066 * gape ) * ( 1.0 - smoothstep( 0.0, 0.006 + 0.015 * gape, plate.crease ) );
  h -= 0.034 * slit * ( 1.0 - smoothstep( 0.0, 0.010, shard.crease ) );
  // clean threads of it, wide in the long cracks and hair-thin in the short ones
  float bead = noise( q, 45, 11 );
  float e = min( plate.crease - 0.0125 * ( way + 0.12 ) * ( 1.0 + 0.30 * bead ), shard.crease - 0.0085 * ( small - 0.50 ) );
  return vec2( h, e );
}
`,F=e+`
/** first line of the strip and pixels per unit; two lines more on both sides, for the slopes */
uniform vec2 uStrip;
void main() { outColor = vec4( rock( ( gl_FragCoord.xy + vec2( 0.0, uStrip.x - 2.0 ) ) / uStrip.y ), 0.0, 1.0 ); }
`,I=`
precision highp float;
precision highp int;
out vec4 outColor;
uniform highp sampler2D uRock;
uniform vec2 uStrip;
void main() {
  ivec2 at = ivec2( gl_FragCoord.xy ) - ivec2( 0, int( uStrip.x ) - 2 );
  int wide = textureSize( uRock, 0 ).x;
  float x = texelFetch( uRock, ivec2( ( at.x + 1 ) % wide, at.y ), 0 ).x - texelFetch( uRock, ivec2( ( at.x + wide - 1 ) % wide, at.y ), 0 ).x;
  float y = texelFetch( uRock, at + ivec2( 0, 1 ), 0 ).x - texelFetch( uRock, at - ivec2( 0, 1 ), 0 ).x;
  outColor = vec4( vec2( x, y ) * 0.5 * uStrip.y, texelFetch( uRock, at, 0 ).xy );
}
`,L=e+`
uniform sampler2D uRelief;
float high( vec2 q, float lod ) { return textureLod( uRelief, q / PERIOD, lod ).z; }
void main() {
  vec2 q = vUv * PERIOD;
  float h = high( q, 0.0 );
  // look around in twelve directions: how much sky is left
  float open = 0.0, above = 0.0, most = 0.0;
  float spin = rnd( ivec2( gl_FragCoord.xy ) % 5, 3 ).x * 0.52;
  for ( int k = 0; k < 12; k ++ ) {
    float a = float( k ) * 0.5235988 + spin;
    vec2 d = vec2( cos( a ), sin( a ) );
    float rise = 0.0;
    for ( int j = 0; j < 5; j ++ ) {
      float r = 0.008 * pow( 2.0, float( j ) );
      rise = max( rise, ( high( q + d * r, float( j ) * 0.7 ) - h ) / r );
    }
    float sky = 1.0 - rise / sqrt( 1.0 + rise * rise );
    float w = max( 0.0, - d.y + 0.25 );
    open += sky; above += sky * w; most += w;
  }
  // razor ridges catch the light, hollows keep a breath of dust
  const vec2 R = vec2( 0.005, 0.0 );
  float ridge = h - 0.25 * ( high( q + R, 0.0 ) + high( q - R, 0.0 ) + high( q + R.yx, 0.0 ) + high( q - R.yx, 0.0 ) );
  float smudge = smoothstep( - 0.1, 0.8, noise( q, 19, 90 ) * 0.6 + noise( q, 45, 91 ) * 0.4 );
  outColor = vec4( open / 12.0, above / most, smudge, clamp( ridge * 420.0 - 0.35, 0.0, 1.0 ) );
}
`,E=`
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uRelief;
uniform float uLod;
void main() {
  vec4 r = textureLod( uRelief, vUv, uLod );
  float h = clamp( r.z + 0.5, 0.0, 0.9999 ) * 255.0;
  outColor = vec4( clamp( 0.5 - r.w * 8.0, 0.0, 1.0 ), floor( h ) / 255.0, fract( h ), 1.0 );
}
`;async function ee(e,t){if(!e.extensions.has(`EXT_color_buffer_float`)&&!e.extensions.has(`EXT_color_buffer_half_float`))throw Error(`No 16-bit render targets`);let n=t*5,r={format:a,colorSpace:``,wrapS:k,wrapT:k,magFilter:Z,minFilter:f,generateMipmaps:!0,depthBuffer:!1},s=new C(n,n,{...r,type:i,anisotropy:4}),l=new C(n/2,n/2,{...r,type:te}),d=new C(320,320,{...r,type:te,minFilter:Z,generateMipmaps:!1}),R=new B,T=new b(-1,1,1,-1,0,1),h=(e,t)=>new u({glslVersion:c,vertexShader:N,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,blending:0,toneMapped:!1}),g=e.extensions.has(`EXT_color_buffer_float`),v=n/20,y=new C(n,v+4,{format:a,type:g?A:i,colorSpace:``,magFilter:m,minFilter:m,generateMipmaps:!1,depthBuffer:!1}),x={value:new o(0,t)},w=h(F,{uStrip:x}),p=h(I,{uRock:{value:y.texture},uStrip:x}),D=h(L,{uRelief:{value:s.texture}}),O=h(E,{uRelief:{value:s.texture},uLod:{value:Math.log2(t/M)}}),j=new S(new z(2,2),w);j.frustumCulled=!1,R.add(j);let ee=async(t,n)=>{let r=e.getRenderTarget();e.setRenderTarget(t);let i=n();e.setRenderTarget(r),await i};await Promise.all([[w,y],[p,s],[D,l],[O,d]].map(([t,n])=>(j.material=t,ee(n,()=>e.compileAsync(R,T))))),performance.mark(`sk-stone-mixed`);let V=(t,n,r,i,a=!0)=>{j.material=t;let o=n.texture.generateMipmaps;n.scissorTest=!0,n.scissor.set(0,r,n.width,i),n.texture.generateMipmaps=o&&a,ee(n,()=>e.render(R,T)),n.texture.generateMipmaps=o};for(let e=0;e<20;e++)x.value.x=e*v,V(w,y,0,v+4),V(p,s,e*v,v,e===19),await P();for(let e=0;e<4;e++)V(D,l,e*l.height/4,l.height/4,e===3),await P();V(O,d,0,320);let H=new Uint8Array(409600);await e.readRenderTargetPixelsAsync(d,0,0,320,320,H);for(let e of[w,p,D,O,j.geometry,y,d])e.dispose();let U=e=>(Math.floor(e*M)%320+320)%320;return{relief:s.texture,wear:l.texture,height:(e,t)=>{let n=(U(t)*320+U(e))*4;return(H[n+1]+H[n+2]/255)/255-.5},springs(){let e=[];for(let t=0;t<320;t++)for(let n=0;n<320;n++){let r=(H[(t*320+n)*4]/255-.5)/8;r>.0022&&e.push([(n+.5)/M,(t+.5)/M,r])}return e.sort((e,t)=>t[2]-e[2])},dispose:()=>{s.dispose(),l.dispose()}}}var t=`
#define EYE 1.9
uniform float uAspect;
// the wall has its own lens: at z = 0 it moves exactly with the page, whatever the stage camera does
vec4 project( vec3 p ) {
  float w = ( EYE - p.z ) / EYE;
  return vec4( 2.0 * p.x / uAspect, 2.0 * p.y, ( 0.9993 - p.z * 0.0024 ) * w, w );
}
`,n=`
uniform highp sampler2D uRelief;
#define PERIOD 5.0
/** the place on the wall in the middle of the screen, and the size of one unit */
uniform vec3 uView;
float ground( vec2 w, float lod ) { return textureLod( uRelief, w / PERIOD, lod ).z; }
`,r=`
#define WORDS 8
/** x0 y0 x1 y1 of words on the page, in units of the space above; empty places have x1 < x0 */
uniform vec4 uCalm[ WORDS ];
float quiet( const in vec2 p ) {
  float most = 0.0;
  for ( int i = 0; i < WORDS; i ++ ) {
    vec4 c = uCalm[ i ];
    if ( c.z < c.x ) continue;
    vec2 d = max( vec2( 0.0 ), max( c.xy - p, p - c.zw ) );
    // a large block of words clears a wide place around itself, a caption only its own line
    float soft = clamp( ( c.w - c.y ) * 0.55, 0.035, 0.15 );
    most = max( most, 1.0 - smoothstep( 0.0, soft, length( d ) ) );
  }
  return most;
}
`,V=`
uniform sampler2D uShadow;
/** middle x and y, half height, strength */
uniform vec4 uMark;
float shaded( const in vec2 p ) {
  if ( uMark.w < 0.003 ) return 1.0;
  vec2 near = ( p - uMark.xy - vec2( 0.16, - 0.13 ) * uMark.z ) / uMark.z * 0.5 * 0.8 + 0.5;
  vec2 far = ( p - uMark.xy - vec2( 0.10, - 0.10 ) * uMark.z ) / uMark.z * 0.5 * 0.8 + 0.5;
  return 1.0 - uMark.w * min( 0.95, 0.85 * textureLod( uShadow, near, 1.0 ).a + 1.1 * textureLod( uShadow, far, 4.0 ).a + 1.0 * textureLod( uShadow, far, 5.0 ).a );
}
`,H=`
uniform sampler2D uThirst;
uniform vec2 uThirstAt;
float drunk( const in vec2 w ) {
  float v = texture( uThirst, w * uThirstAt ).r;
  // one crack empties before the next
  float own = 0.5 + 0.5 * sin( w.x * 9.1 + 1.7 * sin( w.y * 5.3 ) ) * sin( w.y * 7.7 + 1.3 * sin( w.x * 6.1 ) );
  return smoothstep( 0.0, 1.0, v * 1.4 - 0.4 * own );
}
`,U=`
/** the reflections slide a little with the pointer and with the page */
uniform vec2 uLean;

float panel( vec2 q, vec2 half_, float s ) {
  vec2 d = smoothstep( half_ + s, half_ - s, abs( q ) );
  // what is blurred also gets dimmer, so sharp bends never turn into white outlines
  return d.x * d.y * ( half_.x / ( half_.x + s ) ) * ( half_.y / ( half_.y + s ) );
}
// The room in front of the wall, as seen in black glass: a few large lights with hard edges and nothing but
// black between them. That contrast, face against face, is what makes obsidian look cut and not moulded.
vec3 room( const in vec3 p, const in vec3 r, const in float blur ) {
  // near things shift as they pass by, so the light travels over the stone while the page moves
  vec2 q = r.xy + p.xy * 0.22 + uLean;
  float s = 0.006 + blur;
  // brightest at the near edge and falling off across it, as a real softbox does
  float over = panel( q - vec2( - 0.10, 0.60 ), vec2( 0.48, 0.20 ), s ) * ( 0.06 + 1.25 * pow( smoothstep( 0.84, 0.40, q.y ), 1.8 ) ) * ( 0.35 + 0.65 * smoothstep( 0.40, - 0.45, q.x ) );
  float left = panel( vec2( q.x + 0.60 + q.y * 0.20, q.y - 0.02 ), vec2( 0.15, 0.36 ), s ) * pow( smoothstep( - 0.86, - 0.44, q.x + q.y * 0.20 ), 2.0 ) * ( 0.25 + 0.75 * smoothstep( - 0.40, 0.30, q.y ) );
  float right = panel( vec2( q.x - 0.64 + q.y * 0.12, q.y + 0.02 ), vec2( 0.050, 0.42 ), s );
  float low = panel( q - vec2( 0.22, - 0.70 ), vec2( 0.36, 0.05 ), s );
  // a large dim ceiling gives every face its own shade of black
  float sky = smoothstep( - 0.35, 1.0, r.y );
  return vec3( 0.92, 0.94, 1.0 ) * over * 11.0 + vec3( 0.94, 0.95, 1.0 ) * left * 9.0
    + vec3( 0.62, 0.52, 1.0 ) * right * 1.7 * smoothstep( - 0.5, 0.5, q.y ) + vec3( 1.0, 0.86, 0.60 ) * low * 1.2
    + vec3( 0.66, 0.70, 1.0 ) * sky * sky * sky * 0.42;
}
`,W=`
uniform vec3 uDeep;
uniform vec3 uFace;
uniform vec3 uPale;
uniform vec3 uViolet;
uniform float uFlake;

uvec3 pcg( uvec3 v ) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 cell( const in ivec2 c, const in uint k ) { return vec3( pcg( uvec3( uvec2( c + 40000 ), k ) ) >> 8u ) / 16777216.0; }

// Liquid metal is all contrast: a mirror for a room that is mostly dark, with hard-edged lights in it.
vec3 around( const in vec3 r, const in float blur ) {
  float b = 0.025 + blur;
  vec2 q = r.xy + uLean * 0.6;
  float over = smoothstep( 0.26 - b, 0.26 + b, q.y ) * ( 1.0 - 0.85 * smoothstep( 0.66 - b, 0.66 + b, q.y ) );
  float side = smoothstep( 0.34 + b, 0.34 - b, abs( q.x + 0.60 ) * 1.6 ) * smoothstep( - 0.75, - 0.2, q.y );
  float low = smoothstep( 0.55 - b, 0.55 + b, - q.y ) * 0.14;
  float right = smoothstep( 0.80 - b, 0.80 + b, q.x ) * 0.40;
  return vec3( 1.0, 0.97, 0.91 ) * ( over * 1.9 + side * 0.9 + low + right );
}
// o: place on the wall in blocks (flakes stick to it), px: size of a pixel there
vec3 gold( const in vec3 v, const in vec3 n, const in vec2 o, const in float px, const in float open, const in float flakes ) {
  vec3 r = reflect( - v, n );
  float turn = 1.0 - clamp( dot( n, v ), 0.0, 1.0 );
  vec3 metal = mix( uFace, uDeep, smoothstep( 0.0, 0.55, turn ) );
  vec3 c = metal * around( r, 0.28 ) * 0.50 * open;
  c += mix( uFace, uPale, 0.75 ) * around( r, 0.0 ) * ( 0.42 + 0.7 * turn * turn ) * open;
  if ( flakes > 0.0 ) {
    // pearl flakes hanging in the wide pools, each a tiny tilted mirror
    float size = max( 0.0070, px * 1.5 );
    vec2 q = o / size;
    vec3 a = cell( ivec2( floor( q ) ), 3u ), b = cell( ivec2( floor( q ) ), 11u );
    float mask = smoothstep( 0.46, 0.18, length( fract( q ) - 0.25 - 0.5 * a.xy ) ) * step( b.x, 0.5 ) * min( 1.0, 0.012 / px );
    vec3 m = normalize( n + vec3( b.yz * 2.0 - 1.0, 0.0 ) * 0.55 );
    c += mix( uFace, uPale, 0.35 ) * around( reflect( - v, m ), 0.02 ) * mask * a.z * a.z * 0.40 * uFlake * flakes * open;
  }
  return c + uDeep * 0.03;
}
`,G=class{time;value;speed=0;to;constructor(e,t){this.time=t,this.value=this.to=e}step(e){let t=2/this.time,n=t*e,r=1/(1+n+.48*n*n+.235*n*n*n),i=this.value-this.to,a=(this.speed+t*i)*e;return this.speed=(this.speed-t*a)*r,this.value=this.to+(i+a)*r,this.value}jump(e){this.value=this.to=e,this.speed=0}},ne=9,re=e=>Math.asin(.985*Math.sin(e))*.6366,ie=(e,t)=>.055*re(e*2.3+t*6.3)+.022*re(e*6.1+t*17)+.004*Math.sin(e*15.1+t*31),ae=`
precision highp int;
${t}
${n}
${H}

float zig( float x ) { return asin( 0.985 * sin( x ) ) * 0.6366; }
float wander( float y, float seed ) { return 0.055 * zig( y * 2.3 + seed * 6.3 ) + 0.022 * zig( y * 6.1 + seed * 17.0 ) + 0.004 * sin( y * 15.1 + seed * 31.0 ); }

uniform float uWind;
uniform float uFlood;
uniform vec4 uGrid;
/** one pixel, in blocks */
uniform float uPixel;
/** source x, source y, how freely the wind can push it, seed */
in vec4 aFrom;
/** how far the bead has come, its size, seconds since it arrived, strength */
in vec4 aNow;
/** the trail from its root to just above the bead, on a scale that is stretched around the seams */
in vec2 aPath;
out vec3 vPos;
out vec3 vN;
out vec2 vWall;
out float vWet;
out float vWide;

// it follows the faces, but does not fall into every crack between them
float bed( vec2 w ) { return max( ground( w, uGrid.w ), ground( w, uGrid.w + 1.6 ) + 0.003 ); }

// half width and thickness of the gold at a distance y from the source
vec2 film( float y ) {
  float head = aNow.x, size = aNow.y, seed = aFrom.w;
  float age = aNow.z + max( 0.0, head - y ) / 0.60;
  // the trail is a fine thread that drains away from the top
  float dry = exp( - age / 9.0 ) * mix( 1.0, 1.4, uFlood );
  float w = ( 0.0046 + 0.0022 * sin( y * 5.7 + seed * 19.0 ) * sin( y * 2.9 + seed * 7.0 ) ) * aNow.w * smoothstep( 0.04, 0.55, dry );
  // it leaves the crack a little wider than it runs
  w += 0.0040 * exp( - max( y, 0.0 ) / 0.04 ) * aNow.w * smoothstep( 0.0, size * 3.0, head ) * smoothstep( 0.05, 0.5, dry );
  float lip = clamp( ( y + 0.012 ) / 0.018, 0.0, 1.0 );
  w *= sqrt( lip );
  float h = w * 0.80 * lip;
  // the bead in front: a tear, round below and drawn out to a point above
  float x = ( y - head ) / size;
  float tail = mix( 1.4, 5.5, smoothstep( 1.0, 5.0, head / size ) );
  float r = x > 0.0 ? sqrt( max( 0.0, 1.0 - x * x / 1.35 ) ) : pow( max( 0.0, 1.0 + x / tail ), 1.7 ) * ( 1.0 - 0.7 * x / tail );
  w = x > 0.0 ? size * r : max( w, size * r );
  h = max( h, size * 0.72 * r );
  return vec2( w, h );
}
void main() {
  float s = position.y, c = position.x;
  float head = aNow.x, size = aNow.y;
  // rows are packed around the bead
  float u = mix( aPath.x, aPath.y, min( 1.0, s / 0.62 ) );
  float wy = u - 0.9 * sin( u * 6.2831853 ) / 6.2831853;
  float k = ( s - 0.62 ) / 0.38;
  // closer still towards the round front
  if ( k > 0.0 ) wy = mix( wy, aFrom.y + head + size * 1.1619, 1.0 - ( 1.0 - k ) * ( 1.0 - k ) );
  float y = wy - aFrom.y;
  float lean = uWind * 0.10 * aFrom.z * smoothstep( size * 14.0, 0.0, head - y );
  float x = aFrom.x + ( wander( wy, aFrom.w ) - wander( aFrom.y, aFrom.w ) ) * smoothstep( 0.0, 0.3, y ) + lean;
  vec2 a = film( y );
  // where the stone is touched it drinks the tear as well
  float gone = drunk( vec2( x, wy ) );
  a *= 1.0 - gone;
  float d = 0.006;
  float z0 = bed( vec2( x, wy ) );
  float up = ( film( y + d ).y - film( y - d ).y ) / ( 2.0 * d );
  // the large faces below turn its surface
  up += 0.42 * clamp( ( bed( vec2( x, wy + 0.045 ) ) - bed( vec2( x, wy - 0.045 ) ) ) / 0.09, - 1.6, 1.6 );
  float dome = sqrt( max( 0.0, 1.0 - c * c ) );
  // a trail one or two pixels wide has no room for a bright middle and dark sides
  float steep = a.y / max( a.x, 1e-4 ) * smoothstep( 0.5, 2.2, a.x / uPixel );
  vec3 n = normalize( vec3( c * steep, clamp( up, - 2.5, 2.5 ), max( dome, 0.06 ) ) );
  // never thinner than a pixel: a fine trail fades instead of falling apart into dots
  float wide = a.x > 0.0 ? max( a.x, uPixel * 0.75 ) : 0.0;
  vec3 p = vec3( x + c * wide, wy, z0 + dome * a.y + 0.004 - 0.02 * gone );
  vWall = p.xy;
  vWet = smoothstep( 0.0, uPixel * 0.75, a.x );
  vWide = a.x;
  vN = n;
  vPos = vec3( ( p.x - uView.x ) * uView.z, ( uView.y - p.y ) * uView.z, p.z * uView.z );
  gl_Position = project( vPos );
}
`,oe=`
${t}
${H}
uniform vec3 uView;
uniform float uWind;
/** place in blocks, height off the wall, size */
in vec4 aDrop;
/** stretch, 1 while it hangs, fade */
in vec3 aPull;
out vec3 vPos;
out vec3 vN;
out vec2 vWall;
out float vWet;
out float vWide;
void main() {
  vec3 q = position, n = position;
  float st = aPull.x;
  if ( aPull.y > 0.5 ) {
    float up = q.y * 0.5 + 0.5;
    float neck = mix( 1.0, 0.10, smoothstep( 0.18, 0.95, up ) * smoothstep( 0.0, 0.7, st ) );
    q.xz *= neck * ( 1.0 - 0.15 * st );
    q.y = mix( q.y * 0.80 - 0.15, ( q.y - 0.85 ) * ( 1.0 + 0.75 * st ), smoothstep( 0.0, 0.5, st ) );
    q.x += uWind * 1.6 * ( 1.0 - up ) * ( 0.4 + st );
    n = normalize( vec3( n.x, n.y * 0.7 - 0.4 * ( 1.0 - neck ), n.z ) );
  } else {
    q.y *= 1.0 + st;
    q.xz *= 1.0 - 0.25 * st;
    q.x += q.y * uWind * 0.3;
    n = normalize( vec3( n.x, n.y / ( 1.0 + st ), n.z ) );
  }
  q *= 1.0 - drunk( aDrop.xy );
  vec3 p = vec3( aDrop.x + q.x * aDrop.w, aDrop.y - q.y * aDrop.w, aDrop.z + q.z * aDrop.w );
  vWall = p.xy;
  vWet = aPull.z;
  vWide = aDrop.w;
  vN = n;
  vPos = vec3( ( p.x - uView.x ) * uView.z, ( uView.y - p.y ) * uView.z, p.z * uView.z );
  gl_Position = project( vPos );
}
`,se=`
precision highp float;
precision highp int;
#define EYE_AT vec3( 0.0, 0.0, 1.9 )
uniform float uLight;
uniform float uGlow;
in vec3 vPos;
in vec3 vN;
in vec2 vWall;
in float vWet;
in float vWide;
layout( location = 0 ) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
${U}
${W}
${r}
${V}
void main() {
  if ( vWet < 0.02 ) discard;
  vec3 V = normalize( EYE_AT - vPos );
  vec3 N = normalize( vN );
  float px = length( fwidth( vWall ) ) * 0.7;
  // black glass hides the lower half of the room from gold that lies on it
  vec3 R = reflect( - V, N );
  float open = smoothstep( - 0.35, 0.25, R.z );
  vec3 c = gold( V, N, vWall, px, mix( 0.3, 1.0, open ), 0.0 );
  c *= 1.0 + uGlow * 0.8;
  // behind words a tear is only a hint
  float k = quiet( vPos.xy );
  c *= mix( 1.0, 0.45, k );
  gl_FragColor = vec4( c * uLight * shaded( vPos.xy ), vWet * mix( 1.0, 0.13, k ) );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,ce=e=>{let t=Math.floor(e),n=e-t,r=0,i=1;for(let e=0;e<14;e++){let e=(r+i)/2;e-.9*Math.sin(e*2*Math.PI)/(2*Math.PI)<n?r=e:i=e}return t+(r+i)/2},K=(e,t=0,n=0)=>{let r=Math.sin(e*127.1+t*311.7+n*74.7)*43758.5453;return r-Math.floor(r)},q=96,J=72,Y=10,le=.85,ue=`
precision highp int;
${t}
${n}
/** first corner of the grid in steps, steps per block, blur of the relief that suits one step */
uniform vec4 uGrid;
out vec3 vPos;
out vec2 vWall;

void main() {
  // the grid is pinned to the stone, not to the screen, or the relief would swim while scrolling
  vWall = ( uGrid.xy + position.xy ) / uGrid.z;
  float z = ground( vWall + 1e-4, uGrid.w );
  vPos = vec3( ( vWall.x - uView.x ) * uView.z, ( uView.y - vWall.y ) * uView.z, z * uView.z );
  gl_Position = project( vPos );
}
`,de=`
precision highp float;
precision highp int;
#define EYE_AT vec3( 0.0, 0.0, 1.9 )
uniform sampler2D uWear;
/** one texel of the relief, in blocks */
uniform float uTexel;
uniform float uLight;
uniform float uFlood;
uniform float uTime;
uniform float uGlow;
in vec3 vPos;
in vec2 vWall;
layout( location = 0 ) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
${n}
${U}
${W}
${H}
${r}
${V}

float wave( vec2 p ) { return sin( p.x * 3.1 + sin( p.y * 2.3 + 1.0 ) * 1.4 ) * sin( p.y * 2.7 + sin( p.x * 1.9 ) * 1.6 ); }

void main() {
  vec3 V = normalize( EYE_AT - vPos );
  vec2 uv = vWall / PERIOD;
  vec4 s = texture( uRelief, uv );
  vec4 worn = texture( uWear, uv );
  vec3 N = normalize( vec3( - s.x, s.y, 1.0 ) );
  float px = length( fwidth( vWall ) ) * 0.7;
  float bend = min( length( fwidth( N ) ), 1.0 );
  float open = worn.x * worn.x, above = worn.y;
  float k = quiet( vPos.xy );
  float gone = drunk( vWall );

  // ---- glass: black, and as good a mirror as its cut
  vec3 R = reflect( - V, N );
  float g = max( dot( N, V ), 0.0 );
  float fres = 0.090 + 0.60 * pow( 1.0 - g, 5.0 );
  vec3 color = room( vPos, R, bend * 0.90 ) * fres * mix( open, sqrt( open ), 0.5 ) * ( 1.0 - 0.18 * worn.z );
  // it is glass and not paint: looking into a face, old cracks deep inside it glint
  vec3 T = refract( - V, N, 0.67 );
  vec4 s2 = textureLod( uRelief, ( vWall.yx + vec2( - T.y, T.x ) / - T.z * 0.30 ) / PERIOD + 0.37, 1.0 );
  float glint = smoothstep( 0.30, 0.95, dot( normalize( vec3( - s2.xy, 1.0 ) ), normalize( vec3( - 0.55, 0.62, 0.55 ) ) ) );
  color += mix( vec3( 0.42, 0.44, 0.56 ), uViolet, 0.45 ) * glint * glint * 0.020 * open * ( 1.0 - fres );
  // razor edges catch the light, and thin as they are it shines through them
  float key = max( 0.0, dot( N, normalize( vec3( - 0.42, 0.80, 0.42 ) ) ) );
  color += vec3( 0.88, 0.93, 1.0 ) * worn.w * 0.40 * key * key * key * above;
  color *= mix( 1.0, 0.13, k );

  // ---- gold: where the stone is touched it sinks out of sight into the crack
  float e = s.w - uFlood * 0.007 * ( 1.0 + 0.7 * wave( vWall * 5.0 ) ) + gone * 0.034;
  float up = uGlow, stays = 1.0 - gone;
  float hush = mix( 1.0, 0.10, k );
  // the crying is violet at heart: it shows deep in the crack, and gold throws a little of its own colour on the faces beside it
  float deep = exp( - max( s.w, 0.0 ) / 0.0065 ) * smoothstep( - 0.55, 0.55, wave( vWall * 1.7 + 3.0 ) );
  float breath = 0.75 + 0.25 * sin( uTime * 0.6 + vWall.x * 1.9 + vWall.y * 1.3 );
  float down = 1.0 - 0.55 * worn.x;
  color += uViolet * deep * down * ( 0.11 * breath + 0.30 * up ) * hush * mix( 0.35, 1.0, stays );
  color += mix( uDeep, uFace, 0.35 ) * exp( - max( e, 0.0 ) / 0.030 ) * ( 0.070 + 0.10 * up ) * ( 0.25 + 0.75 * ( 1.0 - N.z ) ) * hush * stays;
  // and for a moment it takes the light with it
  color *= 1.0 - 0.30 * gone;

  float aa = max( px * 0.75, 0.0005 );
  float inside = smoothstep( aa, - aa, e );
  if ( inside > 0.0 ) {
    float p = max( 0.0, - e );
    // it stands in the crack with a tight round edge and a level face
    vec2 t = vec2( uTexel * 1.5, 0.0 );
    vec2 slope = vec2( texture( uRelief, uv + t.xy / PERIOD ).w, texture( uRelief, uv + t.yx / PERIOD ).w ) - s.w;
    vec2 away = clamp( slope / t.x, - 1.5, 1.5 ) * vec2( 1.0, - 1.0 );
    vec2 swell = vec2( wave( vWall * 13.0 + uTime * 0.16 ), wave( vWall.yx * 14.0 - uTime * 0.13 ) );
    vec3 Nl = normalize( vec3( away * exp( - p / 0.0045 ) * 1.5 + swell * 0.09, 1.0 ) );
    float shade = mix( 0.35, 1.0, smoothstep( 0.0, 0.005, p ) );
    vec3 au = gold( V, Nl, vWall, px, mix( shade, 1.0, uFlood * 0.7 ), smoothstep( 0.004, 0.012, p ) );
    au = au * ( 1.0 + 0.9 * up );
    // where it is thin the violet below shines through
    float thin = exp( - p / 0.0026 );
    au = mix( au, au * vec3( 0.62, 0.30, 0.55 ) + uViolet * ( 0.07 + 0.2 * up ), thin * 0.8 );
    // going under it falls into the dark between the walls
    au *= mix( 1.0, 0.22, gone ) * mix( 1.0, 0.075, k );
    color = mix( color, au, inside );
  }
  gl_FragColor = vec4( color * uLight * shaded( vPos.xy ), 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,et={high:{stone:576,steps:48,tears:{streams:64,rows:120,drops:48}},mid:{stone:384,steps:32,tears:{streams:44,rows:84,drops:32}},low:{stone:256,steps:20,tears:{streams:26,rows:60,drops:20}}},tt=.6,nt=60;async function rt(){let e=new Image;e.src=`/sk-productions/mark/sk-white.svg`,await e.decode();let t=document.createElement(`canvas`);t.width=t.height=256;let n=t.getContext(`2d`);n.filter=`blur(4px)`;let r=204.8*((e.naturalWidth||1)/(e.naturalHeight||1));n.drawImage(e,128-r/2,128-102.4,r,204.8);let i=new O(t);return i.minFilter=f,i}async function it(e,t){let n=et[e.tier],[r,i]=await Promise.all([ee(e.renderer,n.stone),rt()]),a=function(){let e=new Float32Array(6912),t=new Uint8Array(6912),n=new Int32Array(J).fill(-1e6),r=new y(t,q,J,w,te);r.wrapS=r.wrapT=k,r.minFilter=r.magFilter=Z,r.needsUpdate=!0;let i=[],a=null,s=!1;return{texture:r,at:new o(Y/q,Y/J),gulp(e,t,n){i.push({x:e,y:t,reach:n,age:0}),i.length>6&&i.shift()},update(o,c,l,u){if(!c&&!i.length&&!s){a=null;return}for(let e=i.length-1;e>=0;e--)(i[e].age+=o)>.75&&i.splice(e,1);let d=a&&c&&Math.hypot(c.x-a.x,c.y-a.y)<2.5?a:c,f=c&&d?c.x-d.x:0,R=c&&d?c.y-d.y:0,T=f*f+R*R,h=1-Math.exp(-o*7);s=!1;let g=Math.floor((l-u)*Y)-1;for(let r=0;r<J;r++){let a=g+r,l=(a%J+J)%J,u=(a+.5)/Y;n[l]!==a&&(n[l]=a,e.fill(0,l*q,(l+1)*q),t.fill(0,l*q,(l+1)*q));for(let n=0;n<q;n++){let r=(n+.5)/Y,a=l*q+n,g=0;if(c&&d){let e=T>1e-9?v.clamp(((r-d.x)*f+(u-d.y)*R)/T,0,1):0,t=Math.hypot(r-d.x-f*e,u-d.y-R*e);t<le&&(g=1-v.smoothstep(t,le*.3,le))}for(let e of i){let t=e.reach*(1-(1-Math.min(1,e.age/.5))**3),n=Math.hypot(r-e.x,u-e.y);n<t&&(g=Math.max(g,1-v.smoothstep(n,t*.45,t)))}let Z=e[a];if(Z===0&&g===0)continue;let y=g>Z?Z+(g-Z)*h:Math.max(g,Z-o*(.1+.3*Z));e[a]=y<.002?0:y,t[a]=Math.round(e[a]*255),e[a]>0&&(s=!0)}}a=c?{x:c.x,y:c.y}:null,r.needsUpdate=!0},dispose(){r.dispose()}}}(),{reduced:f}=e,b=new g(0,0,.37),C=new h(0,0,n.steps,Math.log2(n.stone/n.steps)),m=Array.from({length:8},()=>new h(1,0,-1,0)),O=new o,P=new h,M=e=>({value:e}),N={uAspect:M(1.6),uPixel:M(.003),uView:M(b),uGrid:M(C),uRelief:M(r.relief),uWear:M(r.wear),uTexel:M(1/n.stone),uDeep:M(new p(`#6e3a06`)),uFace:M(new p(`#ffbe38`)),uPale:M(new p(`#fff1c9`)),uViolet:M(new p(`#7a2dff`)),uLight:M(0),uFlood:M(0),uFlake:M(1),uGlow:M(0),uTime:M(0),uWind:M(0),uLean:M(O),uThirst:M(a.texture),uThirstAt:M(a.at),uMark:M(P),uShadow:M(i),uCalm:M(m)},A=new d,F=function(e){return new u({glslVersion:c,vertexShader:ue,fragmentShader:de,uniforms:e})}(N),I=new S(new x,F);I.frustumCulled=!1;let L=function(e,t,n){let r=(e,t)=>((e,t)=>(e%t+t)%t)(e-t+2.5,5)-2.5,i=(t,n,r,i)=>{let a=e=>t+ie(e,r)-ie(n,r),o=[];for(let t=n+.8;t<n+4;t+=.02)e.height(a(t),t)-e.height(a(t),t+.06)>.05&&t-(o[o.length-1]??0)>.3&&o.push(t);let s=o.length?o[Math.floor(K(r,3)*o.length)]:0,c=s?s-n:1.6+K(r,5)*2.4;return{x:t,y:n,run:c,seed:r,hang:s>0,z:e.height(a(n+c),n+c-.02),strength:i}},a=[];for(let[t,n,o]of e.springs()){if(a.length>21)break;if(a.some(e=>Math.abs(r(t,e.x))<.26&&Math.abs(r(n,e.y))<1.6||Math.hypot(r(t,e.x),r(n,e.y))<.7))continue;let e=a.length;a.push(i(t,n,K(e,1)*10,.55+Math.min(.3,o*20)+.9*K(e,4)**2.2))}let o=[],f=new R,h=[],g=[];for(let e=0;e<=n.rows;e++)for(let t=0;t<ne;t++)if(h.push(Math.sin((t/8*2-1)*Math.PI/2),e/n.rows,0),e<n.rows&&t<8){let n=e*ne+t,r=n+ne;g.push(n,r,n+1,n+1,r,r+1)}f.setAttribute(`position`,new D(new Float32Array(h),3)),f.setIndex(g);let Z=(e,t)=>{let n=new s(new Float32Array(e*t),t);return n.setUsage(T),n},y=Z(n.streams,4),b=Z(n.streams,4),x=Z(n.streams,2);f.setAttribute(`aFrom`,y),f.setAttribute(`aNow`,b),f.setAttribute(`aPath`,x);let C=new u({glslVersion:c,vertexShader:ae,fragmentShader:se,uniforms:t,side:2,transparent:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-8}),w=new l(1,18,14),m=new R;m.setIndex(w.index),m.setAttribute(`position`,w.getAttribute(`position`));let p=Z(n.drops,4),O=Z(n.drops,3);m.setAttribute(`aDrop`,p),m.setAttribute(`aPull`,O);let k=new u({glslVersion:c,vertexShader:oe,fragmentShader:se,uniforms:t,transparent:!0}),P=new d;P.add(new S(f,C),new S(m,k));for(let e of P.children)e.frustumCulled=!1;let j=0,M=0,N=0,A=(e,t)=>{let n=Math.max(2,Math.ceil(t.run/.55)),r=v.clamp(e/(t.run/.6),0,1)*n,i=Math.min(n-1,Math.floor(r)),a=r-i,o=.12+.45*K(t.seed,i,7),s=v.clamp((a-o*.6)/(1-o),0,1),c=.06*a,l=e=>e<=0?0:e>=n?1:(e+(K(t.seed,e,9)-.5)*.5)/n;return v.lerp(l(i),l(i+1),c+(1-c)*s*s*(3-2*s))*t.run},F=(e,t,r,i,a,o,s)=>{M>=n.drops||s<=0||(p.setXYZW(M,e,t,r,i),O.setXYZ(M,a,o,s),M++)},I=e=>1.1+e.run/.6+11,L=(e,t,r,i,a)=>{if(j>=n.streams||t<0)return;let o=.0165*e.strength*a,s=e.run/.6,c=t-1.1,l=c-s,u=e.x+r,d=e.y+i,f=v.smoothstep(t,0,1.1),R=c<=0?f*o*.8:o*.8+A(c,e),T=o*(.3+.7*f)*(1-.25*v.clamp(c/s,0,1));l>0&&(T*=e.hang?Math.max(.35,1-l*1.2):Math.exp(-l/5));let h=e.hang?Math.min(R,e.run):R,g=Math.max(.002,T);if(y.setXYZW(j,u,d,e.hang?v.smoothstep(e.run-h,0,.5):1,e.seed),b.setXYZW(j,h,g,Math.max(0,l),e.strength*a),x.setXY(j,ce(d-Math.max(.03,g*1.15)),ce(d+Math.max(-.03,-g*1.15,h-g*4.5))),j++,!e.hang||l<=-.3)return;let Z=u+ie(e.y+e.run,e.seed)-ie(e.y,e.seed),S=d+e.run,C=e.z,w=o*1.15;if(l<1.5){let e=v.smoothstep(l,-.3,.9);F(Z,S,C,w*(.35+.65*e),v.smoothstep(l,.6,1.5)**2,1,1)}else{let e=l-1.5;F(Z,S,C,w*.5*Math.max(0,1-e/8),.55*Math.exp(-e*2)+.15,1,1),e<1.5&&F(Z,S+w*2.6+.35*e+1.5*e*e,C+.02,w*.72*(1-(e/1.5)**4),.5*Math.exp(-e*5)+Math.min(.5,e*.35),0,1)}};return{object:P,weep(e,t,n){let s=1/0,c=e,l=t;for(let n of a){let i=r(e,n.x),a=r(t,n.y),o=i*i+a*a;o<s&&(s=o,c=e-i,l=t-a)}o.push({...i(c,l,K(c,l,N)*10,n),born:N}),o.length>14&&o.shift()},update(e,{x:t,y:n,halfX:r,halfY:i,share:s,wide:c}){N=e,j=M=0;let l=t-r-.3,u=t+r+.3,d=n-i-.3,R=n+i+.3;for(let t=o.length-1;t>=0;t--){let n=o[t],r=e-n.born;r>I(n)?o.splice(t,1):n.y<R&&n.y+n.run+2>d&&L(n,r,0,0,1.12*c)}a.forEach((t,n)=>{if(!(K(n,8)>s))for(let r=Math.floor((l-t.x)/5)+1;t.x+r*5<u;r++)for(let i=Math.floor((d-t.y-t.run-2)/5)+1;t.y+i*5<R;i++){let a=K(n,r,i),o=I(t)+a*9,s=e+a*173;L(t,s%o,r*5,i*5,(.8+.4*K(n,Math.floor(s/o),r))*c)}}),f.instanceCount=j,m.instanceCount=M,y.needsUpdate=b.needsUpdate=x.needsUpdate=p.needsUpdate=O.needsUpdate=!0},dispose(){f.dispose(),C.dispose(),w.dispose(),m.dispose(),k.dispose()}}}(r,N,n.tears);I.renderOrder=-20,L.object.children.forEach(e=>{e.renderOrder=-19}),A.add(I,L.object),A.visible=!1;let E={x:.35,y:.18,seen:-99,here:!1},z={x:new G(0,.3),y:new G(0,.3)},B=0,V=!1,H=(e,t)=>{V||(E.x=(e/innerWidth-.5)*N.uAspect.value,E.y=.5-t/innerHeight,E.seen=B,E.here=!0)},U={x:E.x,y:E.y},W=e=>{H(e.clientX,e.clientY),e.pointerType===`mouse`&&(U.x=E.x,U.y=E.y)},re=e=>{(V=e.detail)&&(E.here=!1)},it=e=>{let t=e.touches[0];t&&H(t.clientX,t.clientY)},X=()=>{E.here=!1},_=function(e,t){let n=new G(0,.35),r=new G(1,.16),i=new G(1,.5),a=new G(0,.22),o=0,s=1,c=0,l=0,u=0,d=0,f=0,R=0,T=0,h=0,g=9,Z=1,y=0,b=n=>{if(t)return;let r=e.at(0),i=e.half();for(let t=0;t<n;t++)e.weep(r.x+((t+.5)/n*2-1)*i.x,r.y-i.y*(.2+.75*Math.abs(Math.sin(t*2.4+y))),1.1)},x={glow:0,flood:0,rate:1,wind:0,dim:1,flake:1,sweep:0,cue({name:n,force:r=.6,pan:i=0}){let a=v.clamp(r,.1,1),{x:o,y:c}=e.at(i);switch(y++,n){case`tap`:e.gulp(o,c,1.3+.5*a);break;case`open`:d=.55,u=1.6,f=2,b(4);break;case`plate`:e.gulp(o,c,1+.5*a),t||(l+=(i>=0?1:-1)*.7);break;case`select`:e.gulp(o,c,1.2);break;case`unselect`:e.gulp(o,c,.9);break;case`confirm`:d=1,u=2.4,f=3.2,s=Math.min(4,s+1.5),b(10);break;case`error`:R=.5}},rush(e,t){T=v.clamp(e,0,1),h=v.clamp(t,-1,1),Math.abs(h)>.05&&(Z=Math.sign(h)),g=0},update(e,y){g+=e,u-=e,f-=e,R-=e,a.to=t||g>.15?0:T*(h||Z),x.wind=a.step(e),n.to=u>0?d*(t?.4:1):0,x.flood=Math.max(0,n.step(e)),i.to=f>0?2.6:1,x.rate=i.step(e),r.to=R>0?.25:1,x.dim=r.step(e),s=v.damp(s,1,1.4,e),x.flake=s,l+=(-c*14-l*3)*e,c=v.clamp(c+l*e,-.5,.5),x.sweep=c,o=v.damp(o,x.flood*.3,6,e);let b=t?.5:.5+.22*Math.sin(y*.43)+.17*Math.sin(y*.71+2)+.11*Math.sin(y*1.37+4);x.glow=(.05+.06*b+o)*x.dim}};return x}({at(e){let t=B-E.seen<1.2,n=t?E.x:e*N.uAspect.value*.4,r=t?E.y:0;return{x:b.x+n/b.z,y:b.y-r/b.z}},half:()=>({x:N.uAspect.value/2/b.z,y:.5/b.z}),weep:(e,t,n)=>L.weep(e,t,n),gulp:(e,t,n)=>a.gulp(e,t,n)},f),at=e=>{let t=e.detail;t&&Q.to>0&&_.cue(t)},ot=e=>{let t=e.detail;t&&_.rush(t.speed,t.pan)};addEventListener(`sk:cue`,at),addEventListener(`sk:rush`,ot),addEventListener(`pointermove`,W,{passive:!0}),addEventListener(`pointerdown`,W,{passive:!0}),addEventListener(`touchmove`,it,{passive:!0}),addEventListener(`sk:swipe`,re),addEventListener(`touchend`,X,{passive:!0}),addEventListener(`touchcancel`,X,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,X);let Q=new G(0,.28),st=0,ct=nt,$=0,lt=!1,ut=t=>{let r=t.width/t.height;N.uAspect.value=r,b.z=Math.min(.37,Math.max(.22,r*.6)),N.uPixel.value=1/(b.z*t.height*e.renderer.getPixelRatio());let i=e=>Math.ceil(e/b.z*1.1*n.steps)+2;I.geometry.dispose(),I.geometry=function(e,t){let n=new Float32Array((e+1)*(t+1)*3),r=new Uint32Array(e*t*6),i=0,a=0;for(let r=0;r<=t;r++)for(let t=0;t<=e;t++)n[i++]=t,n[i++]=r,i++;for(let n=0;n<t;n++)for(let t=0;t<e;t++){let i=n*(e+1)+t,o=i+e+1;r.set([i,o,i+1,i+1,o,o+1],a),a+=6}let o=new x;return o.setAttribute(`position`,new D(n,3)),o.setIndex(new D(r,1)),o}(i(r),i(1))};return ut(e.view),b.y=.5/b.z,L.update(ct,{x:2.5,y:2.5,halfX:2.5,halfY:2.5,share:1,wide:1}),await j(e,A),{object:A,update:e=>{let{dt:r}=e;if(B+=r,Q.step(r),A.visible=Q.value>.003,!A.visible)return;$===0&&_.cue({name:`open`,pan:.3}),$=f?9:$+r;let i=_;i.update(r,e.time),ct+=f?0:r*i.rate;let o=N.uAspect.value;z.x.to=f?0:U.x/o*.16,z.y.to=f?0:U.y*.12,O.set(z.x.step(r)+i.sweep*.35+(f?0:.035*Math.sin(e.time*.17)),z.y.step(r));let s=b.z;b.x=5,b.y=(st+.5)/s;let c=o/2/s*1.05,l=.5/s*1.05;C.x=Math.floor((b.x-o/2/s*1.1)*n.steps),C.y=Math.floor((b.y-.5/s*1.1)*n.steps),N.uLight.value=tt*v.smoothstep(Q.value,0,1)*(.4+.6*i.dim)*v.smoothstep($,0,1.8);let u=t?.();u&&P.set((u.x-.5)*o,.5-u.y,u.half,v.smoothstep(u.half,.1,.16)),N.uFlood.value=i.flood,N.uFlake.value=i.flake,N.uGlow.value=i.glow,N.uTime.value=f?0:e.time,N.uWind.value=i.wind,a.update(r,E.here?{x:b.x+E.x/b.z,y:b.y-E.y/b.z}:null,b.y,.5/s);let d=1-v.smoothstep(o,.6,1.1);L.update(ct,{x:b.x,y:b.y,halfX:c,halfY:l,share:1-.5*d,wide:1-.3*d})},resize:ut,stand(){lt=!0,$=9},setWall(e){Q.to=v.clamp(e.amount,0,1),(f||lt)&&Q.jump(Q.to),lt=!1,st=e.scroll;let t=N.uAspect.value;m.forEach((n,r)=>{let i=e.calm[r];i?n.set((i[0]-.5)*t,.5-i[3],(i[2]-.5)*t,.5-i[1]):n.set(1,0,-1,0)})},dispose(){removeEventListener(`sk:cue`,at),removeEventListener(`sk:rush`,ot),removeEventListener(`pointermove`,W),removeEventListener(`pointerdown`,W),removeEventListener(`touchmove`,it),removeEventListener(`sk:swipe`,re),removeEventListener(`touchend`,X),removeEventListener(`touchcancel`,X),document.documentElement.removeEventListener(`pointerleave`,X),I.geometry.dispose(),F.dispose(),L.dispose(),r.dispose(),a.dispose(),i.dispose()}}}export{it as createObsidian};