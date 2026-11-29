import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { issueDemoToken } from "./demo.server";

export const startDemoSession = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ role: z.enum(["admin", "resident", "owner"]) }).parse(d))
  .handler(({ data }) => issueDemoToken(data.role));
