import { Expose } from 'class-transformer';
import { City, RentalType } from '../../../types/index.js';

export class OfferPreviewRdo {
  @Expose()
  public id: string;

  @Expose()
  public name: string;

  @Expose()
  public type: RentalType;

  @Expose()
  public price: number;

  @Expose()
  public isFavorite: boolean;

  @Expose()
  public date: Date;

  @Expose()
  public city: City;

  @Expose()
  public preview: string;

  @Expose()
  public isPremium: boolean;

  @Expose()
  public rating: number;

  @Expose()
  public commentCount: number;
}
