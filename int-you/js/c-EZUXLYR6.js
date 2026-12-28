import{a as Re}from"./c-IW6XE6CF.js";import{b as Y}from"./c-5YLH6RSL.js";import{A as X,D as he,E as L,H as j,J as V,Ma as xe,Nb as we,Ob as R,P as W,Q as U,ba as de,c as ue,e as re,fa as b,ia as q,ja as F,na as pe,oa as me,qa as ge,rb as be,s as _,sa as Ee,t as G,u as $,wa as ae,y as H}from"./c-O25UYY3Z.js";import{b as v}from"./c-6ERLIQWJ.js";var ie=10,A=(i,e,r)=>{if(!R[i].includes(e))throw new Error(`shading: ${i} has changed; cannot patch`);R[i]=R[i].replace(e,r)};R.lightmap_pars_fragment+=`
#ifdef BAKED
  uniform sampler2D uLmB;
  uniform vec3 uLmK;                // scale A, scale B, mix
  uniform vec3 uTint;               // dim * colour, applied to everything the set gives off
  uniform vec4 uLive;               // key on, live lights, fallback, wetness
  uniform vec4 uKeyed;              // rgb: what the key lamp gives, against the bake. w: 1 when uLmB is this room without that lamp
  uniform mat4 uSetInv;
  uniform vec4 uPool, uPoolFar;     // set.pool(): where the light has drawn in to, and how far; what is left beyond, and how softly it ends
  uniform vec3 uBoxMin, uBoxMax, uEnvPos;
  uniform vec4 uOcc[ ${ie} ];
  uniform int uOccN;
#endif
`;for(let i of["uv_pars_vertex","uv_pars_fragment"])A(i,"varying vec2 vLightMapUv","centroid varying vec2 vLightMapUv");R.batching_pars_vertex+=`
#ifdef NODE_ID
 attribute float aNode;
#endif`;A("batching_vertex","getIndirectIndex( gl_DrawID )",`
#ifdef NODE_ID
 aNode
#else
 getIndirectIndex( gl_DrawID )
#endif
`);A("lights_fragment_begin","IncidentLight directLight;",`
IncidentLight directLight;
float shade = 1.0; float keyStill = 1.0; bool isKey = false; vec3 keyLoss = vec3( 0.0 ); float keyGone = 0.0; vec3 keyDiffuse = vec3( 0.0 );
`);A("lights_fragment_begin",`directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );`,`
		shade = ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, abs( spotLightShadow.shadowRadius ), vSpotLightCoord[ i ] ) : 1.0;
		if ( spotLightShadow.shadowRadius < 0.0 ) { keyStill = shade; isKey = true; directLight.color = vec3( 0.0 ); }
		else {
			#ifdef BAKED
				if ( isKey ) {
					directLight.color *= uLive.x;
					vec3 e = saturate( dot( nonPerturbedNormal, directLight.direction ) ) * directLight.color * keyStill;
					keyLoss += e * ( 1.0 - shade );
					keyGone = max( keyGone, uLive.x * keyStill * ( 1.0 - shade ) * smoothstep( .0, .12, dot( nonPerturbedNormal, directLight.direction ) ) );
					keyDiffuse = reflectedLight.directDiffuse;
				}
			#endif
			directLight.color *= shade * keyStill;
		}
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			if ( spotLightShadow.shadowRadius >= 0.0 ) {
				#ifdef BAKED
					if ( isKey ) reflectedLight.directDiffuse = keyDiffuse;
				#endif
				keyStill = 1.0; isKey = false;
			}
		#endif`);A("lights_fragment_begin","#if NUM_LIGHT_PROBE_GRIDS > 0","#if NUM_LIGHT_PROBE_GRIDS > 0 && ! defined( BAKED )");A("lights_fragment_maps","vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;",`
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		#ifdef BAKED
			lightMapIrradiance *= uLmK.x;
			if ( uKeyed.w > 0.0 ) {      // somebody stands in the lamp: what is left is not a difference of two large numbers but a picture of its own
				vec3 rest = texture2D( uLmB, vLightMapUv ).rgb * uLmK.y;
				lightMapIrradiance = rest + max( lightMapIrradiance - rest, vec3( 0.0 ) ) * uKeyed.rgb * ( 1.0 - .93 * keyGone );
			}
			if ( uLmK.z > 0.0 ) lightMapIrradiance = mix( lightMapIrradiance, texture2D( uLmB, vLightMapUv ).rgb * uLmK.y, uLmK.z );
			vec3 bakedPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
			vec3 bakedN = transformNormalByInverseViewMatrix( nonPerturbedNormal, viewMatrix );
			if ( uLive.z > 0.0 ) lightMapIrradiance *= .55 + .45 * dot( mat3( uSetInv ) * bakedN, vec3( .28, .8, .53 ) );
			// Bumps smaller than a lightmap texel still catch the light: lean on the captured surroundings for direction.
			#ifdef ENVMAP_TYPE_PMREM
				float bent = luminance( textureLod( envMap, mat3( uSetInv ) * transformNormalByInverseViewMatrix( geometryNormal, viewMatrix ), ENVMAP_MAX_LOD - 1.0 ).rgb ) + .02;
				float flat_ = luminance( textureLod( envMap, mat3( uSetInv ) * bakedN, ENVMAP_MAX_LOD - 1.0 ).rgb ) + .02;
				lightMapIrradiance *= clamp( bent / flat_, .55, 1.6 );
			#endif
			lightMapIrradiance *= uTint;
			if ( uPool.w > 0.0 ) lightMapIrradiance *= mix( vec3( 1.0 ), uPoolFar.rgb, smoothstep( uPool.w, uPool.w + uPoolFar.w, length( ( uSetInv * vec4( bakedPos, 1.0 ) ).xyz - uPool.xyz ) ) );
			if ( uKeyed.w == 0.0 ) lightMapIrradiance *= 1.0 - min( keyLoss * uTint / max( lightMapIrradiance, vec3( 1e-4 ) ), vec3( .88 ) );
			float touch = 1.0;
			for ( int i = 0; i < ${ie}; i ++ ) {
				if ( i >= uOccN ) break;
				vec3 d = uOcc[ i ].xyz - bakedPos;
				float l2 = dot( d, d ), r2 = uOcc[ i ].w * uOcc[ i ].w;
				if ( l2 > r2 * 60.0 ) continue;
				touch *= 1.0 - .8 * saturate( dot( bakedN, d ) / sqrt( l2 ) * .8 + .2 ) * min( 1.0, r2 / l2 );
			}
			lightMapIrradiance *= touch;
			reflectedLight.directDiffuse *= uLive.y;
		#endif`);A("lights_fragment_maps","irradiance += getIBLIrradiance( geometryNormal );",`
			#ifndef BAKED
				#if NUM_LIGHT_PROBE_GRIDS > 0
					vec3 centre = getIBLIrradiance( geometryNormal );
					probeRatio = clamp( ( luminance( irradiance ) + .002 ) / ( luminance( centre ) + .002 ), 0.0, 3.0 );
					if ( probeGrid < 0 ) { irradiance += centre; probeRatio = 1.0; }
				#else
					irradiance += getIBLIrradiance( geometryNormal );
				#endif
			#endif`);R.lights_fragment_maps=`float probeRatio = 1.0;
`+R.lights_fragment_maps.replace("radiance += iblRadiance;",`
	#if defined( BAKED ) && defined( ENVMAP_TYPE_PMREM )
		float here = luminance( lightMapIrradiance );
		float there = luminance( PI * textureLod( envMap, mat3( uSetInv ) * bakedN, ENVMAP_MAX_LOD ).rgb * uTint );
		float held = clamp( here / max( there, 1e-3 ), 0.0, 1.8 );
		iblRadiance *= uTint * mix( mix( 1.0, held, .55 ), held, material.roughness );
	#else
		iblRadiance *= probeRatio;
	#endif
	radiance += iblRadiance;`);A("envmap_physical_pars_fragment",`reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );`,`
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			#ifdef BAKED
				vec3 p = ( uSetInv * vec4( ( ( vec4( - vViewPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz, 1.0 ) ).xyz;
				vec3 d = normalize( mat3( uSetInv ) * reflectVec );
				vec3 far_ = max( ( uBoxMax - p ) / d, ( uBoxMin - p ) / d );
				reflectVec = normalize( p + d * max( .05, min( far_.x, min( far_.y, far_.z ) ) ) - uEnvPos );
				vec4 envMapColor = textureLod( envMap, reflectVec, roughnessToMip( roughness ) );
			#else
				vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			#endif`);R.roughnessmap_pars_fragment+=`
#ifdef ROUGH_RANGE
 uniform vec3 uRough;
#endif`;R.roughnessmap_fragment+=`
#ifdef ROUGH_RANGE
 #ifdef USE_ROUGHNESSMAP
 roughnessFactor = mix( uRough.x, uRough.y, mix( texelRoughness.r, texelRoughness.g, uRough.z ) );
 #endif
#endif`;R.opaque_fragment=`#ifdef GLASS
 outgoingLight = totalDiffuse + totalEmissiveRadiance + totalSpecular / max( diffuseColor.a, .02 );
#endif

#ifdef STANDARD
{ // Light raking over something that turns away within a pixel or two, a moustache far off or the outline of a hood: one sample in
  // four is a hundred times brighter than the wall behind it, and the edge crackles. Hold those down, before the samples are mixed;
  // what is broad may burn, or the glow around it goes too.
  float bend = length( fwidth( nonPerturbedNormal ) ), facing = abs( dot( nonPerturbedNormal, geometryViewDir ) );
  float turn = max( smoothstep( .06, .40, bend ), .9 * smoothstep( .10, .50, fwidth( facing ) / max( facing, .02 ) ) );
  vec3 matt = min( totalDiffuse, outgoingLight ), shine = max( outgoingLight - totalEmissiveRadiance - matt, 0.0 );
  matt *= min( 1.0, 40.0 * pow( .25 / 40.0, turn ) / max( max( matt.r, max( matt.g, matt.b ) ), 1e-4 ) );
  shine *= min( 1.0, 40.0 * pow( .1 / 40.0, turn ) / max( max( shine.r, max( shine.g, shine.b ) ), 1e-4 ) );
  outgoingLight = totalEmissiveRadiance + matt + shine;
}
#endif
`+R.opaque_fragment;var Ue={uOcc:{value:Array.from({length:ie},()=>new F(0,-1e4,0,.01))},uOccN:{value:0}},Fe=()=>({uLmB:{value:null},uLmK:{value:new b(1,1,0)},uTint:{value:new b(1,1,1)},uLive:{value:new F(1,0,0,0)},uKeyed:{value:new F(1,1,1,0)},uSetInv:{value:new me},uPool:{value:new F(0,0,0,0)},uPoolFar:{value:new F(1,1,1,1)},uBoxMin:{value:new b(-5,0,-5)},uBoxMax:{value:new b(5,3,5)},uEnvPos:{value:new b(0,1.5,0)},...Ue});var Ce=`#version 300 es
void main() { gl_Position = vec4( vec2( gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1 ), 0, 1 ); }`,Te=`#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D tex; uniform int level; uniform bool srgb;
out uvec4 block;
uvec4 bits;
void put( inout int at, in uint v, in int n ) {                    // n bits of v, lowest first
  int w = at >> 5, s = at & 31;
  bits[ w ] |= v << s;
  if ( s + n > 32 ) bits[ w + 1 ] |= v >> ( 32 - s );
  at += n;
}
vec4 texel( int i ) {
  ivec2 size = textureSize( tex, level ), p = min( ivec2( gl_FragCoord.xy ) * 4 + ivec2( i & 3, i >> 2 ), size - 1 );
  vec4 c = texelFetch( tex, p, level );
  if ( srgb ) c.rgb = mix( c.rgb * 12.92, 1.055 * pow( max( c.rgb, 1e-6 ), vec3( 1.0 / 2.4 ) ) - .055, step( .0031308, c.rgb ) );
  return c * 255.0;
}
`,Oe=Te+`
vec4 x[ 16 ];
int place( float t ) { return clamp( int( t * 15.0 + .5 ), 0, 15 ); }
float weight( int i ) { return floor( float( i ) * 64.0 / 15.0 + .5 ) / 64.0; }
uvec4 ends( vec4 e, out uint p ) {                                 // seven bits each, and a last one that all four share
  vec4 a = clamp( floor( e * .5 + .5 ), 0.0, 127.0 ), b = clamp( floor( ( e - 1.0 ) * .5 + .5 ), 0.0, 127.0 ), da = a * 2.0 - e, db = b * 2.0 + 1.0 - e;
  p = dot( da, da ) <= dot( db, db ) ? 0u : 1u;
  return uvec4( p == 0u ? a : b );
}
void main() {
  vec4 mid = vec4( 0 ); for ( int i = 0; i < 16; i ++ ) { x[ i ] = texel( i ); mid += x[ i ]; } mid /= 16.0;
  mat4 spread = mat4( 0.0 ); vec4 lo = x[ 0 ], hi = x[ 0 ];
  for ( int i = 0; i < 16; i ++ ) { vec4 d = x[ i ] - mid; spread += outerProduct( d, d ); lo = min( lo, x[ i ] ); hi = max( hi, x[ i ] ); }
  vec4 axis = hi - lo; float best = -1.0;                           // the way the colours lie: start from the channel that varies most
  for ( int k = 0; k < 4; k ++ ) if ( spread[ k ][ k ] > best ) { best = spread[ k ][ k ]; axis = spread[ k ]; }
  for ( int k = 0; k < 6; k ++ ) { axis = spread * axis; axis /= max( max( max( abs( axis.x ), abs( axis.y ) ), max( abs( axis.z ), abs( axis.w ) ) ), 1e-6 ); }
  float l = length( axis ); axis = l > 1e-4 ? axis / l : vec4( 0 );
  float t0 = 1e9, t1 = -1e9;
  for ( int i = 0; i < 16; i ++ ) { float t = dot( x[ i ] - mid, axis ); t0 = min( t0, t ); t1 = max( t1, t ); }
  vec4 a = clamp( mid + axis * t0, 0.0, 255.0 ), b = clamp( mid + axis * t1, 0.0, 255.0 );
  for ( int k = 0; k < 2; k ++ ) {                                  // move the ends to where they serve everybody best
    vec4 d = b - a; float n = dot( d, d ); if ( n < 1.0 ) break;
    float aa = 0.0, ab = 0.0, bb = 0.0; vec4 xa = vec4( 0 ), xb = vec4( 0 );
    for ( int i = 0; i < 16; i ++ ) { float w = weight( place( dot( x[ i ] - a, d ) / n ) ), v = 1.0 - w; aa += v * v; ab += v * w; bb += w * w; xa += v * x[ i ]; xb += w * x[ i ]; }
    float q = aa * bb - ab * ab; if ( q < 1e-3 ) break;
    a = clamp( ( xa * bb - xb * ab ) / q, 0.0, 255.0 ); b = clamp( ( xb * aa - xa * ab ) / q, 0.0, 255.0 );
  }
  uint pa, pb; uvec4 ea = ends( a, pa ), eb = ends( b, pb );
  a = vec4( ea * 2u + pa ); b = vec4( eb * 2u + pb );
  vec4 d = b - a; float n = max( dot( d, d ), 1e-6 );
  int at16[ 16 ]; for ( int i = 0; i < 16; i ++ ) at16[ i ] = place( dot( x[ i ] - a, d ) / n );
  if ( at16[ 0 ] > 7 ) {                                            // the first place has only three bits: turn the line round
    uvec4 e = ea; ea = eb; eb = e; uint p = pa; pa = pb; pb = p;
    for ( int i = 0; i < 16; i ++ ) at16[ i ] = 15 - at16[ i ];
  }
  bits = uvec4( 0 ); int at = 0;
  put( at, 64u, 7 );
  for ( int k = 0; k < 4; k ++ ) { put( at, ea[ k ], 7 ); put( at, eb[ k ], 7 ); }
  put( at, pa, 1 ); put( at, pb, 1 );
  for ( int i = 0; i < 16; i ++ ) put( at, uint( at16[ i ] ), i == 0 ? 3 : 4 );
  block = bits;
}`,Ge=Te+`
void main() {
  vec2 x[ 16 ], lo = vec2( 255 ), hi = vec2( 0 );
  for ( int i = 0; i < 16; i ++ ) { x[ i ] = texel( i ).rg; lo = min( lo, x[ i ] ); hi = max( hi, x[ i ] ); }
  lo = floor( lo + .5 ); hi = floor( hi + .5 );
  bits = uvec4( 0 ); int at = 0;
  for ( int k = 0; k < 2; k ++ ) {
    put( at, uint( hi[ k ] ), 8 ); put( at, uint( lo[ k ] ), 8 );
    float n = max( hi[ k ] - lo[ k ], 1.0 );
    for ( int i = 0; i < 16; i ++ ) { int s = clamp( int( ( hi[ k ] - x[ i ][ k ] ) / n * 7.0 + .5 ), 0, 7 ); put( at, hi[ k ] == lo[ k ] || s == 0 ? 0u : s == 7 ? 1u : uint( s + 1 ), 3 ); }
  }
  block = bits;
}`,Ve=`#version 300 es
precision highp float; uniform sampler2D tex; out vec4 o; void main() { o = texelFetch( tex, ivec2( gl_FragCoord.xy ), 0 ); }`,Z=class{constructor(e,r){this.r=e,this.gl=e.getContext(),this.want=r,this.gl.canvas.addEventListener("webglcontextlost",()=>{this.made=null,this.ok=void 0})}get on(){return this.ok??=this._test()}_make(){if(this.made)return this.made;let{gl:e}=this,r=a=>{let o=e.createProgram();for(let[s,l]of[[e.VERTEX_SHADER,Ce],[e.FRAGMENT_SHADER,a]]){let n=e.createShader(s);e.shaderSource(n,l),e.compileShader(n),e.attachShader(o,n),e.deleteShader(n)}if(e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(o));return{p:o,tex:e.getUniformLocation(o,"tex"),level:e.getUniformLocation(o,"level"),srgb:e.getUniformLocation(o,"srgb")}};return this.made={colour:r(Oe),normal:r(Ge),look:r(Ve),vao:e.createVertexArray(),fb:e.createFramebuffer()}}_test(){let{gl:e}=this,r=e.getExtension("WEBGL_debug_renderer_info"),a=String(e.getParameter(r?r.UNMASKED_RENDERER_WEBGL:e.RENDERER));if(this.bptc=e.getExtension("EXT_texture_compression_bptc"),this.rgtc=e.getExtension("EXT_texture_compression_rgtc"),this.want==="0"||!this.bptc||!this.rgtc||this.want!=="1"&&/swiftshader|llvmpipe|software|basic render/i.test(a))return!1;try{let s=new Uint8Array(4096),l=new Uint8Array(1024*4);for(let n=0;n<32;n++)for(let t=0;t<32;t++)s.set([40+t*5,60+n*4,200-t*3-n,255],(n*32+t)*4);for(;e.getError()!==e.NO_ERROR;);for(let n of[!1,!0]){let t=this.pack({width:32,height:32,data:s},{two:n}),{look:h,vao:c,fb:f}=this._make(),p=e.createTexture();e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,p),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,32,32),e.bindFramebuffer(e.FRAMEBUFFER,f),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,p,0),e.bindTexture(e.TEXTURE_2D,t),e.useProgram(h.p),e.uniform1i(h.tex,0),e.bindVertexArray(c),this._plain(32,32),e.drawArrays(e.TRIANGLES,0,3),e.readPixels(0,0,32,32,e.RGBA,e.UNSIGNED_BYTE,l),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,null,0),e.deleteTexture(p),e.deleteTexture(t),this._back();let w=0;for(let m=0;m<s.length;m++)m%4<(n?2:3)&&(w=Math.max(w,Math.abs(s[m]-l[m])));let M=e.getError();if(w>14||M!==e.NO_ERROR)return console.info(`textures stay as they are (${n?"BC5":"BC7"}: off by ${w}, error ${M})`),!1}return!0}catch(o){return console.info("textures stay as they are:",o.message),this._back(),!1}}_back(){let{r:e}=this,{depth:r,stencil:a}=e.state.buffers;e.resetState(),e.capabilities.reversedDepthBuffer&&r.setReversed(!0),r.setClear(1),a.setClear(0),e.setClearColor(e.getClearColor(Ke),e.getClearAlpha())}_plain(e,r){let{gl:a}=this;for(let o of[a.BLEND,a.DEPTH_TEST,a.STENCIL_TEST,a.SCISSOR_TEST,a.CULL_FACE,a.POLYGON_OFFSET_FILL,a.RASTERIZER_DISCARD])a.disable(o);a.colorMask(!0,!0,!0,!0),a.viewport(0,0,e,r)}pack(e,{srgb:r=!1,two:a=!1,wrapS:o,wrapT:s,aniso:l=1,mips:n=!0}={}){let{gl:t}=this,h=e.width,c=e.height;if(h%4||c%4)return null;let{colour:f,normal:p,vao:w,fb:M}=this._make(),m=a?p:f,P=n?Math.floor(Math.log2(Math.max(h,c)))+1:1,N=a?this.rgtc.COMPRESSED_RED_GREEN_RGTC2_EXT:r?this.bptc.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:this.bptc.COMPRESSED_RGBA_BPTC_UNORM_EXT,I=t.createTexture(),C=t.createTexture(),x=t.createTexture(),T=t.createBuffer(),d=t.TEXTURE_2D;t.activeTexture(t.TEXTURE0),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL,t.NONE),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,null),t.bindTexture(d,I),t.texStorage2D(d,P,r?t.SRGB8_ALPHA8:t.RGBA8,h,c),e.data?t.texSubImage2D(d,0,0,0,h,c,t.RGBA,t.UNSIGNED_BYTE,e.data):t.texSubImage2D(d,0,0,0,t.RGBA,t.UNSIGNED_BYTE,e),P>1&&t.generateMipmap(d),t.texParameteri(d,t.TEXTURE_MIN_FILTER,t.NEAREST_MIPMAP_NEAREST),t.texParameteri(d,t.TEXTURE_MAG_FILTER,t.NEAREST),t.bindTexture(d,x),t.texStorage2D(d,P,N,h,c),t.texParameteri(d,t.TEXTURE_MIN_FILTER,P>1?t.LINEAR_MIPMAP_LINEAR:t.LINEAR),t.texParameteri(d,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(d,t.TEXTURE_WRAP_S,ve(t,o)),t.texParameteri(d,t.TEXTURE_WRAP_T,ve(t,s));let O=l>1&&t.getExtension("EXT_texture_filter_anisotropic");O&&t.texParameterf(d,O.TEXTURE_MAX_ANISOTROPY_EXT,l),t.bindTexture(d,C),t.texStorage2D(d,1,t.RGBA32UI,h/4,c/4),t.bindBuffer(t.PIXEL_PACK_BUFFER,T),t.bufferData(t.PIXEL_PACK_BUFFER,h*c,t.STREAM_COPY),t.bindFramebuffer(t.FRAMEBUFFER,M),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,d,C,0),t.useProgram(m.p),t.uniform1i(m.tex,0),t.uniform1i(m.srgb,r?1:0),t.bindVertexArray(w);for(let y=0;y<P;y++){let D=Math.max(1,h>>y),g=Math.max(1,c>>y),E=Math.ceil(D/4),S=Math.ceil(g/4),B=E*S*16;t.bindTexture(d,I),this._plain(E,S),t.uniform1i(m.level,y),t.drawArrays(t.TRIANGLES,0,3),t.bindBuffer(t.PIXEL_PACK_BUFFER,T),t.readPixels(0,0,E,S,t.RGBA_INTEGER,t.UNSIGNED_INT,0),t.bindBuffer(t.PIXEL_PACK_BUFFER,null),t.bindTexture(d,x),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,T),t.compressedTexSubImage2D(d,y,0,0,D,g,N,B,0),t.bindBuffer(t.PIXEL_UNPACK_BUFFER,null)}return t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,d,null,0),t.deleteTexture(I),t.deleteTexture(C),t.deleteBuffer(T),t.bindVertexArray(null),t.bindTexture(d,null),t.bindFramebuffer(t.FRAMEBUFFER,null),this._back(),x}},Ke=new Ee,ve=(i,e)=>e===_?i.REPEAT:e===$?i.MIRRORED_REPEAT:i.CLAMP_TO_EDGE;var K=new Map,ke=null;{let i=de.prototype,e=i.addEventListener,r=i.removeEventListener;i.addEventListener=function(a,o){e.call(this,a,o),a==="dispose"&&!K.has(this)&&K.set(this,ke)},i.removeEventListener=function(a,o){r.call(this,a,o),a==="dispose"&&K.delete(this)}}var k=new WeakMap,z=new Set,u={shrink:1,jobs:0,idle:[],late:[],track:null,pixels:null,squeeze:null,renderer:null};function se({name:i="",srgb:e=!1,repeat:r=!0,mips:a=!0,channel:o=0,aniso:s=1,format:l=L,quiet:n=!1,small:t=!0,pack:h=l!==j}={}){let c=new q,f={blob:null,quiet:n,small:t,pack:h,state:"asleep",job:null,version:0,tries:0};return c.name=i,c.flipY=!1,c.colorSpace=e?U:W,c.wrapS=c.wrapT=r?_:G,c.generateMipmaps=a,c.minFilter=a?X:H,c.channel=o,c.anisotropy=s,c.format=l,l!==L&&(c.unpackAlignment=1),k.set(c,f),Object.defineProperty(c,"version",{get(){return f.state==="asleep"&&f.blob&&!f.quiet&&f.tries<3&&(u.late.push(c.name),J(c)),f.version},set(p){f.version=p}}),c}function le(i,e){return k.get(i).blob=e,i}var _e=i=>{let e=k.get(i);return!e||e.state==="here"||e.state==="card"},Me={imageOrientation:"none",premultiplyAlpha:"none",colorSpaceConversion:"none"};async function ze(i){let e=await createImageBitmap(i.blob,Me);if(!i.small||u.shrink>=1||Math.max(e.width,e.height)<=256)return e;let r=await createImageBitmap(e,{...Me,resizeWidth:Math.max(1,e.width*u.shrink|0),resizeHeight:Math.max(1,e.height*u.shrink|0),resizeQuality:"high"});return e.close(),r}function J(i){let e=k.get(i);if(!e||!e.blob)return Promise.resolve(i);if(e.job)return e.job;if(e.state!=="asleep")return Promise.resolve(i);e.state="waking",u.jobs++;let r=e.job=ze(e).then(a=>e.job!==r?(a.close(),i):(e.job=null,e.state="here",z.add(i),$e(i,e,a)||(i.source.data=a,i.needsUpdate=!0,i.onUpdate=()=>{e.state="card",!u.pixels?.test(i.name)&&(i.source.data={width:a.width,height:a.height},a.close())}),i)).catch(a=>(e.job===r&&(e.job=null,e.state="asleep",e.tries++),console.warn(`picture ${i.name}: ${a.message}`),i)).finally(()=>{if(--u.jobs===0){let a=u.idle;u.idle=[];for(let o of a)o()}});return u.track?.(r),r}function $e(i,e,r){if(!e.pack||r.width<256||u.pixels?.test(i.name)||!u.squeeze?.on)return!1;let a=u.squeeze.pack(r,{srgb:i.colorSpace===U,two:i.format===V,wrapS:i.wrapS,wrapT:i.wrapT,aniso:i.anisotropy,mips:i.generateMipmaps});return a?(i.isExternalTexture=!0,i.sourceTexture=a,e.version=1,e.state="card",i.source.data={width:r.width,height:r.height},r.close(),!0):!1}function Pe(i,e=!1){i.isExternalTexture&&(e||u.renderer.getContext().deleteTexture(i.sourceTexture),u.renderer.properties.remove(i),i.isExternalTexture=!1,i.sourceTexture=null)}function ye(i){let e=k.get(i);!e||e.state==="asleep"||(i.onUpdate=null,i.dispose(),Pe(i),e.state!=="waking"&&i.source.data?.close?.(),i.source.data=null,e.version=0,e.state="asleep",e.job=null,z.delete(i))}var Xe=i=>[i.geometry,i,i.customDepthMaterial,...[i.material].flat()];function Se(i,e=new Set){if(!i)return e;for(let r in i){let a=i[r];a&&a.isTexture&&e.add(a)}for(let r of[i.uniforms,i.userData?.uniforms,i.userData?.puppet])if(r)for(let a in r){let o=r[a]&&typeof r[a]=="object"&&"value"in r[a]?r[a].value:null;if(o?.isTexture)e.add(o);else if(Array.isArray(o))for(let s of o)s?.isTexture&&e.add(s)}return e}var ne=i=>function(r){if(r){if(r.isObject3D)return r.traverse(a=>{if(a.geometry)for(let o of Xe(a))o&&!i.has(o)&&(i.add(o),o.isMaterial&&Se(o,i));a.skeleton&&i.add(a.skeleton.boneTexture)});i.has(r)||(i.add(r),r.isMaterial&&Se(r,i),r.isRenderTarget&&(i.add(r.texture),i.add(r.depthTexture)))}},Le=class{constructor(e){this.g=e,this.askers=[],this.twins=new Map,this.old=[],this.mending=null,u.track=a=>e.track?.(a),u.renderer=e.renderer,u.squeeze=new Z(e.renderer,e.params?.bc);let r=e.canvas;r.addEventListener("webglcontextlost",()=>{this.lost=[...z];for(let a of this.lost){let o=k.get(a);o.state==="card"&&!a.source.data?.close&&(Pe(a,!0),o.state="asleep",o.version=0,z.delete(a))}}),r.addEventListener("webglcontextrestored",()=>{let a=this.mending=Promise.all((this.lost??[]).map(J)).then(()=>{this.mending===a&&(this.mending=null,e.emit("mended"))});u.track(a)})}get late(){return u.late}get squeezed(){return!!u.squeeze?.on}set shrink(e){u.shrink=e}get shrink(){return u.shrink}wake(e){return J(e)}sleep(e){ye(e)}awake(e){return _e(e)}keep(e){this.askers.push(e)}wakeAll(e){let r=new Set,a=ne(r);if(e?.isObject3D||e?.isMaterial||e?.isTexture)a(e);else for(let o of e??[])a(o);return Promise.all([...r].filter(o=>o?.isTexture&&!k.get(o)?.quiet).map(J))}expect(e){let r=()=>{if(--u.jobs===0){let a=u.idle;u.idle=[];for(let o of a)o()}};return u.jobs++,e.then(r,r),u.track?.(e),e}ready(){return u.jobs?new Promise(e=>u.idle.push(e)):Promise.resolve()}turn(e,{pixels:r=null}={}){let a=new Set,o=ne(a);for(let l of this.askers)for(let n of l(e)??[])o(n);o(this.g.scene),this.settle();let s=0;for(let[l,n]of[...K])a.has(l)||n===null||k.has(l)||l.isMeshDepthMaterial||l.isMeshDistanceMaterial||(l.isMaterial?this.old.push(l):l.dispose(),s++);for(let l of[...z])a.has(l)||(ye(l),s++);for(let[l,n]of this.twins)!a.has(n)&&!_e(n)&&this.twins.delete(l);return ke=e,u.pixels=r,this.g.emit?.("turn",e),s}settle(e=[]){let r=new Set,a=ne(r),o=this.old;this.old=[];for(let s of this.askers)for(let l of s(this.g.chapterId)??[])a(l);for(let s of[this.g.scene,...e])a(s);for(let s of o)r.has(s)||s.dispose()}teach(e){this.gltf=e,e.register(r=>{let a=new Set,o=[];for(let s of r.json.materials??[])for(let[l,n]of[["c",s.pbrMetallicRoughness?.baseColorTexture],["n",s.normalTexture],["r",s.pbrMetallicRoughness?.metallicRoughnessTexture]])n&&(o[n.index]??=`${s.name} ${l}`,l==="n"&&a.add(n.index));return{name:"EXT_texture_webp",loadTexture:async s=>{let l=r.json.textures[s],n=r.json.images[l.extensions?.EXT_texture_webp?.source??l.source],t=n.bufferView===void 0?await this.file(r.options.path+n.uri):new Uint8Array(await r.getDependency("bufferView",n.bufferView)),h=r.json.samplers?.[l.sampler]??{},c=a.has(s),f=`${t.length}|${je(t)}|${h.wrapS}|${h.wrapT}|${c}`,p=this.twins.get(f);return p||(p=le(se({name:o[s]??n.name??"",quiet:/_old[_ ]/.test(o[s]),format:c&&ce?V:L}),new Blob([t],{type:n.mimeType??"image/webp"})),p.wrapS=Ae[h.wrapS]??_,p.wrapT=Ae[h.wrapT]??_,this.twins.set(f,p)),p}}})}file(e){if(this.singles??=new Map,!this.singles.has(e)){let r=v(e).then(async a=>{if(!a.ok)throw new Error(`${a.status} ${e}`);return new Uint8Array(await a.arrayBuffer())});this.singles.set(e,r),r.catch(()=>{}).finally(()=>this.singles.delete(e))}return this.singles.get(e)}async model(e){let r=await v(e);if(!r.ok)throw new Error(`${r.status} ${e}`);return this.gltf.parseAsync(await r.arrayBuffer(),e.slice(0,e.lastIndexOf("/")+1))}},ce=!0,Ae={33071:G,33648:$,10497:_};function je(i){let e=3735928559^i.length,r=1103547991;for(let a=0;a<i.length;a++)e=Math.imul(e^i[a],2654435761),r=Math.imul(r^i[a],1597334677);return`${(e^e>>>16)>>>0}.${(r^r>>>13)>>>0}`}var ot=()=>K;var Ne=new Set,ee=i=>{Ne.has(i)||(Ne.add(i),console.warn(i))};async function ht(i,{srgb:e=!1,repeat:r=!0,mips:a=!0,channel:o=0,aniso:s=1}={}){let l=await v(Y(i));if(!l.ok)throw new Error(`${l.status} ${i}`);let n=await createImageBitmap(await l.blob(),{imageOrientation:"none",premultiplyAlpha:"none",colorSpaceConversion:"none"}),t=new q(n);return t.name=i,t.flipY=!1,t.colorSpace=e?U:W,t.wrapS=t.wrapT=r?_:G,t.generateMipmaps=a,t.minFilter=a?X:H,t.channel=o,t.anisotropy=s,t.needsUpdate=!0,t}function We(i,e,r,a=!1){let o=new xe(new Uint8Array([i,e,r,255]),1,1);return a&&(o.colorSpace=U),o.needsUpdate=!0,o}var Ie=/^kit_/,qe=[[/wood|oak|pine|walnut|ply|veneer/,"#8a5f3c"],[/paper|plaster|paint|ceiling|cream/,"#cfc4a6"],[/sage|green|leaf|lino/,"#7d8b6a"],[/mustard|yellow|brass/,"#a98432"],[/red/,"#9c2a1e"],[/black|rubber|iron|bakelite/,"#1b1a19"],[/steel|chrome|metal|glass/,"#9aa0a2"],[/enamel|porcelain|white|tape/,"#ded9cb"],[/brick|concrete|stage/,"#5c5751"]],De=class{constructor(e){this.g=e,this.defs={},this.textures=new Map,this.shared=new Map,this.white=We(255,255,255)}async load(){try{let e=await v(Y("tex/materials.json"));e.ok?this.defs=await e.json():ee("materials.json is missing; flat colours it is")}catch(e){ee(`materials.json: ${e.message}`)}}parse(e){let[r,a]=String(e).replace(/\.\d+$/,"").split(/[:@]/);return{base:r,tint:a&&(a.startsWith("#")?a:`#${a}`)}}_maps(e){let r=this.textures.get(e);if(r)return r;let a=this.defs[e],o=Math.min(8,this.g.renderer.capabilities.getMaxAnisotropy());r={ready:null,bare:!1};let s=a?.maps??(a?["c","n","r"]:[]),l=async n=>{let t=await v(Y(n));if(!t.ok)throw new Error(`${t.status} ${n}`);return t.blob()};return r.ready=Promise.all(s.map(async n=>{let t=`tex/${e}/${n}.webp`,h=r[n]=se({name:t,srgb:n==="c",aniso:o,format:n==="r"&&!Ie.test(e)?j:n==="n"&&ce?V:L});h.repeat.setScalar(1/(a.tile||1));try{le(h,await(this.g.again?this.g.again(()=>l(t)):l(t)))}catch(c){ee(`texture ${e}/${n}: ${c.message}`),r[n]=null,r.bare=!0}})).then(()=>r),this.textures.set(e,r),r}ready(e){return Promise.all([...e].map(r=>this._maps(this.parse(r).base).ready))}build(e,{baked:r=null,source:a=null,vertexColors:o=!1}={}){let{base:s,tint:l}=this.parse(e),n=this.defs[s]??{};if(this.defs[s]||ee(`no material "${s}" in the library`),n.haze)return Re(this.g,e,n);let t=new be({name:e,color:l??n.tint??"#ffffff",metalness:n.metal??0,side:n.doubleSide?re:ue,vertexColors:o,shadowSide:re});this.defs[s]||t.color.set(qe.find(([w])=>w.test(s))?.[1]??"#8d8578"),a?.color&&!l&&t.color.multiply(a.color),n.emissive&&t.emissive.set(n.emissive),n.opacity<1&&(t.transparent=!0,t.opacity=n.opacity,t.depthWrite=!1,t.defines.GLASS=""),s==="stage_floor"&&(t.polygonOffset=!0,t.polygonOffsetFactor=1.5,t.polygonOffsetUnits=8);let h=[n.rough??[.6,.85]].flat(),c=new b(h[0],h[1]??h[0],Ie.test(s)?1:0);t.roughness=(c.x+c.y)/2,t.defines.ROUGH_RANGE="",r&&(t.defines.BAKED="",t.lightMap=this.white,t.lightMapIntensity=Math.PI),t.onBeforeCompile=Ye,t.customProgramCacheKey=()=>"lib",t.userData.uniforms={uRough:{value:c},...r??{}};let f=this._maps(s);return f.c&&(t.map=f.c),f.n&&(t.normalMap=f.n,t.normalScale.set(n.normal??1,-(n.normal??1))),f.r&&(t.roughnessMap=f.r,t.roughness=1),t.needsUpdate=!0,this.g.world.larder.expect(f.ready.then(()=>{if(f.bare){for(let[w,M]of[["c","map"],["n","normalMap"],["r","roughnessMap"]])f[w]||(t[M]=null);t.needsUpdate=!0}return this.g.world.larder.wakeAll([f.c,f.n,f.r])})),t}get(e){let r=this.shared.get(e);return r||this.shared.set(e,r=this.build(e)),r}};function Ye(i){Object.assign(i.uniforms,this.userData.uniforms)}var fe=27,Be=(i,e,r)=>[.282095,.488603*e,.488603*r,.488603*i,1.092548*i*e,1.092548*e*r,.315392*(3*r*r-1),1.092548*i*r,.546274*(i*i-e*e)],He=class extends ge{constructor(){super(),this.name="probes",this.isLight=this.isLightProbeGrid=!0,this.priority=0,this.intensity=1,this.boundingBox=new ae(new b(1e6,1e6,1e6),new b(1000001,1000001,1000001)),this.nowhere=this.boundingBox.clone(),this.resolution=new b(1,1,1),this._allocate(1,1,1),this.texture.needsUpdate=!0}_allocate(e,r,a){if(this.texture&&this.resolution.x===e&&this.resolution.y===r&&this.resolution.z===a)return;this.texture?.dispose(),this.resolution.set(e,r,a),this.data=new Uint16Array(e*r*7*(a+2)*4);let o=this.texture=new pe(this.data,e,r,7*(a+2));o.type=he,o.format=L,o.minFilter=o.magFilter=H,o.unpackAlignment=1}show(e,r,a,o,s,l){this.intensity=l;let n=e?.variants[r],t=e?.variants[a]??n,h=n&&`${e.id}|${r}|${a}|${Math.round(o*30)}|${s.elements.map(x=>x.toFixed(3))}`;if(h===this.stamp)return;this.stamp=h;let c=n&&Qe(s);if(!c){this.boundingBox.copy(this.nowhere);return}let[f,p,w]=e.size,M=[f,p,w],m=c.axis.map(x=>M[x]);this._allocate(...m),this.boundingBox.copy(e.box).applyMatrix4(s);let P=Ze(c),N=[0,0,0],I=new Float32Array(fe),C=we.toHalfFloat;for(let x=0;x<m[2];x++)for(let T=0;T<m[1];T++)for(let d=0;d<m[0];d++){let O=[d,T,x];for(let g=0;g<3;g++)N[c.axis[g]]=c.sign[g]<0?m[g]-1-O[g]:O[g];let y=(N[0]+N[1]*f+N[2]*f*p)*fe;I.fill(0);for(let g=0;g<9;g++)for(let E=0;E<9;E++){let S=P[g*9+E];if(S)for(let B=0;B<3;B++){let te=y+E*3+B;I[g*3+B]+=S*(n[te]+(t[te]-n[te])*o)}}let D=[x+1];x===0&&D.push(0),x===m[2]-1&&D.push(m[2]+1);for(let g of D)for(let E=0;E<28;E++){let S=(E>>2)*(m[2]+2)+g;this.data[((S*m[1]+T)*m[0]+d)*4+(E&3)]=E<fe?C(I[E]):0}}this.texture.needsUpdate=!0}hide(){this.stamp=null,this.boundingBox.copy(this.nowhere)}};function Qe(i){let e=i.elements,r=[],a=[];for(let o=0;o<3;o++){let s=[e[o],e[o+4],e[o+8]],l=Math.hypot(...s),n=s.findIndex(t=>Math.abs(t)>.999*l);if(n<0)return null;r.push(n),a.push(Math.sign(s[n]))}return{axis:r,sign:a}}function Ze({axis:i,sign:e}){let r=new Float32Array(81),a=400;for(let o=0;o<a;o++){let s=1-2*(o+.5)/a,l=Math.sqrt(1-s*s),n=[l*Math.cos(o*2.399963),s,l*Math.sin(o*2.399963)],t=[0,0,0];for(let f=0;f<3;f++)t[i[f]]=n[f]*e[f];let h=Be(...n),c=Be(...t);for(let f=0;f<9;f++)for(let p=0;p<9;p++)r[f*9+p]+=h[f]*c[p]*4*Math.PI/a}for(let o=0;o<81;o++){let s=Math.round(r[o]*1e3)/1e3;r[o]=Math.abs(s)<.02?0:s}return r}function Et(i){let e=new ae(new b(...i.box[0]),new b(...i.box[1]));return{id:Math.random(),size:i.size,box:e,variants:Object.fromEntries(Object.entries(i.variants).map(([r,a])=>[r,Float32Array.from(a)]))}}export{se as a,le as b,Se as c,Le as d,ot as e,ie as f,Ue as g,Fe as h,ee as i,ht as j,We as k,De as l,He as m,Et as n};
