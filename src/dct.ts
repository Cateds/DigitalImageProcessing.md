// 8x8 DCT basis function atlas shown on the homepage hero. Port of
// dct_basis_svg() from app.rs.
export function dctBasisSvg(): string {
  const grid = 4;
  const pixels = 8;
  const tile = 68;
  const gap = 12;
  const origin = 26;
  let svg =
    '<svg class="dct-atlas" viewBox="0 0 360 360" role="img" aria-label="Two-dimensional DCT basis functions"><rect width="360" height="360" rx="36" fill="var(--hero-panel)"/>';
  for (let v = 0; v < grid; v++) {
    for (let u = 0; u < grid; u++) {
      const tileX = origin + u * (tile + gap);
      const tileY = origin + v * (tile + gap);
      const cell = tile / pixels;
      svg += `<g transform="translate(${tileX.toFixed(
        1,
      )} ${tileY.toFixed(1)})"><rect width="${tile}" height="${tile}" rx="9" fill="var(--surface)"/>`;
      for (let y = 0; y < pixels; y++) {
        for (let x = 0; x < pixels; x++) {
          const value =
            (Math.cos((Math.PI * (2 * x + 1) * u) / (2 * pixels)) *
              Math.cos((Math.PI * (2 * y + 1) * v) / (2 * pixels)) +
              1) /
            2;
          const opacity = 0.12 + value * 0.88;
          svg += `<rect x="${(x * cell).toFixed(2)}" y="${(y * cell).toFixed(2)}" width="${(
            cell + 0.05
          ).toFixed(2)}" height="${(cell + 0.05).toFixed(
            2,
          )}" fill="var(--brand-1)" opacity="${opacity.toFixed(3)}"/>`;
        }
      }
      svg += "</g>";
    }
  }
  svg += "</svg>";
  return svg;
}
