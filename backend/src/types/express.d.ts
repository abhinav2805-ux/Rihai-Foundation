import type { Auth } from "../services/session.service";

declare global {
  namespace Express {
    interface Request {
      auth?: Auth;
    }
  }
}
