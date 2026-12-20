// Beads that wander, gather or fall.

import { createDrift } from "./powder-drift.engine";
import { beadArt } from "./powder-drift-bead.engine";

/** Draws beads. */
export const createBeads = createDrift(beadArt);
