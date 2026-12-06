import { inject, injectable } from 'inversify';
import { Request, Response } from 'express';
import {
  BaseController,
  DocumentExistsMiddleware,
  HttpMethod,
  PrivateRouteMiddleware,
  RequestBody,
  RequestParams,
  ValidateObjectIdMiddleware,
} from '../../libs/rest/index.js';
import { Logger } from '../../libs/logger/index.js';
import { Component } from '../../types/index.js';
import { OfferService } from './offer-service.interface.js';
import { fillDTO } from '../../helpers/index.js';
import { OfferRdo } from './rdo/offer.rdo.js';
import { OfferPreviewRdo } from './rdo/offer-preview.rdo.js';
import { getAuthenticatedUserId } from '../auth/index.js';

@injectable()
export class FavoriteController extends BaseController {
  constructor(
    @inject(Component.Logger) protected readonly logger: Logger,
    @inject(Component.OfferService) private readonly offerService: OfferService,
  ) {
    super(logger);
    this.logger.info('Register routes for FavoriteController…');

    this.addRoute({
      path: '/',
      method: HttpMethod.Get,
      handler: this.index,
      middlewares: [new PrivateRouteMiddleware()],
    });
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId'),
      ],
    });
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Delete,
      handler: this.delete,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId'),
      ],
    });
  }

  public async index(
    { tokenPayload }: Request,
    res: Response,
  ): Promise<void> {
    const offers = await this.offerService.findFavorites(getAuthenticatedUserId(tokenPayload));
    const responseData = fillDTO(OfferPreviewRdo, offers);
    this.ok(res, responseData);
  }

  public async create(
    { params, tokenPayload }: Request<RequestParams, RequestBody, unknown>,
    res: Response,
  ): Promise<void> {
    const offer = await this.offerService.updateFavoriteStatus(
      params.offerId as string,
      getAuthenticatedUserId(tokenPayload),
      true,
    );
    const responseData = fillDTO(OfferRdo, offer);
    this.ok(res, responseData);
  }

  public async delete(
    { params, tokenPayload }: Request<RequestParams, RequestBody, unknown>,
    res: Response,
  ): Promise<void> {
    const offer = await this.offerService.updateFavoriteStatus(
      params.offerId as string,
      getAuthenticatedUserId(tokenPayload),
      false,
    );
    const responseData = fillDTO(OfferRdo, offer);
    this.ok(res, responseData);
  }
}
