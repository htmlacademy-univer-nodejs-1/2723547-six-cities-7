import { IsEmail, IsMongoId } from 'class-validator';

export class TokenPayloadDto {
  @IsMongoId()
  public id!: string;

  @IsEmail()
  public email!: string;
}
