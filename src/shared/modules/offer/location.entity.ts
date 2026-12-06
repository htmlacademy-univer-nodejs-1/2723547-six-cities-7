import { modelOptions, prop } from '@typegoose/typegoose';
import { Coordinates } from '../../types/index.js';

@modelOptions({
  schemaOptions: {
    _id: false,
  },
})
export class LocationEntity implements Coordinates {
  @prop({ required: true })
  public latitude!: number;

  @prop({ required: true })
  public longitude!: number;
}
