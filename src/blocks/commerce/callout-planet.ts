// Orthographic projection of a 2:1 equirectangular map. Longitudes increase
// eastward from the centre meridian, and the north pole is at the top.
export type PlanetView = { kind: "earth" | "mars"; longitude: number; latitude: number };
export type PlanetPixels = Pick<ImageData, "data" | "width" | "height">;

export function orientation({ longitude, latitude }: PlanetView) {
  const tilt = (Math.min(90, Math.max(-90, latitude)) * Math.PI) / 180;
  return { offset: (longitude % 360) / 360, sin: Math.sin(tilt), cos: Math.cos(tilt) };
}

// The CPU path mirrors the shader. Sample only once per still, including on a
// browser with WebGL disabled or after the GPU loses its context.
export function projectPlanet(target: PlanetPixels, texture: PlanetPixels, view: PlanetView) {
  const { sin, cos, offset } = orientation(view);
  const { width, height, data } = target;
  const mars = view.kind === "mars";
  const map = texture.data;
  const rim = mars ? [176, 74, 28] : [64, 145, 245];
  const tint = mars ? [0, 0, 0] : [3, 10, 21];
  for (let row = 0; row < height; row++) {
    const y = 1 - ((row + 0.5) * 2) / height;
    for (let column = 0; column < width; column++) {
      const x = ((column + 0.5) * 2) / width - 1;
      const index = (row * width + column) * 4;
      const depth = 1 - x * x - y * y;
      if (depth <= 0) {
        data[index + 3] = 0;
        continue;
      }
      const z = Math.sqrt(depth);
      const north = Math.min(1, Math.max(-1, y * cos + z * sin));
      const turn = Math.atan2(x, z * cos - y * sin) / (2 * Math.PI) + 0.5 + offset;
      const u = (turn - Math.floor(turn)) * texture.width - 0.5;
      const v = Math.max(0, (0.5 - Math.asin(north) / Math.PI) * texture.height - 0.5);
      const x0 = Math.floor(u),
        y0 = Math.floor(v);
      const dx = u - x0,
        dy = v - y0;
      const left = (x0 + texture.width) % texture.width;
      const right = (x0 + 1) % texture.width;
      const upper = y0 * texture.width;
      const lower = Math.min(texture.height - 1, y0 + 1) * texture.width;
      const sun = Math.max(0, -0.74 * x + 0.52 * y + 0.42 * z);
      const light = mars ? 0.065 + 1.15 * sun : 0.66 + 0.65 * sun;
      const limb = (1 - z) ** 3 * (0.24 + 0.76 * sun);
      for (let channel = 0; channel < 3; channel++) {
        const top =
          (1 - dx) * map[(upper + left) * 4 + channel] + dx * map[(upper + right) * 4 + channel];
        const bottom =
          (1 - dx) * map[(lower + left) * 4 + channel] + dx * map[(lower + right) * 4 + channel];
        const haze = tint[channel] * (0.3 + sun);
        data[index + channel] = ((1 - dy) * top + dy * bottom) * light + rim[channel] * limb + haze;
      }
      data[index + 3] = 255;
    }
  }
}
