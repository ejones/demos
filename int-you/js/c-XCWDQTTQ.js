import{Ob as c,Q as m,fa as g,ja as f,sa as d}from"./c-PYTDX3FO.js";var v=`
#ifdef PUPPET_OLDER
  uniform float uOlder;
  uniform sampler2D olderMap, olderNormal, olderRough;
#endif
#ifdef PUPPET
  uniform vec3 uTint;
  uniform float uWarmth, uCard, uBlood;
  #ifdef PUPPET_HAND
    #ifdef USE_ENVMAP
      #define HAND_ROUND getIBLIrradiance( - geometryNormal )
    #else
      #define HAND_ROUND vec3( 0.0 )
    #endif
    uniform float uFill, uLift; vec3 handLost = vec3( 0.0 );
  #endif
  uniform vec4 uGlow, uGlowAt;
  #ifdef PUPPET_CROWD
    varying vec3 vTint;
  #endif
  float puppetSkin = 0.0, puppetWool = 0.0;
  vec3 diffuseSheen = vec3( 0.0 );
  vec3 puppetBleed = vec3( 0.0 ), puppetSheen = vec3( 0.0 );
  #ifdef PUPPET_HAIR
    // Kajiya's band: strands run down from the crown, so the light lies across them.
    float puppetStrand = 0.0;
    float puppetBand( const in vec3 l, const in vec3 n, const in vec3 v, const in float shift, const in float tight ) {
      vec3 up = normalize( viewMatrix[ 1 ].xyz );
      vec3 t = normalize( up - n * dot( up, n ) + n * ( shift + puppetStrand ) );
      float th = dot( t, normalize( l + v ) );
      return pow( max( 1.0 - th * th, 0.0 ), tight );
    }
  #endif
  void puppetLight( const in vec3 l, const in vec3 n, const in vec3 v, const in vec3 color, const in float lit ) {
    #ifdef PUPPET_HAIR
      float at = saturate( dot( n, l ) * .8 + .2 );
      puppetSheen += color * lit * at * ( vec3( .030 ) * puppetBand( l, n, v, .10, 60.0 ) + .16 * diffuseSheen * puppetBand( l, n, v, -.08, 14.0 ) );
    #endif
    if ( puppetSkin < .01 ) return;
    float d = dot( n, l );
    vec3 w = vec3( .27, .17, .12 );
    vec3 soft = saturate( ( d + w ) / ( ( 1.0 + w ) * ( 1.0 + w ) ) ) - saturate( d );
    float through = pow( saturate( dot( v, - l ) ), 4.0 ) * saturate( .35 - d * .5 ) * .30;
    puppetBleed += .55 * color * ( max( soft, vec3( 0.0 ) ) * mix( .35, 1.0, lit ) + soft * step( soft, vec3( 0.0 ) ) * .6 + through * vec3( 1.0, .35, .20 ) * mix( .5, 1.0, lit ) ) * puppetSkin;
  }
#endif
`,x=`
#include <metalnessmap_fragment>
#ifdef PUPPET
  #ifdef USE_METALNESSMAP
    float puppetMask = texelMetalness.b;
    float puppetTint = smoothstep( .72, .92, puppetMask );
    puppetSkin = ( 1.0 - smoothstep( .18, .34, abs( puppetMask - .5 ) ) ) * uWarmth;
    puppetWool = smoothstep( .84, .92, roughnessFactor );
    #ifdef PUPPET_CROWD
      diffuseColor.rgb *= mix( vec3( 1.0 ), vTint, puppetTint );
    #else
      diffuseColor.rgb *= mix( vec3( 1.0 ), uTint, puppetTint );
    #endif
    #ifdef PUPPET_HAIR
      puppetWool = 0.0; diffuseSheen = diffuseColor.rgb; puppetStrand = ( texelMetalness.g - .5 ) * .5 + ( dot( diffuseColor.rgb, vec3( 5.0 ) ) - .35 ) * .22;
    #endif
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ) ) * vec3( 1.06, 1.0, .94 ), .2 * puppetSkin );
  #endif
#endif
`,y=`
#include <lights_fragment_end>
#ifdef PUPPET
  {
    float rim = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 3.0 );
    vec3 all = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    reflectedLight.indirectDiffuse += all * rim * ( puppetWool * .85 + puppetSkin * .10 );
    // A card held up beside the lens: faces are never quite left to the room.
    reflectedLight.indirectDiffuse *= 1.0 + uCard * saturate( dot( geometryNormal, geometryViewDir ) );
    #ifdef PUPPET_HAIR
      reflectedLight.directSpecular += puppetSheen;
      vec3 over = normalize( viewMatrix[ 1 ].xyz * .75 + geometryViewDir * .6 );
      reflectedLight.indirectSpecular += all * ( .20 * puppetBand( over, geometryNormal, geometryViewDir, .02, 22.0 ) ) * 1.0;
    #endif
    if ( uGlow.a > 0.0 ) {              // a screen, about so big, where nobody can see one
      vec3 to = ( viewMatrix * vec4( uGlowAt.xyz, 1.0 ) ).xyz - geometryPosition; float r2 = dot( to, to ) / ( uGlowAt.w * uGlowAt.w ); to = normalize( to );
      reflectedLight.directDiffuse += diffuseColor.rgb * uGlow.rgb * uGlow.a * saturate( dot( geometryNormal, to ) * .8 + .2 ) / ( .25 + r2 * r2 );
      reflectedLight.directSpecular += uGlow.rgb * uGlow.a * .035 * puppetSkin * pow( saturate( dot( geometryNormal, normalize( to + geometryViewDir ) ) ), 24.0 ) / ( .25 + r2 );
    }
    #ifdef PUPPET_HAND
      // They are his whatever stands in the light: some of what the shadow took comes back off the thing they are on, cooler,
      // as far as the room can be believed to have it; and the back of a hand is never darker than a part of what falls round it.
      // uLift: what a big pale thing right behind them throws back, in times what there is in the air (hands.push).
      vec3 came = handLost + PI * reflectedLight.directDiffuse / max( diffuseColor.rgb, vec3( .02 ) );
      vec3 round_ = max( irradiance, .55 * HAND_ROUND );
      vec3 have = irradiance + PI * reflectedLight.directDiffuse / max( diffuseColor.rgb, vec3( .02 ) );
      float air = luminance( round_ ), want = max( max( .55, uLift ) * air, min( uFill * luminance( came ), 2.2 * air ) ), k = saturate( 1.0 - luminance( have ) / max( want, 1e-4 ) );
      reflectedLight.indirectDiffuse += BRDF_Lambert( diffuseColor.rgb ) * vec3( .90, 1.0, 1.14 ) * want * k;
    #endif
    reflectedLight.directDiffuse += puppetBleed * BRDF_Lambert( diffuseColor.rgb );
    // skin: blood shows in the shade
    float level = dot( all, vec3( .333 ) );
    reflectedLight.indirectDiffuse *= mix( vec3( 1.0 ), vec3( 1.10, .97, .92 ), puppetSkin * .7 * uBlood );
  }
#endif
`;function _(e){return(e?c.lights_fragment_begin.replace("directLight.color *= shade * keyStill;","handLost += directLight.color * ( 1.0 - shade * keyStill * saturate( dot( geometryNormal, directLight.direction ) ) ); directLight.color *= shade * keyStill;"):c.lights_fragment_begin).replace(/RE_Direct\( directLight, geometryPosition/g,`
		#ifdef PUPPET
			puppetLight( directLight.direction, geometryNormal, geometryViewDir, directLight.color, 1.0 );
		#endif
		RE_Direct( directLight, geometryPosition`)}var p=(e,t,o)=>c[e].replace(new RegExp(`texture2D\\( ${t}, (\\w+) \\)`,"g"),`mix( texture2D( ${t}, $1 ), texture2D( ${o}, $1 ), uOlder )`);function I(e,{tint:t=null,crowd:o=!1,hair:a=!1,clear:n=0,hand:s=0}={}){if(e.userData.puppet)return e;let r=e.userData.puppet={uTint:{value:new d(1,1,1)},uWarmth:{value:1},uCard:{value:.55},uBlood:{value:1},uGlow:{value:new f(0,0,0,0)},uGlowAt:{value:new f(0,0,0,1)}};t&&r.uTint.value.set(t),n&&(r.uClear={value:n}),s&&(r.uFill={value:s},r.uLift={value:0},r.uBlood.value=.25);let l=e.userData.older;return l&&(Object.assign(r,{uOlder:{value:0},olderMap:{value:l.map},olderNormal:{value:l.normalMap},olderRough:{value:l.roughnessMap}}),r.setOlder=i=>{r.uOlder.value=i}),e.metalness=0,e.defines={...e.defines,PUPPET:"",...l?{PUPPET_OLDER:""}:{},...o?{PUPPET_CROWD:""}:{},...a?{PUPPET_HAIR:""}:{},...s?{PUPPET_HAND:""}:{}},r.hair=a,e.onBeforeCompile=i=>{for(let u in r)r[u]?.value!==void 0&&(i.uniforms[u]=r[u]);i.fragmentShader=i.fragmentShader.replace("#include <lights_physical_pars_fragment>",`#include <lights_physical_pars_fragment>
${v}`).replace("#include <metalnessmap_fragment>",x).replace("#include <lights_fragment_begin>",_(s)).replace("#include <lights_fragment_end>",y),n&&(i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
uniform float uClear;`).replace("#include <shadowmap_vertex>",`
#if defined( USE_SHADOWMAP ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 clearHome = worldPosition; worldPosition.xyz += normalize( transformNormalByInverseViewMatrix( transformedNormal, viewMatrix ) ) * uClear;
#endif
#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) || NUM_SPOT_LIGHT_COORDS > 0
  worldPosition = clearHome;
#endif`)),l&&(i.fragmentShader=i.fragmentShader.replace("#include <map_fragment>",p("map_fragment","map","olderMap")).replace("#include <roughnessmap_fragment>",p("roughnessmap_fragment","roughnessMap","olderRough")).replace("#include <normal_fragment_maps>",p("normal_fragment_maps","normalMap","olderNormal"))),o&&(i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 aTint; varying vec3 vTint;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vTint = aTint;`))},e.customProgramCacheKey=()=>o?"puppet-crowd":n?"puppet-clear":a?"puppet-hair":(l?"puppet-older":"puppet")+(s?"-hand":""),e}var w=`
uniform vec4 uIris;                    // edge of the iris, edge of the pupil (degrees round the ball), how much of the pupil is open, seed
uniform vec3 uIrisA, uIrisB, uIrisC;   // body, inner ring, rim
float eyeHash( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float eyeBell( float x ) { return exp( - x * x ); }
float eyeNoise( vec3 p ) {
  p += 64.0; vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( eyeHash( i ), eyeHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( eyeHash( i + vec3( 0, 1, 0 ) ), eyeHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( eyeHash( i + vec3( 0, 0, 1 ) ), eyeHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( eyeHash( i + vec3( 0, 1, 1 ) ), eyeHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
`,P=`
#include <map_fragment>
{
  vec2 q = ( vMapUv - .5 ) * 200.0;
  float a = length( q ), aa = max( fwidth( a ), .02 );
  vec2 d = q / max( a, .001 );
  float edge = uIris.y * ( 1.0 + .020 * ( eyeNoise( vec3( d * 5.0, uIris.w ) ) - .5 ) );
  if ( uIris.z > 0.0 && a < edge * uIris.z ) discard;
  float t = a / uIris.x, k = saturate( ( a - edge ) / ( uIris.x - edge ) );       // the fibres are fixed at both ends and stretch
  // fibres, from bundles down to threads, each a little out of true
  vec2 e = d; e += vec2( - d.y, d.x ) * ( eyeNoise( vec3( d * 4.0, k * 2.6 + uIris.w ) ) - .5 ) * .16;
  float near = smoothstep( .9, .12, aa );
  float f1 = 1.0 - abs( eyeNoise( vec3( e * 9.0, k * 1.3 + uIris.w ) ) * 2.0 - 1.0 );
  float f2 = 1.0 - abs( eyeNoise( vec3( e * 24.0, k * 1.0 + 5.0 ) ) * 2.0 - 1.0 );
  float f3 = 1.0 - abs( eyeNoise( vec3( e * 62.0, k * 1.6 + 9.0 ) ) * 2.0 - 1.0 );
  float fib = f1 * f1 * .42 + f2 * f2 * .36 + mix( .3, f3 * f3, near ) * .30;
  vec3 c = uIrisA * ( .42 + 1.25 * fib );
  // pits, where the light goes in and does not come out
  float pit = smoothstep( .60, .80, eyeNoise( vec3( e * 6.5, k * 3.4 + 2.0 + uIris.w ) ) ) * smoothstep( .18, .34, k ) * smoothstep( .88, .62, k );
  c *= 1.0 - .55 * pit;
  // the ruff: a ragged ring a third of the way out, another colour inside it
  float ring = .30 + .16 * ( eyeNoise( vec3( e * 7.0, 3.0 + uIris.w ) ) - .5 ) + .05 * ( f2 - .5 );
  c = mix( c, uIrisB * ( .45 + 1.1 * fib ), .85 * smoothstep( ring + .16, ring - .05, k ) );
  c *= 1.0 + .45 * eyeBell( ( k - ring ) / .045 ) * f1;
  // folds from opening and closing for forty years
  c *= 1.0 - .13 * ( eyeBell( ( k - .70 ) / .018 ) + eyeBell( ( k - .81 ) / .016 ) ) * eyeNoise( vec3( d * 3.0, 8.0 ) );
  c = mix( c, uIrisC * ( .6 + .5 * fib ), smoothstep( .78, .985, t + .05 * ( f1 - .5 ) ) );
  c *= mix( .74, 1.24, smoothstep( - .9, .9, q.y / uIris.x ) );                   // light pools at the bottom of the bowl
  c *= 1.0 - .5 * smoothstep( .05, .0, k );
  c = mix( vec3( .0016, .0013, .0012 ), c, smoothstep( edge - aa * .8 - .10, edge + aa * .8 + .25, a ) );
  c *= 1.0 - .55 * smoothstep( uIris.x * .30, uIris.x * 1.02, - q.y );            // and the lid's shadow at the top
  diffuseColor.rgb = mix( diffuseColor.rgb, c, smoothstep( uIris.x + max( aa, 1.5 ), uIris.x - max( aa, .9 ), a ) );
}
`,h=e=>{let t=new d().setRGB(e[0],e[1],e[2],m);return new g(t.r,t.g,t.b)};function L(e,t={}){let o=e.userData.eye={uIris:{value:new f(t.deg??28,t.pupil??11.5,0,1.7)},uIrisA:{value:h(t.colour??[.3,.19,.1])},uIrisB:{value:h(t.inner??[.5,.33,.16])},uIrisC:{value:h(t.rim??[.1,.06,.035])}};return e.roughness=.3,e.metalness=0,e.onBeforeCompile=a=>{Object.assign(a.uniforms,o),a.fragmentShader=a.fragmentShader.replace("#include <map_pars_fragment>",`#include <map_pars_fragment>
`+w).replace("#include <map_fragment>",P)},e.customProgramCacheKey=()=>"puppet-eye",e}function C(e,t=.8,o=0){if(e.defines={...e.defines,GLASS:""},e.transparent=!0,e.depthWrite=!1,e.opacity=.05,e.roughness=.04,e.envMapIntensity=t,!o)return e;let a=e.userData.catch={uCatch:{value:o}};return e.onBeforeCompile=n=>{Object.assign(n.uniforms,a),n.fragmentShader=n.fragmentShader.replace("#include <lights_physical_pars_fragment>",`#include <lights_physical_pars_fragment>
uniform float uCatch;
float pane( vec3 r, vec3 c, vec2 half_ ) {
  float z = dot( r, c ); if ( z < .2 ) return 0.0;
  vec3 x = normalize( cross( vec3( 0.0, 1.0, 0.0 ), c ) ), y = cross( c, x );
  vec2 p = vec2( dot( r, x ), dot( r, y ) ) / z, q = abs( p ), s = fwidth( p ) + .035;
  vec2 e = smoothstep( half_ + s, half_ - s, q );
  vec2 bar = smoothstep( vec2( .012 ), vec2( .012 ) + s * .8, abs( p - vec2( 0.0, half_.y * .1 ) ) );
  return e.x * e.y * mix( 1.0, bar.x * bar.y, smoothstep( .10, .02, max( s.x, s.y ) - .035 ) );
}`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
{
  vec3 r = reflect( - geometryViewDir, geometryNormal );
  float lit = pane( r, normalize( vec3( - .34, .46, .82 ) ), vec2( .17, .23 ) ) + .10 * pane( r, normalize( vec3( .42, - .40, .81 ) ), vec2( .26, .12 ) );
  vec3 room = irradiance * .3183; room *= 1.0 / ( 1.0 + 5.0 * max( room.r, max( room.g, room.b ) ) );     // a bright room does not make it a brighter window
  reflectedLight.directSpecular += ( room + .0015 ) * lit * uCatch;
  float near = mix( .06, 1.0, smoothstep( .005, .03, length( vViewPosition ) ) );      // with your nose on the glass you see in
  reflectedLight.directSpecular *= near; reflectedLight.indirectSpecular *= near;
}`)},e.customProgramCacheKey=()=>"puppet-cornea",e}export{I as a,L as b,C as c};
