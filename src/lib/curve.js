// Virtual-reserve constant-product bonding curve.
export const CURVE = {
  vSol0: 30,
  vTok0: 1_073_000_000,
  realTok: 793_100_000,
  supply: 1_000_000_000,
};
CURVE.k = CURVE.vSol0 * CURVE.vTok0;
CURVE.gradVSol = CURVE.k / (CURVE.vTok0 - CURVE.realTok); // ≈ 115 SOL
CURVE.gradRaise = CURVE.gradVSol - CURVE.vSol0; // ≈ 85 SOL

export const vTokAt = (vSol) => CURVE.k / vSol;

export const priceAt = (raised) => {
  const s = CURVE.vSol0 + raised;
  return (s * s) / CURVE.k;
};

export const mcapAt = (raised) => priceAt(raised) * CURVE.supply;

export const tokensFor = (solIn, raised = 0) => {
  const s = CURVE.vSol0 + raised;
  return vTokAt(s) - vTokAt(s + solIn);
};

export const soldAt = (raised) => CURVE.vTok0 - vTokAt(CURVE.vSol0 + raised);
