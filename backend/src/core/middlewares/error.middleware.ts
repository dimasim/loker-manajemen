import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../errors/app.error';

interface BodyParserHttpError extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
  body?: unknown;
}

export class ErrorMiddleware {
  public static handle(
    err: Error,
    req: Request,
    res: Response,
    _next: NextFunction
  ): void {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        status: err.statusCode >= 500 ? 'error' : 'fail',
        message: err.message,
      });
      return;
    }

    const parserErr = err as BodyParserHttpError;

    // Body JSON rusak dari express.json()
    if (
      parserErr?.type === 'entity.parse.failed' ||
      (err instanceof SyntaxError &&
        (parserErr.status === 400 || parserErr.statusCode === 400) &&
        'body' in parserErr)
    ) {
      res.status(400).json({
        status: 'fail',
        message: 'Format JSON pada body request tidak valid.',
      });
      return;
    }

    // Payload melebihi limit express.json({ limit: '50kb' })
    if (parserErr?.type === 'entity.too.large' || parserErr?.status === 413) {
      res.status(413).json({
        status: 'fail',
        message: 'Ukuran payload melebihi batas maksimum yang diizinkan.',
      });
      return;
    }

    // Pemetaan error operasional Prisma agar tidak bocor menjadi HTTP 500
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      switch (err.code) {
        case 'P2002':
          res.status(409).json({
            status: 'fail',
            message: 'Data sudah terdaftar atau melanggar batasan unik.',
          });
          return;
        case 'P2003':
          res.status(400).json({
            status: 'fail',
            message: 'Referensi data terkait tidak valid atau tidak ditemukan.',
          });
          return;
        case 'P2023':
          res.status(400).json({
            status: 'fail',
            message: 'Format parameter atau ID tidak valid.',
          });
          return;
        case 'P2025':
          res.status(404).json({
            status: 'fail',
            message: 'Data yang diminta tidak ditemukan.',
          });
          return;
        case 'P2000':
        case 'P2020':
          res.status(400).json({
            status: 'fail',
            message: 'Nilai input melebihi batas yang diizinkan.',
          });
          return;
      }
    }

    if (err instanceof Prisma.PrismaClientValidationError) {
      res.status(400).json({
        status: 'fail',
        message: 'Data input tidak sesuai dengan format yang diharapkan.',
      });
      return;
    }

    console.error('💥 Unhandled Exception:', err);
    res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan internal pada server.',
    });
  }

  public static handleNotFound(req: Request, res: Response): void {
    res.status(404).json({
      status: 'fail',
      message: `Rute ${req.method} ${req.originalUrl} tidak ditemukan`,
    });
  }
}
