const vertexSource = `
  attribute vec2 a_corner;
  varying vec2 v_uv;
  void main() {
    v_uv = a_corner;
    gl_Position = vec4(a_corner.x * 2.0 - 1.0, 1.0 - a_corner.y * 2.0, 0.0, 1.0);
  }
`;

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  varying vec2 v_uv;
  uniform sampler2D u_image;
  uniform float u_aspect, u_time, u_gain, u_strength, u_ropeSag;
  uniform vec4 u_garland;
  uniform vec4 u_leftBell, u_rightBell;
  uniform vec2 u_tassels;

  vec2 swayTassel(vec2 p, vec2 sampleAt, float x, float tail, float phase) {
    if (tail == 0.0) return sampleAt;
    float depth = (p.y - u_garland.z) / (tail - u_garland.z);
    float side = 1.0 - smoothstep(.012, .027, abs(p.x - x));
    side *= smoothstep(u_garland.x - .014, u_garland.x - .006, p.x) *
      (1.0 - smoothstep(u_garland.y + .006, u_garland.y + .014, p.x));
    float bend = smoothstep(.08, .83, depth) * (1.0 - smoothstep(.91, 1.0, depth));
    float drift = sin(u_time * 1.29 + phase - depth * .78) * u_strength * u_gain * .78;
    return mix(sampleAt, p - vec2(drift * bend, 0.0), side * smoothstep(.0, .12, depth) *
      (1.0 - smoothstep(.97, 1.0, depth)));
  }

  vec2 swayBell(vec2 p, vec2 sampleAt, vec4 bell, float phase, float period) {
    if (bell.w == 0.0) return sampleAt;
    // Inverse rotation in equally scaled axes keeps the chain and bell body rigid.
    vec2 offset = p - bell.xy;
    float side = 1.0 - smoothstep(bell.z * .72, bell.z, abs(offset.x));
    float bottom = 1.0 - smoothstep(bell.w * .92, bell.w, offset.y);
    float weight = side * bottom * smoothstep(-.004, .006, offset.y);
    float breeze = .74 + .26 * sin(u_time * .71 + phase);
    float angle = u_gain * .052 * breeze * sin(u_time * period + phase);
    float s = sin(angle), c = cos(angle);
    vec2 rotated = bell.xy + vec2(c * offset.x + s * offset.y, -s * offset.x + c * offset.y);
    return mix(sampleAt, rotated, weight);
  }

  void main() {
    // Positions are in image-width units in both axes.
    vec2 p = vec2(v_uv.x, v_uv.y * u_aspect);
    float span = u_garland.y - u_garland.x;
    float across = clamp((p.x - u_garland.x) / span, 0.0, 1.0);
    float hang = abs(sin(across * u_ropeSag * 3.14159265));
    float top = u_garland.z + (u_ropeSag == 0.0 ? 0.0 : hang * (u_garland.w - u_garland.z) * .16);
    float depth = (p.y - top) / (u_garland.w - top);
    float edges = smoothstep(0.0, .065, across) * (1.0 - smoothstep(.935, 1.0, across));
    float bend = smoothstep(.12, .77, depth) * (1.0 - smoothstep(.98, 1.29, depth));
    float gust = .65 + .35 * sin(u_time * .52 - across * 5.0);
    float wave = sin(u_time * 1.55 - across * 15.0);
    vec3 color = texture2D(u_image, v_uv).rgb;
    float leaf = smoothstep(-.02, .10, color.g - color.r);
    float flutter = leaf * sin(u_time * 3.0 + across * 101.0) * smoothstep(.4, .86, depth);
    float amount = u_strength * u_gain * edges * bend * gust;
    vec2 drift = vec2(wave * .77 + flutter * .23, sin(u_time * 1.32 - across * 14.0) * .24) * amount;
    vec2 sampleAt = swayTassel(p, p - drift, u_garland.x, u_tassels.x, .82);
    sampleAt = swayTassel(p, sampleAt, .5, u_tassels.y, 1.64);
    sampleAt = swayTassel(p, sampleAt, u_garland.y, u_tassels.x, 2.92);
    sampleAt = swayBell(p, sampleAt, u_leftBell, .52, 1.77);
    sampleAt = swayBell(p, sampleAt, u_rightBell, 2.82, 1.53);
    vec3 shifted = texture2D(u_image, vec2(sampleAt.x, sampleAt.y / u_aspect)).rgb;
    gl_FragColor = vec4(shifted, 1.0 - smoothstep(.955, 1.0, v_uv.y));
  }
`;

function makeRenderer(canvas) {
  const gl = canvas.getContext('webgl', {alpha:true, antialias:false, depth:false, stencil:false, premultipliedAlpha:false});
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0, 0,1, 1,0, 1,1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a_corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const uniform = name => gl.getUniformLocation(program, 'u_' + name);
  const aspect = uniform('aspect'), strength = uniform('strength'), time = uniform('time');
  const gain = uniform('gain'), ropeSag = uniform('ropeSag'), garland = uniform('garland');
  const leftBell = uniform('leftBell'), rightBell = uniform('rightBell');
  const tassels = uniform('tassels');
  const crop = document.createElement('canvas');
  const cropContext = crop.getContext('2d', {alpha:false});
  return {
    prepare({source, rows, width, height, foliage, bells, drapes, hanging}) {
      const ratio = Math.min(1, 2200 / source.width);
      canvas.width = crop.width = Math.max(1, Math.round(source.width * ratio));
      canvas.height = crop.height = Math.max(1, Math.round(rows * ratio));
      cropContext.drawImage(source, 0, 0, source.width, rows, 0, 0, crop.width, crop.height);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, crop);
      gl.uniform1f(aspect, height / width);
      gl.uniform1f(strength, Math.min(width * .0052, 5.5) / width);
      gl.uniform1f(ropeSag, drapes);
      gl.uniform4fv(garland, foliage);
      gl.uniform4fv(leftBell, bells?.[0] ?? [0,0,0,0]);
      gl.uniform4fv(rightBell, bells?.[1] ?? [0,0,0,0]);
      gl.uniform2fv(tassels, hanging ?? [0,0]);
    },
    draw(seconds, amount) {
      gl.uniform1f(time, seconds);
      gl.uniform1f(gain, amount);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

export function createOrnamentMotion(canvas) {
  let renderer, scene, needsTexture = true, playing = false, frame = 0;
  let seconds = 0, last = null, fade = 0;

  function tick(now) {
    frame = 0;
    if (!playing || !scene) return;
    if (last !== null && now - last < 15) {
      frame = requestAnimationFrame(tick);
      return;
    }
    if (renderer === undefined) renderer = makeRenderer(canvas);
    if (!renderer) return;
    const firstFrame = needsTexture || last === null;
    if (needsTexture) {
      renderer.prepare(scene);
      needsTexture = false;
    }
    const step = last === null ? 0 : Math.min((now - last) / 1000, .05);
    last = now;
    seconds += step;
    fade = Math.min(fade + step, 1);
    renderer.draw(seconds, fade * fade * (3 - 2 * fade));
    if (firstFrame) canvas.classList.add('is-rendering');
    frame = requestAnimationFrame(tick);
  }
  function queue() {
    if (playing && scene && !frame && renderer !== null) frame = requestAnimationFrame(tick);
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = null;
    canvas.classList.remove('is-rendering');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    renderer = undefined;
    needsTexture = true;
    queue();
  });
  return {
    setScene(next) {
      scene = next;
      canvas.style.height = next.height + 'px';
      canvas.classList.remove('is-rendering');
      needsTexture = true;
      queue();
    },
    setPlaying(next) {
      if (playing === next) return;
      playing = next;
      if (playing) queue();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        last = null;
        fade = 0;
        canvas.classList.remove('is-rendering');
      }
    },
  };
}
