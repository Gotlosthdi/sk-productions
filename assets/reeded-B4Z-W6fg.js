import{Ct as e,In as t,Jn as n,On as r,Qn as i,Xn as a,ct as o}from"./three.core-DYXEd0Lr.js";import{u}from"./poses-CD89Dskv.js";function c(c,l){let s=[],d=l.map(e=>{let n;s.push(new Promise(r=>{n=new t().load(e.poster,()=>r(),void 0,()=>r())}));let r=new i(e);return n.colorSpace=r.colorSpace=``,{v:e,poster:n,live:r}}),f=e=>{let{v:t,poster:n}=d[e];if(t.readyState>=2&&t.videoWidth)return t.videoWidth/t.videoHeight;let r=n.image;return r?.width?r.width/r.height:9/16},p=e=>d[e].v.readyState>=2?d[e].live:d[e].poster,m={tA:{value:d[0].poster},tB:{value:d[1].poster},uAspect:{value:new n(1,1)},uK:{value:0},uCover:{value:0},uLeave:{value:0},uSize:{value:new n(1,1)},uDpr:{value:1},uPane:{value:new a},uRib:{value:26},uLight:{value:.5},uUpright:{value:0}},h=new r({uniforms:m,transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:!1,vertexShader:`void main(){ gl_Position = vec4(position.xy, 0., 1.); }`,fragmentShader:`
      uniform sampler2D tA, tB; uniform vec2 uAspect, uSize; uniform vec4 uPane;
      uniform float uK, uCover, uLeave, uDpr, uRib, uLight, uUpright;
      float hash(float n){ return fract(sin(n * 91.345) * 47453.5453); }
      /** each rib turns over at its own moment, sweeping left to right */
      float turn(float rib, float t){
        float at = clamp((rib + .5) * uRib / uSize.x, 0., 1.) * .62 + hash(rib) * .14;
        return smoothstep(at, at + .24, t);
      }
      vec3 look(sampler2D t, float aspect, vec2 q, vec2 box){
        float b = box.x / box.y;
        vec2 s = b > aspect ? vec2(1., aspect / b) : vec2(b / aspect, 1.);
        vec2 uv = .5 + (clamp(q, 0., 1.) - .5) * s;
        return texture2D(t, vec2(uv.x, 1. - uv.y)).rgb;
      }
      vec3 film(float pick, vec2 q, vec2 box){ return pick > .5 ? look(tB, uAspect.y, q, box) : look(tA, uAspect.x, q, box); }
      float pane(vec2 p, vec4 r, float c){ vec2 d = abs(p - r.xy - r.zw * .5) - r.zw * .5 + c; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - c; }
      void main(){
        vec2 p = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
        float rib = floor(p.x / uRib), f = p.x / uRib - rib, lens = f - .5;
        float here = step(f, turn(rib, uCover)) * step(turn(rib, uLeave), f);
        if (here < .5) discard;
        float pick = step(f, turn(rib, uK));

        // through the ribs: every rib is a little lens that shows its own flipped slice
        float mid = (rib + .5) * uRib;
        vec2 far = vec2(mid - lens * uRib * 4.2, p.y);
        vec3 glass = vec3(
          film(pick, (far + vec2(lens * 7., 0.)) / uSize, uSize).r,
          film(pick, far / uSize, uSize).g,
          film(pick, (far - vec2(lens * 7., 0.)) / uSize, uSize).b);
        float round_ = sqrt(max(0., 1. - lens * lens * 3.6));
        float left = smoothstep(.0, .72, p.x / uSize.x);
        glass = pow(glass, vec3(1.18)) * mix(.20, .52, left) * (.35 + .65 * round_);
        glass *= .72 + .28 * smoothstep(1.05, .35, abs(p.y / uSize.y - .5) * 2.);
        // upright screens have the words below the film, so the ribs go dark there instead of on the left
        glass *= mix(1., mix(1., .1, smoothstep(.5, .68, p.y / uSize.y)), uUpright);
        // the softbox lies along the ribs, strongest where the pointer is
        float beam = exp(-pow((p.x / uSize.x - uLight) / .26, 2.));
        glass += vec3(1., .95, .86) * (.035 + .17 * beam) * smoothstep(.16, 0., abs(f - .2)) * (.55 + .45 * (1. - p.y / uSize.y));

        // the clear opening
        float c = min(26., uPane.z * .08), d = pane(p, uPane, c);
        float busy = sin(3.14159 * clamp(uK, 0., 1.));
        vec2 q = (p - uPane.xy) / uPane.zw;
        float bevel = smoothstep(-16., 0., d);
        vec2 toMid = normalize(uPane.xy + uPane.zw * .5 - p + 1e-3);
        // under 8 px across a 16 px edge: more than that and the picture folds back over itself
        vec2 bent = p + toMid * bevel * bevel * 6.;
        bent.x = mix(bent.x, mid - lens * uRib * 3.2, busy * .92);
        vec3 clear_ = film(pick, (bent - uPane.xy) / uPane.zw, uPane.zw);
        clear_ *= 1. - .30 * busy * (1. - round_);
        float sheen = smoothstep(.34, .0, q.x * .75 + q.y * .55) * .11;
        clear_ += sheen;
        float rim = smoothstep(1.6, .2, abs(d + 1.1));
        clear_ += rim * mix(.16, .62, smoothstep(.55, 0., q.y)) + bevel * .06;
        float in_ = smoothstep(.7, -.7, d);
        // the pane stands off the ribs and shades them
        glass *= 1. - .55 * exp(-max(d, 0.) / 34.);
        gl_FragColor = vec4(mix(glass, clear_, in_), 1.);
      }`}),g=new o(new e(2,2),h);g.frustumCulled=!1,g.renderOrder=100,g.visible=!1;let _=0,v=.62;return{ready:Promise.all(s),object:g,set({step:e,cover:t,leave:n,pane:r}){_=e,m.uCover.value=t,m.uLeave.value=n,m.uPane.value.set(r.x,r.y,r.w,r.h),g.visible=t>.001&&n<.999},update(e){if(!g.visible)return;let t=Math.min(d.length-1,Math.floor(_)),n=Math.min(d.length-1,t+1);m.uK.value=_-t,m.tA.value=p(t),m.tB.value=p(n),m.uAspect.value.set(f(t),f(n));let{width:r,height:i}=c.view;m.uSize.value.set(r,i),m.uDpr.value=c.renderer.getPixelRatio(),m.uUpright.value=+!u(c.view),m.uRib.value=r<900?17:Math.max(22,r/58);let a=e.reduced?.62:.55+e.pointer.x*.42+Math.sin(e.time*.23)*.08;v+=(a-v)*Math.min(1,e.dt*3),m.uLight.value=v},dispose(){g.geometry.dispose(),h.dispose();for(let e of d)e.poster.dispose(),e.live.dispose()}}}export{c as createReeded};