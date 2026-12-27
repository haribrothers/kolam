// Where the dots go. The land is a small map of our own, drawn by hand from public geography: cells
// of 1.5 degrees, written as runs of sea and land in turn from the north west. A run is a number in
// base 32, its last digits first, and a letter from the second half of the alphabet says more follow.
const digits = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const runs =
  "-gBEtGqBhGzBrCBwDDBvBUHzBCxDHFjBWD4BC8CHNEJf1BFSKiEYyBFOTTD8BECHLIPWyBDPftCJGCCLNUyBDHEBkBBOfOBJGKFGEHMRdJTBD_BNCHiBDDHJFHIPeQF9CF4BFIGNgBQCBBhDD2BGJHJKGSPD-CMxBMEJHMERICnDLxBJEPFgBJCnDMwBKFRCfJDkDRIIdLGCCuBIEwCJEZDObKLlBDJDEvCKEYDRdILkBDGCBCEuCMEtBgBDNhBCBDGBGuCNDvBfCPfDBED5CLDwBvBjBEC7CBBIBzBsBCBlB-CBB-BnBEDjB_CBB-BWDOFCiB_CgCqBoBVCKD5BhCZBCBJBBqBKBJHGD4BDC9BYCKpBKDDBIIFD2BED9BkBpBIDBDCCGCEBHCzBnChBsBGFBECBDCPDsBBFHC_BgBsBGKBDCCPDrBFCGChCfsBFCGM-BDCEEhCevBCBIR4BECCFjCcvBNQ4BHEnCYwBRDCH6BGBqCCBVvB4CyCOCBECvBnBCvBzCBBKJCsBgBBJCuB0CBBIKCsBgBBKEqB4CH3BiBBNHiB6CGKBrBjBBOGgBDB5CFLDoBkBBNHOBO_CGDDFCoBkBBNJKDKkDGCDJDjBlBBLLIFJmDIwBlBCJMGHKIBgDEvBnBBHOFLHIBiDFsBnBCEQEMIHCkDCtBnBWDMItDCGFjBsBQDNBCDKBkDCEKgBrBRCNBCCLBmDPgBpBUBMBPCoDNgBnBVBcCoDQeGEcjBBJCtDSoBZhBCCBHDsDToBYjBCBBEGsDUnBXlBCFGBBEBlDVmBWnBCEFCBqDXkBVoBDDFCBHCBD8CdgBUpBDECDCEBCH6CegBSrBCUHCB2CefStBERH4CegBRvBDQIFByCchBS2BCPCGBxCbiBSiFZjBSFB3BDEB9CZiBTFBzBBCEDD9CYiBSEExBIDD-CXiBRFDxBLBD_CWiBQGDwBR_CUkBOGEtBV-CUkBPFDsBYKByCSnBOFDsBZ8CQpBNHCsBa7CPqBM2Ba6CQqBM2Ba6CPsBK4BZ6COuBI5BZ6CNvBH6BICO7CMwBG7BGHL6CLiEJ6CLjEHQCpCKmEERDoCH-ECpCGsECQBrCGsECPBrCG8ECsCF8EDsCGqHFrHEsHEtHEuHDjtBCsHDsHDrCFTjBmDEkCRJuBgDEzBhD1CHhB4D7BLIJe8DuBnBc-De4BYgEWrCMlEIg8B";
const [columns, rows] = [240, 120];

const readLand = (): Uint8Array => {
  const cells = new Uint8Array(columns * rows);
  let [cell, land, run, place] = [0, 0, 0, 1];
  for (const digit of runs) {
    const value = digits.indexOf(digit);
    run += (value % 32) * place;
    place *= 32;
    if (value >= 32) continue;
    if (land) cells.fill(1, cell, cell + run);
    cell += run;
    [land, run, place] = [1 - land, 0, 1];
  }
  return cells;
};
let map: Uint8Array | undefined;

/** Whether there is land at a longitude and latitude in radians. Coasts are smoothed. */
export const isLand = (lng: number, lat: number): boolean => {
  map ??= readLand();
  const x = ((lng / Math.PI + 1) / 2) * columns - 0.5;
  const y = (0.5 - lat / Math.PI) * rows - 0.5;
  const [left, high] = [Math.floor(x), Math.floor(y)];
  const at = (across: number, down: number) =>
    map?.[
      Math.min(rows - 1, Math.max(0, high + down)) * columns +
        ((((left + across) % columns) + columns) % columns)
    ] ?? 0;
  const [u, v] = [x - left, y - high];
  const upper = at(0, 0) * (1 - u) + at(1, 0) * u;
  const lower = at(0, 1) * (1 - u) + at(1, 1) * u;
  return upper * (1 - v) + lower * v > 0.5;
};

/**
 * Dots spread evenly over a whole ball, `apart` radians from each other: a sunflower's spiral, which
 * is as dense at the poles as at the middle. Each is x, y, z and 1 on land or 0 at sea.
 */
export const spreadDots = (apart: number, landOnly: boolean): Float32Array => {
  const count = Math.round((4 * Math.PI) / (apart * apart * 0.87));
  const turn = Math.PI * (3 - Math.sqrt(5));
  const dots: number[] = [];
  for (let dot = 0; dot < count; dot++) {
    const y = 1 - (2 * dot + 1) / count;
    const across = Math.sqrt(1 - y * y);
    const lng = ((dot * turn) % (Math.PI * 2)) - Math.PI;
    const land = isLand(lng, Math.asin(y));
    if (!land && landOnly) continue;
    dots.push(Math.sin(lng) * across, y, Math.cos(lng) * across, land ? 1 : 0);
  }
  return new Float32Array(dots);
};

/** How far apart dots of a size are on a ball of a radius, both in px, in radians. */
export const dotsApart = (size: number, radius: number): number =>
  // In steps, so a ball that grows a little keeps its dots.
  1.12 **
  Math.round(Math.log(Math.max(0.018, (size * 1.6 + 2) / Math.max(60, radius))) / Math.log(1.12));

/** The highest an arc rises, in radii: a short one stays low. */
export const arcLift = (height: number, apart: number): number =>
  height * (0.18 + 0.82 * Math.sin(Math.min(Math.PI, apart) / 2) ** 1.3);

/** The direction of a longitude and latitude from the middle of the ball. */
export const directionOf = ([lng, lat]: readonly [number, number]): [number, number, number] => [
  Math.sin(lng) * Math.cos(lat),
  Math.sin(lat),
  Math.cos(lng) * Math.cos(lat),
];
