import{e as o,h as s,i as n,j as r,ja as v,k as i,pb as l,sa as d}from"./c-PYTDX3FO.js";var p=`
varying vec3 vP; flat varying vec3 vEye; flat varying mat3 vM;
void main() {
  vP = position;
  vec4 mv = modelViewMatrix * vec4( position, 1.0 );
  vEye = ( inverse( modelViewMatrix ) * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
  vM = mat3( modelViewMatrix );
  gl_Position = projectionMatrix * mv;
}`,E=`
uniform vec3 emissive; uniform float emissiveIntensity, uTime; uniform vec4 uHaze;      // start, power, gain, forward
varying vec3 vP; flat varying vec3 vEye; flat varying mat3 vM;
const int STEPS = 7;
bool within( vec3 p ) { return -p.y > uHaze.x && -p.y < 1.0 && dot( p.xz, p.xz ) < p.y * p.y; }
void main() {
  if ( emissiveIntensity <= 0.0 ) discard;
  vec3 o = vEye, d = vP - vEye;
  bool inside = within( o );
  if ( gl_FrontFacing == inside ) discard;                 // from outside the near skin, from inside the far one
  float s0 = 1.0, s1 = 1.0;
  gl_FragDepth = inside ? 0.0 : gl_FragCoord.z;            // standing in it, it is in front of everything: people in the beam must not cut holes in it
  if ( inside ) s0 = 0.0;
  else {
    // Where does the line of sight leave again? The mesh is a polygon a hair outside the round cone, so the way in turns up
    // among the answers too: the way out is the nearest one with beam between here and there.
    float A = dot( d.xz, d.xz ) - d.y * d.y, B = dot( o.xz, d.xz ) - o.y * d.y, C = dot( o.xz, o.xz ) - o.y * o.y;
    float D = B * B - A * C, q = sqrt( max( D, 0.0 ) ), a = abs( A ) > 1e-7 ? A : 1e-7, y = abs( d.y ) > 1e-6 ? d.y : 1e-6;
    vec4 at = vec4( ( - B - q ) / a, ( - B + q ) / a, ( - 1.0 - o.y ) / y, ( - uHaze.x - o.y ) / y );
    if ( D <= 0.0 ) at.xy = vec2( 0.0 );
    s1 = 1e5;
    for ( int i = 0; i < 4; i ++ ) if ( at[ i ] > 1.0 && at[ i ] < s1 && within( o + d * ( 1.0 + at[ i ] ) * .5 ) ) s1 = at[ i ];
    if ( s1 > 9e4 ) discard;
  }
  float seg = ( s1 - s0 ) / float( STEPS );
  float jitter = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) );
  float sum = 0.0;
  for ( int i = 0; i < STEPS; i ++ ) {
    vec3 p = o + d * ( s0 + seg * ( float( i ) + jitter ) );
    float t = max( -p.y, uHaze.x ), r2 = dot( p.xz, p.xz ) / ( t * t );
    float e = max( 0.0, 1.0 - r2 );
    vec3 w = p * vec3( 4.0, 7.0, 4.0 );
    float dust = .82 + .18 * sin( w.x + uTime * .11 + 1.7 * sin( w.y + uTime * .07 ) ) * sin( w.z * 1.3 - uTime * .09 + w.y * .7 );
    sum += e * e * dust * pow( t, -uHaze.y ) * smoothstep( 1.0, .72, t );
  }
  vec3 axis = vM * vec3( 0.0, -1.0, 0.0 ), sight = vM * d;
  float thick = length( sight ) * seg / length( vM[ 0 ] );  // in beam widths, so that size does not matter
  float g = uHaze.w, c = -dot( normalize( axis ), normalize( sight ) );
  float phase = ( 1.0 - g * g ) / pow( 1.0 + g * g - 2.0 * g * c, 1.5 );
  gl_FragColor = vec4( emissive * emissiveIntensity * uHaze.z * phase * sum * thick * ( inside ? .5 : 1.0 ), 0.0 );
}`;function T(m,f,a){let{start:c=.03,power:u=1.5,gain:y=.05,forward:g=.45}=a.haze,e={emissive:{value:new d(a.emissive??"#ffffff")},emissiveIntensity:{value:1},uTime:{get value(){return m.time}},uHaze:{value:new v(c,u,y,g)}},t=new l({name:f,uniforms:e,vertexShader:p,fragmentShader:E,transparent:!0,depthWrite:!1,side:o,forceSinglePass:!0,blending:s,blendEquation:n,blendSrc:i,blendDst:i,blendSrcAlpha:r,blendDstAlpha:i});return t.emissive=e.emissive.value,Object.defineProperty(t,"emissiveIntensity",{get:()=>e.emissiveIntensity.value,set:h=>{e.emissiveIntensity.value=h}}),t}export{T as a};
