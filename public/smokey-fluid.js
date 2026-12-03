/* Adapted from Lightswind UI Smokey Cursor (registry/smokey-cursor.tsx).
MIT License

Copyright (c) 2025 Muhilan (codewithMUHILAN) — Lightswind UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
function createLightswindSmoke(canvas) {
    const config = {
        SIM_RESOLUTION: 88,
        DYE_RESOLUTION: 384,
        DENSITY_DISSIPATION: .82,
        VELOCITY_DISSIPATION: 2.9,
        PRESSURE: .12,
        PRESSURE_ITERATIONS: 11,
        CURL: 7,
        SPLAT_RADIUS: .30,
        SHADING: true
    };
    const { gl, ext } = getWebGLContext(canvas);
    if (!gl || !ext.formatRGBA || !ext.formatRG || !ext.formatR) return null;
    if (!ext.supportLinearFiltering) config.DYE_RESOLUTION = 256;
    function getWebGLContext(canvas) {
        const params = {
            alpha: true,
            depth: false,
            stencil: false,
            antialias: false,
            preserveDrawingBuffer: false
        };
        let gl = canvas.getContext("webgl2", params);
        if (!gl) {
            gl = canvas.getContext("webgl", params) || canvas.getContext("experimental-webgl", params);
        }
        if (!gl) {
            return {};
        }
        const isWebGL2 = "drawBuffers" in gl;
        let supportLinearFiltering = false;
        let halfFloat = null;
        if (isWebGL2) {
            gl.getExtension("EXT_color_buffer_float");
            supportLinearFiltering = !!gl.getExtension("OES_texture_float_linear");
        } else {
            halfFloat = gl.getExtension("OES_texture_half_float");
            supportLinearFiltering = !!gl.getExtension("OES_texture_half_float_linear");
        }
        gl.clearColor(0, 0, 0, 1);
        const halfFloatTexType = isWebGL2 ? gl.HALF_FLOAT : halfFloat && halfFloat.HALF_FLOAT_OES || 0;
        let formatRGBA;
        let formatRG;
        let formatR;
        if (isWebGL2) {
            formatRGBA = getSupportedFormat(gl, gl.RGBA16F, gl.RGBA, halfFloatTexType);
            formatRG = getSupportedFormat(gl, gl.RG16F, gl.RG, halfFloatTexType);
            formatR = getSupportedFormat(gl, gl.R16F, gl.RED, halfFloatTexType);
        } else {
            formatRGBA = getSupportedFormat(gl, gl.RGBA, gl.RGBA, halfFloatTexType);
            formatRG = getSupportedFormat(gl, gl.RGBA, gl.RGBA, halfFloatTexType);
            formatR = getSupportedFormat(gl, gl.RGBA, gl.RGBA, halfFloatTexType);
        }
        return {
            gl,
            ext: {
                formatRGBA,
                formatRG,
                formatR,
                halfFloatTexType,
                supportLinearFiltering
            }
        };
    }
    function getSupportedFormat(gl, internalFormat, format, type) {
        if (!supportRenderTextureFormat(gl, internalFormat, format, type)) {
            if ("drawBuffers" in gl) {
                const gl2 = gl;
                switch(internalFormat){
                    case gl2.R16F:
                        return getSupportedFormat(gl2, gl2.RG16F, gl2.RG, type);
                    case gl2.RG16F:
                        return getSupportedFormat(gl2, gl2.RGBA16F, gl2.RGBA, type);
                    default:
                        return null;
                }
            }
            return null;
        }
        return {
            internalFormat,
            format
        };
    }
    function supportRenderTextureFormat(gl, internalFormat, format, type) {
        const texture = gl.createTexture();
        if (!texture) return false;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);
        const fbo = gl.createFramebuffer();
        if (!fbo) return false;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        gl.deleteFramebuffer(fbo);
        gl.deleteTexture(texture);
        return status === gl.FRAMEBUFFER_COMPLETE;
    }
    function hashCode(s) {
        if (!s.length) return 0;
        let hash = 0;
        for(let i = 0; i < s.length; i++){
            hash = (hash << 5) - hash + s.charCodeAt(i);
            hash |= 0;
        }
        return hash;
    }
    function addKeywords(source, keywords) {
        if (!keywords) return source;
        let keywordsString = "";
        for (const keyword of keywords){
            keywordsString += `#define ${keyword}\n`;
        }
        return keywordsString + source;
    }
    function compileShader(type, source, keywords = null) {
        const shaderSource = addKeywords(source, keywords);
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, shaderSource);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.trace(gl.getShaderInfoLog(shader));
        }
        return shader;
    }
    function createProgram(vertexShader, fragmentShader) {
        if (!vertexShader || !fragmentShader) return null;
        const program = gl.createProgram();
        if (!program) return null;
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.trace(gl.getProgramInfoLog(program));
        }
        return program;
    }
    function getUniforms(program) {
        let uniforms = {};
        const uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
        for(let i = 0; i < uniformCount; i++){
            const uniformInfo = gl.getActiveUniform(program, i);
            if (uniformInfo) {
                uniforms[uniformInfo.name] = gl.getUniformLocation(program, uniformInfo.name);
            }
        }
        return uniforms;
    }
    class Program {
        program;
        uniforms;
        constructor(vertexShader, fragmentShader){
            this.program = createProgram(vertexShader, fragmentShader);
            this.uniforms = this.program ? getUniforms(this.program) : {};
        }
        bind() {
            if (this.program) gl.useProgram(this.program);
        }
    }
    class Material {
        vertexShader;
        fragmentShaderSource;
        programs;
        activeProgram;
        uniforms;
        constructor(vertexShader, fragmentShaderSource){
            this.vertexShader = vertexShader;
            this.fragmentShaderSource = fragmentShaderSource;
            this.programs = {};
            this.activeProgram = null;
            this.uniforms = {};
        }
        setKeywords(keywords) {
            let hash = 0;
            for (const kw of keywords){
                hash += hashCode(kw);
            }
            let program = this.programs[hash];
            if (program == null) {
                const fragmentShader = compileShader(gl.FRAGMENT_SHADER, this.fragmentShaderSource, keywords);
                program = createProgram(this.vertexShader, fragmentShader);
                this.programs[hash] = program;
            }
            if (program === this.activeProgram) return;
            if (program) {
                this.uniforms = getUniforms(program);
            }
            this.activeProgram = program;
        }
        bind() {
            if (this.activeProgram) {
                gl.useProgram(this.activeProgram);
            }
        }
    }
    const baseVertexShader = compileShader(gl.VERTEX_SHADER, `
      precision highp float;
      attribute vec2 aPosition;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform vec2 texelSize;

      void main () {
        vUv = aPosition * 0.5 + 0.5;
        vL = vUv - vec2(texelSize.x, 0.0);
        vR = vUv + vec2(texelSize.x, 0.0);
        vT = vUv + vec2(0.0, texelSize.y);
        vB = vUv - vec2(0.0, texelSize.y);
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `);
    const copyShader = compileShader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      uniform sampler2D uTexture;

      void main () {
          gl_FragColor = texture2D(uTexture, vUv);
      }
    `);
    const clearShader = compileShader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      uniform sampler2D uTexture;
      uniform float value;

      void main () {
          gl_FragColor = value * texture2D(uTexture, vUv);
      }
    `);
    const displayShaderSource = `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uTexture;
      uniform sampler2D uDithering;
      uniform vec2 ditherScale;
      uniform vec2 texelSize;

      vec3 linearToGamma (vec3 color) {
          color = max(color, vec3(0));
          return max(1.055 * pow(color, vec3(0.416666667)) - 0.055, vec3(0));
      }

      void main () {
          vec3 c = texture2D(uTexture, vUv).rgb;
          #ifdef SHADING
              vec3 lc = texture2D(uTexture, vL).rgb;
              vec3 rc = texture2D(uTexture, vR).rgb;
              vec3 tc = texture2D(uTexture, vT).rgb;
              vec3 bc = texture2D(uTexture, vB).rgb;

              float dx = length(rc) - length(lc);
              float dy = length(tc) - length(bc);

              vec3 n = normalize(vec3(dx, dy, length(texelSize)));
              vec3 l = vec3(0.0, 0.0, 1.0);

              float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
              c *= diffuse;
          #endif

          float density = max(c.r, max(c.g, c.b));
          vec3 color = pow(max(c / max(density, .0001), vec3(0.)), vec3(1.18));
          float alpha = 1.0 - exp(-density * 1.6);
          float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
          gl_FragColor = vec4((color + (grain - .5) * .10) * alpha, alpha);
      }
    `;
    const splatShader = compileShader(gl.FRAGMENT_SHADER, `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      uniform sampler2D uTarget;
      uniform float aspectRatio;
      uniform vec3 color;
      uniform vec2 point;
      uniform float radius;

      void main () {
          vec2 p = vUv - point.xy;
          p.x *= aspectRatio;
          vec3 splat = exp(-dot(p, p) / radius) * color;
          vec3 base = texture2D(uTarget, vUv).xyz;
          gl_FragColor = vec4(base + splat, 1.0);
      }
    `);
    const advectionShader = compileShader(gl.FRAGMENT_SHADER, `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      uniform sampler2D uVelocity;
      uniform sampler2D uSource;
      uniform vec2 texelSize;
      uniform vec2 dyeTexelSize;
      uniform float dt;
      uniform float dissipation;
      uniform float rise;
      uniform float clock;

      vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
          vec2 st = uv / tsize - 0.5;
          vec2 iuv = floor(st);
          vec2 fuv = fract(st);

          vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
          vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
          vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
          vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);

          return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
      }

      void main () {
          vec2 drift = vec2(rise * .13 * sin(vUv.y * 11. + clock * .45), rise);
          #ifdef MANUAL_FILTERING
              vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize - dt * drift;
              vec4 result = bilerp(uSource, coord, dyeTexelSize);
          #else
              vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize - dt * drift;
              vec4 result = texture2D(uSource, coord);
          #endif
          float decay = 1.0 + dissipation * dt;
          gl_FragColor = result / decay;
      }
    `, ext.supportLinearFiltering ? null : [
        "MANUAL_FILTERING"
    ]);
    const divergenceShader = compileShader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uVelocity;

      void main () {
          float L = texture2D(uVelocity, vL).x;
          float R = texture2D(uVelocity, vR).x;
          float T = texture2D(uVelocity, vT).y;
          float B = texture2D(uVelocity, vB).y;

          vec2 C = texture2D(uVelocity, vUv).xy;
          if (vL.x < 0.0) { L = -C.x; }
          if (vR.x > 1.0) { R = -C.x; }
          if (vT.y > 1.0) { T = -C.y; }
          if (vB.y < 0.0) { B = -C.y; }

          float div = 0.5 * (R - L + T - B);
          gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
      }
    `);
    const curlShader = compileShader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uVelocity;

      void main () {
          float L = texture2D(uVelocity, vL).y;
          float R = texture2D(uVelocity, vR).y;
          float T = texture2D(uVelocity, vT).x;
          float B = texture2D(uVelocity, vB).x;
          float vorticity = R - L - T + B;
          gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
      }
    `);
    const vorticityShader = compileShader(gl.FRAGMENT_SHADER, `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uVelocity;
      uniform sampler2D uCurl;
      uniform float curl;
      uniform float dt;

      void main () {
          float L = texture2D(uCurl, vL).x;
          float R = texture2D(uCurl, vR).x;
          float T = texture2D(uCurl, vT).x;
          float B = texture2D(uCurl, vB).x;
          float C = texture2D(uCurl, vUv).x;

          vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
          force /= length(force) + 0.0001;
          force *= curl * C;
          force.y *= -1.0;

          vec2 velocity = texture2D(uVelocity, vUv).xy;
          velocity += force * dt;
          velocity = min(max(velocity, -1000.0), 1000.0);
          gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `);
    const pressureShader = compileShader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uPressure;
      uniform sampler2D uDivergence;

      void main () {
          float L = texture2D(uPressure, vL).x;
          float R = texture2D(uPressure, vR).x;
          float T = texture2D(uPressure, vT).x;
          float B = texture2D(uPressure, vB).x;
          float C = texture2D(uPressure, vUv).x;
          float divergence = texture2D(uDivergence, vUv).x;
          float pressure = (L + R + B + T - divergence) * 0.25;
          gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
      }
    `);
    const gradientSubtractShader = compileShader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uPressure;
      uniform sampler2D uVelocity;

      void main () {
          float L = texture2D(uPressure, vL).x;
          float R = texture2D(uPressure, vR).x;
          float T = texture2D(uPressure, vT).x;
          float B = texture2D(uPressure, vB).x;
          vec2 velocity = texture2D(uVelocity, vUv).xy;
          velocity.xy -= vec2(R - L, T - B);
          gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `);
    const blit = (()=>{
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
            -1,
            -1,
            -1,
            1,
            1,
            1,
            1,
            -1
        ]), gl.STATIC_DRAW);
        const elemBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elemBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([
            0,
            1,
            2,
            0,
            2,
            3
        ]), gl.STATIC_DRAW);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(0);
        return (target, doClear = false)=>{
            if (!gl) return;
            if (!target) {
                gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            } else {
                gl.viewport(0, 0, target.width, target.height);
                gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
            }
            if (doClear) {
                gl.clearColor(0, 0, 0, 1);
                gl.clear(gl.COLOR_BUFFER_BIT);
            }
            gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
        };
    })();
    let dye;
    let velocity;
    let divergence;
    let curlFBO;
    let pressureFBO;
    const copyProgram = new Program(baseVertexShader, copyShader);
    const clearProgram = new Program(baseVertexShader, clearShader);
    const splatProgram = new Program(baseVertexShader, splatShader);
    const advectionProgram = new Program(baseVertexShader, advectionShader);
    const divergenceProgram = new Program(baseVertexShader, divergenceShader);
    const curlProgram = new Program(baseVertexShader, curlShader);
    const vorticityProgram = new Program(baseVertexShader, vorticityShader);
    const pressureProgram = new Program(baseVertexShader, pressureShader);
    const gradienSubtractProgram = new Program(baseVertexShader, gradientSubtractShader);
    const displayMaterial = new Material(baseVertexShader, displayShaderSource);
    function createFBO(w, h, internalFormat, format, type, param) {
        gl.activeTexture(gl.TEXTURE0);
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, param);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, param);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const texelSizeX = 1 / w;
        const texelSizeY = 1 / h;
        return {
            texture,
            fbo,
            width: w,
            height: h,
            texelSizeX,
            texelSizeY,
            attach (id) {
                gl.activeTexture(gl.TEXTURE0 + id);
                gl.bindTexture(gl.TEXTURE_2D, texture);
                return id;
            }
        };
    }
    function createDoubleFBO(w, h, internalFormat, format, type, param) {
        const fbo1 = createFBO(w, h, internalFormat, format, type, param);
        const fbo2 = createFBO(w, h, internalFormat, format, type, param);
        return {
            width: w,
            height: h,
            texelSizeX: fbo1.texelSizeX,
            texelSizeY: fbo1.texelSizeY,
            read: fbo1,
            write: fbo2,
            swap () {
                const tmp = this.read;
                this.read = this.write;
                this.write = tmp;
            }
        };
    }
    function resizeFBO(target, w, h, internalFormat, format, type, param) {
        const newFBO = createFBO(w, h, internalFormat, format, type, param);
        copyProgram.bind();
        if (copyProgram.uniforms.uTexture) gl.uniform1i(copyProgram.uniforms.uTexture, target.attach(0));
        blit(newFBO, false);
        deleteFBO(target);
        return newFBO;
    }
    function deleteFBO(target) {
        if (!target) return;
        gl.deleteTexture(target.texture);
        gl.deleteFramebuffer(target.fbo);
    }
    function resizeDoubleFBO(target, w, h, internalFormat, format, type, param) {
        if (target.width === w && target.height === h) return target;
        target.read = resizeFBO(target.read, w, h, internalFormat, format, type, param);
        deleteFBO(target.write);
        target.write = createFBO(w, h, internalFormat, format, type, param);
        target.width = w;
        target.height = h;
        target.texelSizeX = 1 / w;
        target.texelSizeY = 1 / h;
        return target;
    }
    function initFramebuffers() {
        const simRes = getResolution(config.SIM_RESOLUTION);
        const dyeRes = getResolution(config.DYE_RESOLUTION);
        const texType = ext.halfFloatTexType;
        const rgba = ext.formatRGBA;
        const rg = ext.formatRG;
        const r = ext.formatR;
        const filtering = ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;
        gl.disable(gl.BLEND);
        if (!dye) {
            dye = createDoubleFBO(dyeRes.width, dyeRes.height, rgba.internalFormat, rgba.format, texType, filtering);
        } else {
            dye = resizeDoubleFBO(dye, dyeRes.width, dyeRes.height, rgba.internalFormat, rgba.format, texType, filtering);
        }
        if (!velocity) {
            velocity = createDoubleFBO(simRes.width, simRes.height, rg.internalFormat, rg.format, texType, filtering);
        } else {
            velocity = resizeDoubleFBO(velocity, simRes.width, simRes.height, rg.internalFormat, rg.format, texType, filtering);
        }
        deleteFBO(divergence);
        deleteFBO(curlFBO);
        deleteFBO(pressureFBO?.read);
        deleteFBO(pressureFBO?.write);
        divergence = createFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
        curlFBO = createFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
        pressureFBO = createDoubleFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
    }
    function updateKeywords() {
        const displayKeywords = [];
        if (config.SHADING) displayKeywords.push("SHADING");
        displayMaterial.setKeywords(displayKeywords);
    }
    function getResolution(resolution) {
        const w = gl.drawingBufferWidth;
        const h = gl.drawingBufferHeight;
        const aspectRatio = w / h;
        let aspect = aspectRatio < 1 ? 1 / aspectRatio : aspectRatio;
        const min = Math.round(resolution);
        const max = Math.round(resolution * aspect);
        if (w > h) {
            return {
                width: max,
                height: min
            };
        }
        return {
            width: min,
            height: max
        };
    }
    function step(dt, clock) {
        gl.disable(gl.BLEND);
        curlProgram.bind();
        if (curlProgram.uniforms.texelSize) {
            gl.uniform2f(curlProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
        }
        if (curlProgram.uniforms.uVelocity) {
            gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
        }
        blit(curlFBO);
        vorticityProgram.bind();
        if (vorticityProgram.uniforms.texelSize) {
            gl.uniform2f(vorticityProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
        }
        if (vorticityProgram.uniforms.uVelocity) {
            gl.uniform1i(vorticityProgram.uniforms.uVelocity, velocity.read.attach(0));
        }
        if (vorticityProgram.uniforms.uCurl) {
            gl.uniform1i(vorticityProgram.uniforms.uCurl, curlFBO.attach(1));
        }
        if (vorticityProgram.uniforms.curl) {
            gl.uniform1f(vorticityProgram.uniforms.curl, config.CURL);
        }
        if (vorticityProgram.uniforms.dt) {
            gl.uniform1f(vorticityProgram.uniforms.dt, dt);
        }
        blit(velocity.write);
        velocity.swap();
        divergenceProgram.bind();
        if (divergenceProgram.uniforms.texelSize) {
            gl.uniform2f(divergenceProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
        }
        if (divergenceProgram.uniforms.uVelocity) {
            gl.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
        }
        blit(divergence);
        clearProgram.bind();
        if (clearProgram.uniforms.uTexture) {
            gl.uniform1i(clearProgram.uniforms.uTexture, pressureFBO.read.attach(0));
        }
        if (clearProgram.uniforms.value) {
            gl.uniform1f(clearProgram.uniforms.value, config.PRESSURE);
        }
        blit(pressureFBO.write);
        pressureFBO.swap();
        pressureProgram.bind();
        if (pressureProgram.uniforms.texelSize) {
            gl.uniform2f(pressureProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
        }
        if (pressureProgram.uniforms.uDivergence) {
            gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
        }
        for(let i = 0; i < config.PRESSURE_ITERATIONS; i++){
            if (pressureProgram.uniforms.uPressure) {
                gl.uniform1i(pressureProgram.uniforms.uPressure, pressureFBO.read.attach(1));
            }
            blit(pressureFBO.write);
            pressureFBO.swap();
        }
        gradienSubtractProgram.bind();
        if (gradienSubtractProgram.uniforms.texelSize) {
            gl.uniform2f(gradienSubtractProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
        }
        if (gradienSubtractProgram.uniforms.uPressure) {
            gl.uniform1i(gradienSubtractProgram.uniforms.uPressure, pressureFBO.read.attach(0));
        }
        if (gradienSubtractProgram.uniforms.uVelocity) {
            gl.uniform1i(gradienSubtractProgram.uniforms.uVelocity, velocity.read.attach(1));
        }
        blit(velocity.write);
        velocity.swap();
        advectionProgram.bind();
        if (advectionProgram.uniforms.texelSize) {
            gl.uniform2f(advectionProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
        }
        if (!ext.supportLinearFiltering && advectionProgram.uniforms.dyeTexelSize) {
            gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, velocity.texelSizeX, velocity.texelSizeY);
        }
        gl.uniform1f(advectionProgram.uniforms.rise, 0);
        gl.uniform1f(advectionProgram.uniforms.clock, clock);
        const velocityId = velocity.read.attach(0);
        if (advectionProgram.uniforms.uVelocity) {
            gl.uniform1i(advectionProgram.uniforms.uVelocity, velocityId);
        }
        if (advectionProgram.uniforms.uSource) {
            gl.uniform1i(advectionProgram.uniforms.uSource, velocityId);
        }
        if (advectionProgram.uniforms.dt) {
            gl.uniform1f(advectionProgram.uniforms.dt, dt);
        }
        if (advectionProgram.uniforms.dissipation) {
            gl.uniform1f(advectionProgram.uniforms.dissipation, config.VELOCITY_DISSIPATION);
        }
        blit(velocity.write);
        velocity.swap();
        gl.uniform1f(advectionProgram.uniforms.rise, .115);
        if (!ext.supportLinearFiltering && advectionProgram.uniforms.dyeTexelSize) {
            gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, dye.texelSizeX, dye.texelSizeY);
        }
        if (advectionProgram.uniforms.uVelocity) {
            gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
        }
        if (advectionProgram.uniforms.uSource) {
            gl.uniform1i(advectionProgram.uniforms.uSource, dye.read.attach(1));
        }
        if (advectionProgram.uniforms.dissipation) {
            gl.uniform1f(advectionProgram.uniforms.dissipation, config.DENSITY_DISSIPATION);
        }
        blit(dye.write);
        dye.swap();
    }
    function render(target) {
        gl.disable(gl.BLEND);
        drawDisplay(target);
    }
    function drawDisplay(target) {
        const width = target ? target.width : gl.drawingBufferWidth;
        const height = target ? target.height : gl.drawingBufferHeight;
        displayMaterial.bind();
        if (config.SHADING && displayMaterial.uniforms.texelSize) {
            gl.uniform2f(displayMaterial.uniforms.texelSize, 1 / width, 1 / height);
        }
        if (displayMaterial.uniforms.uTexture) {
            gl.uniform1i(displayMaterial.uniforms.uTexture, dye.read.attach(0));
        }
        blit(target, false);
    }
    function splat(x, y, dx, dy, color) {
        splatProgram.bind();
        if (splatProgram.uniforms.uTarget) {
            gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
        }
        if (splatProgram.uniforms.aspectRatio) {
            gl.uniform1f(splatProgram.uniforms.aspectRatio, canvas.width / canvas.height);
        }
        if (splatProgram.uniforms.point) {
            gl.uniform2f(splatProgram.uniforms.point, x, y);
        }
        if (splatProgram.uniforms.color) {
            gl.uniform3f(splatProgram.uniforms.color, dx, dy, 0);
        }
        if (splatProgram.uniforms.radius) {
            gl.uniform1f(splatProgram.uniforms.radius, correctRadius(config.SPLAT_RADIUS / 100));
        }
        blit(velocity.write);
        velocity.swap();
        if (splatProgram.uniforms.uTarget) {
            gl.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
        }
        if (splatProgram.uniforms.color) {
            gl.uniform3f(splatProgram.uniforms.color, color.r, color.g, color.b);
        }
        blit(dye.write);
        dye.swap();
    }
    function correctRadius(radius) {
        const aspectRatio = canvas.width / canvas.height;
        if (aspectRatio > 1) radius *= aspectRatio;
        return radius;
    }
    updateKeywords();
    initFramebuffers();
    return {
        resize (width, height) {
            const scale = Math.min(1, 1440 / width, 900 / height);
            const w = Math.max(1, Math.round(width * scale));
            const h = Math.max(1, Math.round(height * scale));
            if (canvas.width === w && canvas.height === h) return;
            canvas.width = w;
            canvas.height = h;
            initFramebuffers();
        },
        deposit (x, y, dx, dy, color) {
            gl.disable(gl.BLEND);
            splat(x, 1 - y, dx, -dy, color);
        },
        advance (dt, clock) {
            step(dt, clock);
            render(null);
        },
        clear () {
            gl.disable(gl.BLEND);
            gl.clearColor(0, 0, 0, 0);
            for (const buffer of [
                dye.read,
                dye.write,
                velocity.read,
                velocity.write,
                pressureFBO.read,
                pressureFBO.write
            ]){
                gl.bindFramebuffer(gl.FRAMEBUFFER, buffer.fbo);
                gl.clear(gl.COLOR_BUFFER_BIT);
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.clear(gl.COLOR_BUFFER_BIT);
        }
    };
}
