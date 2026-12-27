import { orientation, type PlanetView } from "./callout-planet";

const vertex = `
  attribute vec2 point;
  varying vec2 screen;
  void main() {
    screen = point;
    gl_Position = vec4(point, 0.0, 1.0);
  }
`;

const fragment = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif
  varying vec2 screen;
  uniform sampler2D surface;
  uniform float turn;
  uniform vec2 tilt;
  uniform bool mars;
  const float pi = 3.14159265;
  void main() {
    float depth = 1.0 - dot(screen, screen);
    if (depth <= 0.0) {
      gl_FragColor = vec4(0.0);
      return;
    }
    vec3 normal = vec3(screen, sqrt(depth));
    float north = clamp(dot(normal.yz, tilt), -1.0, 1.0);
    float axis = normal.z * tilt.x - normal.y * tilt.y;
    vec2 uv = vec2(fract(0.5 + atan(normal.x, axis) / (2.0 * pi) + turn),
                   0.5 - asin(north) / pi);
    vec3 albedo = texture2D(surface, uv).rgb;
    float sun = max(0.0, dot(normal, vec3(-0.74, 0.52, 0.42)));
    float light = mars ? 0.065 + 1.15 * sun : 0.66 + 0.65 * sun;
    float limb = pow(1.0 - normal.z, 3.0) * (0.24 + 0.76 * sun);
    vec3 rim = mars ? vec3(176., 74., 28.) : vec3(64., 145., 245.);
    vec3 haze = mars ? vec3(0.) : vec3(3., 10., 21.) * (0.3 + sun);
    gl_FragColor = vec4(albedo * light + (limb * rim + haze) / 255.0, 1.0);
  }
`;

function shader(gl: WebGLRenderingContext, program: WebGLProgram, type: number, source: string) {
  const stage = gl.createShader(type);
  if (!stage) throw new Error("No shader available");
  gl.shaderSource(stage, source);
  gl.compileShader(stage);
  gl.attachShader(program, stage);
  // A linked shader is released with the program.
  gl.deleteShader(stage);
}

export function createSphere(canvas: HTMLCanvasElement, image: HTMLImageElement, view: PlanetView) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = gl.createProgram();
  const texture = gl.createTexture();
  const buffer = gl.createBuffer();
  const dispose = () => {
    gl.useProgram(null);
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
    gl.deleteTexture(texture);
  };
  try {
    if (!program || !texture || !buffer) throw new Error("No GPU memory available");
    shader(gl, program, gl.VERTEX_SHADER, vertex);
    shader(gl, program, gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error("Unsupported WebGL shader");
    gl.useProgram(program);

    // One triangle covers the viewport. The fragment shader intersects each
    // ray with a sphere, so neither the silhouette nor the poles need a mesh.
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, "point");
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (gl.getError() !== gl.NO_ERROR) throw new Error("Texture not supported");

    const { sin, cos, offset } = orientation(view);
    gl.uniform2f(gl.getUniformLocation(program, "tilt"), cos, sin);
    gl.uniform1i(gl.getUniformLocation(program, "mars"), view.kind === "mars" ? 1 : 0);
    const turn = gl.getUniformLocation(program, "turn");
    return {
      draw(rotation: number) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(turn, offset + rotation);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose,
    };
  } catch {
    dispose();
    return null;
  }
}
