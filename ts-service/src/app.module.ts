import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";

import { AuthModule } from "./auth/auth.module";
import { getTypeOrmOptions } from "./config/typeorm.options";
import { HealthModule } from "./health/health.module";
import { LlmModule } from "./llm/llm.module";
import { QueueModule } from "./queue/queue.module";
import { SampleModule } from "./sample/sample.module";
import { CandidateModule } from './candidate/candidate.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>("DATABASE_URL");

        if (!databaseUrl) {
          throw new Error("DATABASE_URL environment variable is not set.");
        }

        return getTypeOrmOptions(databaseUrl);
      },
    }),
    AuthModule,
    HealthModule,
    QueueModule,
    LlmModule,
    SampleModule,
    CandidateModule,
  ],
})
export class AppModule {}
