import { z } from "zod";

// The site's Content Security Policy allows no eval. Without this, Zod tries Function("") once to
// see whether it can compile faster parsers, and the browser reports the blocked attempt.
z.config({ jitless: true });

export { z };
