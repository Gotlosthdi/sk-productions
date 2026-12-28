import{L as e,Mn as t,On as n,P as r,R as d,Yn as a,at as f,bn as u,ct as c,p,s}from"./three.core-DYXEd0Lr.js";import{l,o}from"./poses-CD89Dskv.js";import{i}from"./studio-DnUerCji.js";var m={high:26e3,mid:12e3,low:4e3},h=o.y-o.cardHeight/2+.05,g=[[3.2,3.62,.35],[3.7,4.42,1],[4.46,4.6,.5],[4.86,5.5,.85],[5.56,5.72,.25],[5.86,6.5,.3]];function _(o){let _=i(o),v=m.high,y=function(e){return()=>{e=e+0x6d2b79f5|0;let t=Math.imul(e^e>>>15,1|e);return(((t=t+Math.imul(t^t>>>7,61|t)^t)^t>>>14)>>>0)/4294967296}}(1407),b=g.map(([e,t,n])=>(t*t-e*e)*n),x=b.reduce((e,t)=>e+t,0),S=new Float32Array(v*4),C=new Float32Array(v*4),w=new a;for(let e=0;e<v;e++){let t=y()*x,n=0;for(;n<g.length-1&&t>b[n];)t-=b[n++];let[r,d]=g[n],a=Math.sqrt(f.lerp(r*r,d*d,y()))+(y()-.5)*.02,u=(y()+y()+y()-1.5)*(y()<.04?.16:.03);S.set([a,y()*Math.PI*2,u,.004+.009*y()**4],e*4),w.set(y()-.5,y()-.5,y()-.5).normalize(),C.set([w.x,w.y,w.z,y()*Math.PI*2],e*4)}let T=new d;T.setAttribute(`position`,new s(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)),T.setIndex([0,1,2,0,2,3]),T.setAttribute(`aOrbit`,new e(S,4)),T.setAttribute(`aSpin`,new e(C,4)),T.boundingSphere=new t(new a,7);let E=new n({transparent:!0,depthWrite:!1,blending:2,uniforms:{uBoxC:_.uniforms.uBoxC,uBoxU:_.uniforms.uBoxU,uBoxV:_.uniforms.uBoxV,uBoxS:_.uniforms.uBoxS,uBoxColor:_.uniforms.uBoxColor,uGlint:{value:.8},uSheen:{value:.09},uTime:{value:0},uAmount:{value:0},uPixel:{value:1},uGold:{value:new p(`#ffbe42`)},uPale:{value:new p(`#ffe9bd`)},uDeep:{value:new p(`#b8791c`)}},vertexShader:`
      #define BOXES 5
      attribute vec4 aOrbit;
      attribute vec4 aSpin;
      uniform vec3 uBoxC[ BOXES ];
      uniform vec3 uBoxU[ BOXES ];
      uniform vec3 uBoxV[ BOXES ];
      uniform vec4 uBoxS[ BOXES ];
      uniform vec3 uBoxColor[ BOXES ];
      uniform float uTime, uAmount, uPixel, uGlint, uSheen;
      uniform vec3 uGold, uPale, uDeep;
      varying vec3 vLight;
      varying vec2 vP;
      varying float vCut;

      vec3 turnAbout( vec3 v, vec3 k, float a ) { return v * cos( a ) + cross( k, v ) * sin( a ) + k * dot( k, v ) * ( 1.0 - cos( a ) ); }

      void main() {
        // inner flakes travel faster, as orbits do
        float angle = aOrbit.y + uTime * 0.05 * pow( 4.6 / aOrbit.x, 1.5 );
        vec3 c = vec3( sin( angle ) * aOrbit.x, aOrbit.z, cos( angle ) * aOrbit.x );
        vec3 at = ( modelMatrix * vec4( c, 1.0 ) ).xyz;

        float rate = 0.25 + 0.6 * fract( aSpin.w * 7.31 );
        float a = aSpin.w + uTime * rate;
        // flakes lie near the plane of the ring and rock, rather than spin freely
        vec3 n = normalize( turnAbout( vec3( 0.0, 1.0, 0.0 ), normalize( vec3( aSpin.x, 0.15 * aSpin.y, aSpin.z ) ), 0.95 * sin( a ) ) );
        vec3 v = normalize( cameraPosition - at );
        if ( dot( n, v ) < 0.0 ) n = - n;
        float facing = dot( n, v );
        vec3 d = reflect( - v, n );

        vec3 light = vec3( 0.0 );
        for ( int i = 0; i < BOXES; i ++ ) {
          vec4 s = uBoxS[ i ];
          vec3 toBox = uBoxC[ i ] - at;
          vec3 w = cross( uBoxU[ i ], uBoxV[ i ] );
          float h = dot( toBox, w );
          float dz = dot( d, w ) * sign( h );
          if ( dz < 0.01 ) continue;
          float t = abs( h ) / dz;
          vec3 hit = d * t - toBox;
          vec2 q = vec2( dot( hit, uBoxU[ i ] ), dot( hit, uBoxV[ i ] ) );
          float spread = s.z + 0.07 * t;
          vec2 e = smoothstep( s.xy + spread, max( vec2( 0.0 ), s.xy - spread ), abs( q ) );
          light += uBoxColor[ i ] * s.w * e.x * e.y * min( 1.0, min( s.x, s.y ) / spread + 0.25 );
        }

        // keep every flake at least a pixel wide and pay for it in brightness, so nothing flickers from aliasing
        float dist = length( cameraPosition - at );
        float px = uPixel * dist;
        float size = max( aOrbit.w, px * 0.85 );
        float pay = min( 1.0, ( aOrbit.w * aOrbit.w ) / ( size * size ) );

        vec3 side = normalize( cross( n, vec3( 0.31, 0.12, 0.94 ) ) );
        vec3 up = cross( n, side );
        vec3 flat3 = side * position.x + up * position.y;
        // towards the eye when tiny: an edge-on sliver would vanish between pixels
        vec3 right = normalize( cross( vec3( 0.0, 1.0, 0.0 ), v ) );
        vec3 face = right * position.x + cross( v, right ) * position.y;
        vec3 corner = mix( flat3, face, smoothstep( 0.6, 0.05, facing ) * 0.6 + 0.2 );

        vec3 tint = mix( uGold, uPale, fract( aSpin.w * 3.7 ) * 0.7 );
        vLight = ( tint * light * uGlint + uGold * uSheen ) * pay * uAmount;
        vP = position.xy;
        vCut = 0.55 + 0.45 * fract( aSpin.w * 11.3 );
        gl_Position = projectionMatrix * viewMatrix * vec4( at + corner * size, 1.0 );
      }`,fragmentShader:`
      varying vec3 vLight;
      varying vec2 vP;
      varying float vCut;
      void main() {
        // an uneven chip, not a dot: a square with its corners knocked off
        float m = max( max( abs( vP.x ), abs( vP.y ) * vCut + 0.0 ), ( abs( vP.x ) + abs( vP.y ) ) * 0.72 );
        float e = fwidth( m ) + 0.02;
        gl_FragColor = vec4( vLight * smoothstep( 1.0, 1.0 - 2.0 * e, m ), 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}),D=new c(T,E);D.frustumCulled=!1,D.renderOrder=2;let O=new c(new u(3.05,6.7,160,1),function(e){let{uBoxC:t,uBoxU:r,uBoxV:d,uBoxS:f,uBoxColor:u}=e.uniforms;return new n({transparent:!0,depthWrite:!1,side:2,blending:2,uniforms:{uBoxC:t,uBoxU:r,uBoxV:d,uBoxS:f,uBoxColor:u,uAmount:{value:0},uGold:{value:new p(`#ffc05c`)},uRings:{value:g.map(([e,t,n])=>new a(e,t,n))}},vertexShader:`varying vec3 vWorld; varying vec2 vFlat; void main() { vFlat = position.xy; vec4 w = modelMatrix * vec4( position, 1.0 ); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,fragmentShader:`
      #define BOXES 5
      #define BANDS ${g.length}
      uniform vec3 uBoxC[ BOXES ];
      uniform vec3 uBoxU[ BOXES ];
      uniform vec3 uBoxV[ BOXES ];
      uniform vec4 uBoxS[ BOXES ];
      uniform vec3 uBoxColor[ BOXES ];
      uniform vec3 uRings[ BANDS ];
      uniform vec3 uGold;
      uniform float uAmount;
      varying vec3 vWorld;
      varying vec2 vFlat;

      float random( float x ) { return fract( sin( x * 127.1 ) * 43758.5453 ); }
      float ringlets( float x ) { float i = floor( x ), f = x - i; return mix( random( i ), random( i + 1.0 ), f * f * ( 3.0 - 2.0 * f ) ); }
      vec2 softStep( vec2 x ) { return x / sqrt( 1.0 + x * x ); }

      void main() {
        float r = length( vFlat );
        float px = fwidth( r );
        float band = 0.0;
        for ( int i = 0; i < BANDS; i ++ ) {
          float e = 0.02 + px;
          band += uRings[ i ].z * smoothstep( uRings[ i ].x - e, uRings[ i ].x + e, r ) * smoothstep( uRings[ i ].y + e, uRings[ i ].y - e, r );
        }
        // fine grooves, dropped where they would be thinner than a pixel
        float fine = mix( 0.5, ringlets( r * 34.0 ), smoothstep( 0.03, 0.01, px ) );
        fine = mix( fine, ringlets( r * 90.0 ), 0.5 * smoothstep( 0.011, 0.004, px ) );
        band *= 0.35 + 1.3 * fine * fine;

        vec3 v = normalize( cameraPosition - vWorld );
        vec3 d = reflect( - v, vec3( 0.0, 1.0, 0.0 ) );
        vec3 light = vec3( 0.0 );
        for ( int i = 0; i < BOXES; i ++ ) {
          vec3 c = uBoxC[ i ] - vWorld;
          vec3 w = cross( uBoxU[ i ], uBoxV[ i ] );
          float h = dot( c, w );
          float dz = dot( d, w ) * sign( h );
          if ( dz < 0.01 ) continue;
          float t = abs( h ) / dz;
          vec3 hit = d * t - c;
          vec2 q = vec2( dot( hit, uBoxU[ i ] ), dot( hit, uBoxV[ i ] ) );
          float spread = uBoxS[ i ].z + 0.55 * t;
          vec2 e = 0.5 * ( softStep( ( uBoxS[ i ].xy - q ) / spread ) + softStep( ( uBoxS[ i ].xy + q ) / spread ) );
          // the ring passes through some of the lights' planes: let those die away instead of cutting
          light += uBoxColor[ i ] * uBoxS[ i ].w * e.x * e.y * smoothstep( 0.3, 3.2, abs( h ) );
        }
        gl_FragColor = vec4( uGold * ( light * 0.17 + 0.012 ) * band * uAmount, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += ( fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) / 255.0 * step( 0.001, band );
      }`})}(_));O.rotation.x=-Math.PI/2,O.renderOrder=1;let k=new r;k.position.y=h,k.add(O,D);let A=0;return{object:k,update(e){let t=f.smoothstep(e.phase,.4,1)*l(e.phase);k.visible=t>.002,k.visible&&(e.reduced||(A+=e.dt),T.instanceCount=m[o.tier],E.uniforms.uTime.value=40+A,E.uniforms.uAmount.value=t,O.material.uniforms.uAmount.value=t,E.uniforms.uPixel.value=2*Math.tan(f.degToRad(o.camera.fov/2))/(o.view.height*o.view.dpr))},dispose(){T.dispose(),E.dispose(),O.geometry.dispose(),O.material.dispose()}}}export{_ as createDust};