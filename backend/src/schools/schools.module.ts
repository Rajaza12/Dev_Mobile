import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { PrismaModule } from "../prisma/prisma.module";
import { SchoolMembershipGuard } from "./school-membership.guard";
import { SchoolsController } from "./schools.controller";
import { SchoolsService } from "./schools.service";

@Module({
  imports: [JwtModule.register({}), PrismaModule],
  controllers: [SchoolsController],
  providers: [SchoolsService, AccessTokenGuard, SchoolMembershipGuard],
})
export class SchoolsModule {}
