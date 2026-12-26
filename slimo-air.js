'use strict';
// One air for everything: the ground, houses, trees, islands, the sea and the shapes of far islands all fade by the same rule into the same
// colour, and that colour is the one the sky has at the horizon at this moment (slimo-sunlight.js finds it, slimo-weather.js puts it into
// the sky). The mixing is done with real light, not with the numbers of the screen, so it never turns muddy. Loads before slimo-game.js draws.
globalThis.SlimoAir = (() => {
  // How much of a thing still reaches you. k: how thick the air is. Close by nearly everything, then less with every metre, as in real air. Under water and in a sandstorm it closes much faster.
  const CODE = `float airT(float d,float k){return exp(-mix(k*.95*d*d/(d+90.),k*k*d*d,smoothstep(.014,.022,k)));}
    vec3 airMix(vec3 c,vec3 air,float t){float y=dot(c,vec3(.30,.59,.11));c=mix(vec3(y),c,mix(.45,1.,t));air=max(air,0.);c=max(c,0.);return sqrt(mix(air*air,c*c,t));}`;
  const left = (d, k) => { const u = Math.min(1, Math.max(0, (k - .014) / .008)), m = u * u * (3 - 2 * u); return Math.exp(-(k * .95 * d * d / (d + 90) * (1 - m) + k * k * d * d * m)); };
  const ARENA = 10; // The arenas have their own old smoke. Their density carries this on top, so a material can tell them apart.
  function start(T) {
    T.ShaderChunk.fog_pars_fragment = T.ShaderChunk.fog_pars_fragment.replace(/#ifdef USE_FOG/, '#ifdef USE_FOG\n' + CODE + '\n');
    T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
      #ifdef FOG_EXP2
        if(fogDensity>5.){float fogOld=fogDensity-${ARENA.toFixed(1)};gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-fogOld*fogOld*fogDepth*fogDepth));}
        else gl_FragColor.rgb=airMix(gl_FragColor.rgb,fogColor,airT(fogDepth,fogDensity));
      #else
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,fogDepth));
      #endif
    #endif`;
  }
  // The colour of the sky low over the horizon and high up, out of the same numbers as its shader. now: { storm, gale, land, landOn, warm, night }.
  function sky(u, high) {
    const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), mul = (a, b) => a.map((v, i) => v * (Array.isArray(b) ? b[i] : b)); let c = u.day ? high ? u.day.top.slice() : mix(u.day.low, u.day.top, .06 + .30 * u.warm + .1 * u.night) : high ? [.25, .57, .83] : [.72, .86, .86]; if (u.storm > 0) { let lid = high ? [.43, .50, .59] : [.60, .67, .72]; lid = mix(lid, mul(mul(lid, [.40, .45, .52]), .95), u.gale); c = mix(c, lid, u.storm * .94); }
    if (!high) c = mix(c, u.land, u.landOn * .5 * (u.day ? 1 - u.night * .9 - u.warm * .5 : 1)); if (u.day) return u.storm > 0 && u.night > 0 ? mix(c, mul(high ? [.06, .08, .15] : [.10, .13, .22], .9), u.storm * .92 * u.night) : c; const w = mul(c, [1.08, .74, .66]); if (!high) { w[0] += .30; w[1] += .12; w[2] += .04; } c = mix(c, w, u.warm * .85);
    if (u.night > 0) { const l = c[0] * .3 + c[1] * .59 + c[2] * .11, d = high ? [.04, .067, .19] : [.10, .15, .32], add = [.10, .13, .22]; let n = d.map((v, i) => v + add[i] * l * l * .7); n = mix(n, mul(high ? [.06, .08, .15] : [.10, .13, .22], .8 + l * .5), u.storm * .92); c = mix(c, n, u.night); } return c;
  }
  if (globalThis.THREE) start(globalThis.THREE);
  return { CODE, left, sky, ARENA, start };
})();
