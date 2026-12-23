import { NextFunction, Request, Response } from "express";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  const status = res.statusCode !== 200 ? res.statusCode : 500;

  res.status(status).json({
    message: err.message || "Internal server error",
  });
}
