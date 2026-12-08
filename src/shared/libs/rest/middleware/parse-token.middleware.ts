import { NextFunction, Request, Response } from 'express';
import { jwtVerify } from 'jose';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { StatusCodes } from 'http-status-codes';
import { Middleware } from './middleware.interface.js';
import { HttpError } from '../errors/index.js';
import { TokenPayloadDto } from '../../../modules/auth/index.js';

export class ParseTokenMiddleware implements Middleware {
  constructor(private readonly jwtSecret: string) {}

  public async execute(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const authorization = req.headers.authorization;

    if (!authorization) {
      return next();
    }

    const match = /^Bearer\s+(\S+)$/i.exec(authorization);

    if (!match) {
      return next(new HttpError(StatusCodes.UNAUTHORIZED, 'Invalid authorization header', 'ParseTokenMiddleware'));
    }

    let payload: unknown;

    try {
      ({ payload } = await jwtVerify(match[1], new TextEncoder().encode(this.jwtSecret)));
    } catch {
      return next(new HttpError(StatusCodes.UNAUTHORIZED, 'Invalid token', 'ParseTokenMiddleware'));
    }

    if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
      return next(new HttpError(StatusCodes.UNAUTHORIZED, 'Invalid token', 'ParseTokenMiddleware'));
    }

    const tokenPayload = plainToInstance(TokenPayloadDto, payload);
    const errors = await validate(tokenPayload, { whitelist: true });

    if (errors.length > 0) {
      return next(new HttpError(StatusCodes.UNAUTHORIZED, 'Invalid token', 'ParseTokenMiddleware'));
    }

    req.tokenPayload = tokenPayload;
    return next();
  }
}
