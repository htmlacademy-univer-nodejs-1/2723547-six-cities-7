import { Expose, Transform } from 'class-transformer';
import { DEFAULT_AVATAR } from '../user.constant.js';

export class UserRdo {
  @Expose()
  public name: string;

  @Expose()
  public email: string;

  @Expose()
  @Transform(({ value }) => value || DEFAULT_AVATAR)
  public avatar: string;

  @Expose()
  public type: string;
}
