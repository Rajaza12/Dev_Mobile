import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { MembershipRole } from "@prisma/client";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { RequireRoles } from "./roles.decorator";
import { SchoolContext } from "./school-principal";
import { SchoolMembershipGuard } from "./school-membership.guard";
import type { SchoolPrincipal } from "./school-principal";
import { CreateSchoolDto } from "./dto/create-school.dto";
import { SchoolsService } from "./schools.service";

@ApiTags("Schools")
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, SchoolMembershipGuard)
@Controller("schools")
@RequireRoles(MembershipRole.SUPER_ADMIN)
export class SchoolsController {
  constructor(private readonly schools: SchoolsService) {}

  @Get()
  @ApiOperation({ summary: "Lister tous les établissements" })
  @ApiResponse({ status: 200, description: "Établissements accessibles au super-admin." })
  list() {
    return this.schools.list();
  }

  @Post()
  @ApiOperation({
    summary: "Créer un établissement et donner accès au super-admin",
  })
  @ApiResponse({ status: 201, description: "Établissement créé." })
  @ApiResponse({ status: 409, description: "Identifiant déjà utilisé." })
  create(
    @SchoolContext() principal: SchoolPrincipal,
    @Body() input: CreateSchoolDto,
  ) {
    return this.schools.create(principal, input);
  }
}
