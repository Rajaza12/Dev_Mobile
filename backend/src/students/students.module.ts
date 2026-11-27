import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { SchoolMembershipGuard } from "../schools/school-membership.guard";
import { StudentsController } from "./students.controller";
import { StudentsService } from "./students.service";

@Module({
  imports: [JwtModule.register({})],
  controllers: [StudentsController],
  providers: [StudentsService, AccessTokenGuard, SchoolMembershipGuard],
})
export class StudentsModule {}
