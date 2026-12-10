import { z } from "zod";

export const googleAppPasswordInput = z.string().max(128)
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^[a-zA-Z0-9]{16}$/));
