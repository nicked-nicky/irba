import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";

export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ error: "Не найдено", path: req.path });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: "Ошибка валидации", details: err.issues });
    return;
  }

  console.error("[api] unhandled error", err);
  res.status(500).json({ error: "Внутренняя ошибка сервера" });
};
