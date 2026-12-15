/* distort.js
   Hover distortion (loaded last). Moving the pointer over the featured photograph, the
   photograph on a detail page, or the photograph in front in the Immersive View sends a
   ripple and a small colour split out from the pointer, drawn with WebGL.

   A browser only lets WebGL read an image that comes from the same site (your own files in
   assets/images) or from a server that allows it. If the image is blocked, nothing changes:
   the normal photograph stays exactly as it was. */

(function () {
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const TARGETS = "#featured img, .detail-figure img, .plane img";

  const VERTEX = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }`;

  const FRAGMENT = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec2 uMouse;
    uniform vec2 uScale;
    uniform float uTime;
    uniform float uStrength;
    uniform float uAspect;
    varying vec2 vUv;

    // reads the photograph so that it fills the canvas the same way object-fit: cover does
    vec3 pick(vec2 uv, vec2 shift) {
      vec2 st = (uv + shift - 0.5) * uScale + 0.5;
      return texture2D(uTex, clamp(st, 0.0, 1.0)).rgb;
    }

    void main() {
      vec2 d = (vUv - uMouse) * vec2(uAspect, 1.0);
      float dist = length(d);
      vec2 dir = d / max(dist, 0.0001);
      float falloff = exp(-dist * 3.5);
      float wave = sin(dist * 42.0 - uTime * 6.0);
      vec2 fix = vec2(1.0 / uAspect, 1.0);
      vec2 push = dir * wave * 0.018 * falloff * uStrength * fix;
      vec2 split = dir * 0.014 * falloff * uStrength * fix;
      float r = pick(vUv + push, split).r;
      float g = pick(vUv + push, vec2(0.0)).g;
      float b = pick(vUv + push, -split).b;
      gl_FragColor = vec4(r, g, b, 1.0);
    }`;

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  class Distort {
    // Everything that can fail happens before the page is touched.
    constructor(img, texture) {
      this.img = img;
      this.canvas = document.createElement("canvas");
      this.canvas.className = "distort-canvas";
      const gl = this.canvas.getContext("webgl", { alpha: false, antialias: false });
      if (!gl) throw new Error("WebGL is not available");
      this.gl = gl;

      const program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);   // throws if the image is blocked
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      this.uniforms = {};
      ["uMouse", "uScale", "uTime", "uStrength", "uAspect"].forEach(name => {
        this.uniforms[name] = gl.getUniformLocation(program, name);
      });
      this.imageAspect = texture.naturalWidth / texture.naturalHeight;
      this.strength = 0;
      this.goal = 0;
      this.mouse = [0.5, 0.5];
      this.frame = 0;

      // Put the canvas over the photograph inside a small wrapper.
      this.wrap = document.createElement("span");
      this.wrap.className = "distort-wrap";
      this.movedClass = img.classList.contains("featured-image");
      if (this.movedClass) {          // the wrapper takes over the size and tilt of the featured photo
        this.wrap.classList.add("featured-image");
        img.classList.remove("featured-image");
      }
      img.replaceWith(this.wrap);
      this.wrap.append(img, this.canvas);

      this.onEnter = () => { this.goal = 1; this.wrap.classList.add("active"); this.run(); };
      this.onLeave = () => { this.goal = 0; this.run(); };
      this.onMove = event => {
        const rect = this.wrap.getBoundingClientRect();
        this.mouse = [(event.clientX - rect.left) / rect.width, 1 - (event.clientY - rect.top) / rect.height];
        this.run();
      };
      this.wrap.addEventListener("pointerenter", this.onEnter);
      this.wrap.addEventListener("pointerleave", this.onLeave);
      this.wrap.addEventListener("pointermove", this.onMove);
      this.draw(0);
      this.onEnter();                 // the pointer is already over the photograph
    }

    draw(time) {
      const { gl, canvas, wrap } = this;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(wrap.clientWidth * ratio));
      const height = Math.max(1, Math.round(wrap.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      const aspect = width / height;
      const scale = this.imageAspect > aspect ? [aspect / this.imageAspect, 1] : [1, this.imageAspect / aspect];
      gl.uniform2f(this.uniforms.uScale, scale[0], scale[1]);
      gl.uniform2f(this.uniforms.uMouse, this.mouse[0], this.mouse[1]);
      gl.uniform1f(this.uniforms.uTime, time);
      gl.uniform1f(this.uniforms.uStrength, this.strength);
      gl.uniform1f(this.uniforms.uAspect, aspect);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // Runs only while the effect is visible or fading out.
    run() {
      if (this.frame) return;
      const step = now => {
        this.strength += (this.goal - this.strength) * 0.12;
        this.draw(now / 1000);
        if (this.goal > 0 || this.strength > 0.01) {
          this.frame = requestAnimationFrame(step);
        } else {
          this.frame = 0;
          this.wrap.classList.remove("active");     // back to the plain photograph
        }
      };
      this.frame = requestAnimationFrame(step);
    }

    destroy() {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      if (this.wrap.isConnected) {
        this.wrap.replaceWith(this.img);
        if (this.movedClass) this.img.classList.add("featured-image");
      }
      const lose = this.gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
    }
  }

  /* ---------- Attach the effect the first time the pointer reaches a photograph ---------- */
  const seen = new WeakSet();       // photographs already handled (or found to be blocked)
  let planeEffect = null;           // in the Immersive View only one photograph is live at a time

  function attach(img) {
    const picture = new Image();
    picture.crossOrigin = "anonymous";
    picture.onload = () => {
      try {
        const effect = new Distort(img, picture);
        if (img.closest(".plane")) {
          if (planeEffect) {
            seen.delete(planeEffect.img);
            planeEffect.destroy();
          }
          planeEffect = effect;
        }
      } catch (error) {
        console.info("Hover distortion skipped for this photograph:", error.message);
      }
    };
    picture.src = img.currentSrc || img.src;       // an image the browser blocks simply never loads here
  }

  document.addEventListener("pointerover", event => {
    if (reduceMotion || event.pointerType !== "mouse" || root.classList.contains("fx-off")) return;
    const img = event.target instanceof Element ? event.target.closest(TARGETS) : null;
    if (!img || seen.has(img)) return;
    // In the Immersive View only the photograph in front is used.
    if (img.closest(".plane") && !(typeof items !== "undefined" && items[focused] && items[focused].element.contains(img))) return;
    seen.add(img);
    attach(img);
  });
})();
