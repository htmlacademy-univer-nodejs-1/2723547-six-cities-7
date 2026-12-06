import { config } from 'dotenv';
import { existsSync } from 'node:fs';
import { inject, injectable } from 'inversify';
import { Config } from './config.interface.js';
import { Logger } from '../logger/index.js';
import { configRestSchema, RestSchema } from './rest.schema.js';
import { Component } from '../../types/index.js';

const REQUIRED_SETTINGS = ['SALT', 'DB_USER', 'DB_PASSWORD', 'JWT_SECRET', 'UPLOAD_DIRECTORY'] as const;

@injectable()
export class RestConfig implements Config<RestSchema> {
  private readonly config: RestSchema;

  constructor(
    @inject(Component.Logger) private readonly logger: Logger
  ) {
    const parsedOutput = config();

    if (parsedOutput.error && existsSync('.env')) {
      throw new Error('Can\'t read .env file. Perhaps the file does not exists.');
    }

    configRestSchema.load({});
    configRestSchema.validate({ allowed: 'strict', output: this.logger.info });

    this.config = configRestSchema.getProperties();
    const missingSettings = REQUIRED_SETTINGS.filter((setting) => !this.config[setting]);

    if (missingSettings.length > 0) {
      throw new Error(`Required environment variables are missing: ${missingSettings.join(', ')}`);
    }

    this.logger.info('Environment configuration loaded');
  }

  public get<T extends keyof RestSchema>(key: T): RestSchema[T] {
    return this.config[key];
  }
}
