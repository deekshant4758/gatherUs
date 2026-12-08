import type { AdminUser, Organization } from "@prisma/client";
import type { SessionPayload } from "../lib/auth";

declare global {
  namespace Express {
    interface Request {
      auth?: SessionPayload;
      organization?: Organization;
      admin?: AdminUser;
    }
  }
}

export {};
