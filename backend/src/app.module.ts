import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import * as Joi from "joi";
import { AuthModule } from "./auth/auth.module";
import { PrismaModule } from "./prisma/prisma.module";
import { SchoolsModule } from "./schools/schools.module";
import { StudentsModule } from "./students/students.module";

const smtpSetting = Joi.string().allow("");
const environmentSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid("development", "test", "production")
    .default("development"),
  PORT: Joi.number().port().default(3000),
  DATABASE_URL: Joi.string().required(),
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_TTL_SECONDS: Joi.number().integer().min(60).default(900),
  JWT_REFRESH_TTL_SECONDS: Joi.number().integer().min(3600).default(2_592_000),
  PASSWORD_RESET_TTL_MINUTES: Joi.number()
    .integer()
    .min(5)
    .max(1440)
    .default(30),
  PASSWORD_RESET_URL: Joi.when("NODE_ENV", {
    is: "production",
    then: Joi.string().uri({ allowRelative: false }).required(),
    otherwise: Joi.string()
      .uri({ allowRelative: false })
      .default("gestion-scolaire://reset-password"),
  }),
  CORS_ORIGINS: Joi.string().allow("").default(""),
  SMTP_HOST: Joi.when("NODE_ENV", {
    is: "production",
    then: Joi.string().required(),
    otherwise: smtpSetting.default(""),
  }),
  SMTP_PORT: Joi.number().port().default(587),
  SMTP_SECURE: Joi.boolean().truthy("true").falsy("false").default(false),
  SMTP_USER: Joi.when("NODE_ENV", {
    is: "production",
    then: Joi.string().required(),
    otherwise: smtpSetting.default(""),
  }),
  SMTP_PASSWORD: Joi.when("NODE_ENV", {
    is: "production",
    then: Joi.string().min(1).required(),
    otherwise: smtpSetting.default(""),
  }),
  SMTP_FROM: Joi.when("NODE_ENV", {
    is: "production",
    then: Joi.string().required(),
    otherwise: Joi.string()
      .required()
      .default("Gestion Scolaire <no-reply@example.ma>"),
  }),
}).custom((values, helpers) => {
  if (values.JWT_ACCESS_SECRET === values.JWT_REFRESH_SECRET) {
    return helpers.error("any.invalid");
  }
  return values;
});

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: environmentSchema,
    }),
    JwtModule.register({}),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    SchoolsModule,
    StudentsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
