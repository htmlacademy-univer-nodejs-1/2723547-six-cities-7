import { inject, injectable } from 'inversify';
import { Request, Response } from 'express';
import {
  BaseController,
  DocumentExistsMiddleware,
  HttpError,
  HttpMethod,
  PrivateRouteMiddleware,
  RequestBody,
  RequestParams,
  ValidateDtoMiddleware,
  ValidateObjectIdMiddleware
} from '../../libs/rest/index.js';
import { Logger } from '../../libs/logger/index.js';
import { Component } from '../../types/index.js';
import { isAvailableCity } from '../../../guards/index.js';
import { OfferService } from './offer-service.interface.js';
import { CommentService } from '../comment/index.js';
import { CommentRdo } from '../comment/index.js';
import { fillDTO } from '../../helpers/index.js';
import { OfferRdo } from './rdo/offer.rdo.js';
import { OfferPreviewRdo } from './rdo/offer-preview.rdo.js';
import { CreateOfferRequest } from './create-offer-request.type.js';
import { UpdateOfferRequest } from './update-offer-request.type.js';
import { CreateOfferDto } from './dto/create-offer.dto.js';
import { UpdateOfferDto } from './dto/update-offer.dto.js';
import { StatusCodes } from 'http-status-codes';
import { getAuthenticatedUserId } from '../auth/index.js';

const DEFAULT_OFFER_COUNT = 60;

@injectable()
export class OfferController extends BaseController {
  constructor(
    @inject(Component.Logger) protected readonly logger: Logger,
    @inject(Component.OfferService) private readonly offerService: OfferService,
    @inject(Component.CommentService) private readonly commentService: CommentService,
  ) {
    super(logger);
    this.logger.info('Register routes for OfferController…');

    this.addRoute({ path: '/', method: HttpMethod.Get, handler: this.index });
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Get,
      handler: this.show,
      middlewares: [
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId'),
      ],
    });
    this.addRoute({
      path: '/:offerId/comments',
      method: HttpMethod.Get,
      handler: this.getComments,
      middlewares: [
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId'),
      ],
    });
    this.addRoute({
      path: '/',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateDtoMiddleware(CreateOfferDto),
      ],
    });
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Put,
      handler: this.update,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new ValidateDtoMiddleware(UpdateOfferDto),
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
    this.addRoute({ path: '/premium/:city', method: HttpMethod.Get, handler: this.premium });
  }

  public async index(
    { query, tokenPayload }: Request<RequestParams, RequestBody, unknown, { count?: string }>,
    res: Response,
  ): Promise<void> {
    const parsedCount = query.count === undefined
      ? DEFAULT_OFFER_COUNT
      : Number(query.count);

    if (!Number.isInteger(parsedCount) || parsedCount < 1) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'count must be a positive integer', 'OfferController');
    }

    const offers = await this.offerService.find(
      parsedCount,
      tokenPayload?.id,
    );
    const responseData = fillDTO(OfferPreviewRdo, offers);
    this.ok(res, responseData);
  }

  public async show(
    { params, tokenPayload }: Request<RequestParams, RequestBody, unknown>,
    res: Response,
  ): Promise<void> {
    const offer = await this.offerService.findById(params.offerId as string, tokenPayload?.id);
    const responseData = fillDTO(OfferRdo, offer);
    this.ok(res, responseData);
  }

  public async create(
    { body, tokenPayload }: CreateOfferRequest,
    res: Response,
  ): Promise<void> {
    const userId = getAuthenticatedUserId(tokenPayload);
    const result = await this.offerService.create({
      ...body,
      author: userId,
    });
    const offer = await this.offerService.findById(result.id, userId);
    const responseData = fillDTO(OfferRdo, offer);
    this.created(res, responseData);
  }

  public async update(
    { params, body, tokenPayload }: UpdateOfferRequest,
    res: Response,
  ): Promise<void> {
    const offerId = params.offerId as string;
    const userId = getAuthenticatedUserId(tokenPayload);
    await this.ensureOfferOwner(offerId, userId);
    const offer = await this.offerService.updateById(offerId, body, userId);
    const responseData = fillDTO(OfferRdo, offer);
    this.ok(res, responseData);
  }

  public async delete(
    { params, tokenPayload }: Request<RequestParams, RequestBody, unknown>,
    res: Response,
  ): Promise<void> {
    const offerId = params.offerId as string;
    await this.ensureOfferOwner(offerId, getAuthenticatedUserId(tokenPayload));
    const offer = await this.offerService.deleteById(offerId);
    this.noContent(res, offer);
  }

  public async premium(
    { params, tokenPayload }: Request<RequestParams, RequestBody, unknown>,
    res: Response,
  ): Promise<void> {
    const city = params.city;

    if (typeof city !== 'string' || !isAvailableCity(city)) {
      throw new HttpError(StatusCodes.NOT_FOUND, `City «${city}» is not supported`, 'OfferController');
    }

    const offers = await this.offerService.findPremiumByCity(city, tokenPayload?.id);
    const responseData = fillDTO(OfferPreviewRdo, offers);
    this.ok(res, responseData);
  }

  public async getComments(
    { params }: Request<RequestParams, RequestBody, unknown>,
    res: Response,
  ): Promise<void> {
    const comments = await this.commentService.findByOfferId(params.offerId as string);
    const responseData = fillDTO(CommentRdo, comments);
    this.ok(res, responseData);
  }

  private async ensureOfferOwner(offerId: string, userId: string): Promise<void> {
    const offer = await this.offerService.findById(offerId, userId);

    if (!offer || offer.author !== userId) {
      throw new HttpError(
        StatusCodes.FORBIDDEN,
        'You can only modify your own offers',
        'OfferController',
      );
    }
  }
}
