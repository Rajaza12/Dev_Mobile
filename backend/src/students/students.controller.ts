import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { MembershipRole } from "@prisma/client";
import { AccessTokenGuard } from "../auth/access-token.guard";
import { SchoolContext } from "../schools/school-principal";
import { RequireRoles } from "../schools/roles.decorator";
import { SchoolMembershipGuard } from "../schools/school-membership.guard";
import type { SchoolPrincipal } from "../schools/school-principal";
import { CreateStudentDto } from "./dto/create-student.dto";
import { ListStudentsDto } from "./dto/list-students.dto";
import { UpdateStudentDto } from "./dto/update-student.dto";
import { StudentsService } from "./students.service";

const studentReaders = [
  MembershipRole.SUPER_ADMIN,
  MembershipRole.DIRECTOR,
  MembershipRole.ADMINISTRATOR,
  MembershipRole.ACCOUNTANT,
  MembershipRole.TEACHER,
  MembershipRole.PARENT,
];

const studentAdministrators = [
  MembershipRole.SUPER_ADMIN,
  MembershipRole.DIRECTOR,
  MembershipRole.ADMINISTRATOR,
];

@ApiTags("Students")
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, SchoolMembershipGuard)
@Controller("students")
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  @Get()
  @RequireRoles(...studentReaders)
  @ApiOperation({
    summary: "Lister les élèves accessibles dans l’établissement actif",
  })
  @ApiQuery({ name: "page", required: false, type: Number, example: 1 })
  @ApiQuery({ name: "limit", required: false, type: Number, example: 20 })
  @ApiQuery({ name: "search", required: false, type: String })
  @ApiQuery({ name: "isActive", required: false, enum: ["true", "false"] })
  @ApiResponse({
    status: 200,
    description: "Page d’élèves et métadonnées de pagination.",
  })
  list(
    @SchoolContext() principal: SchoolPrincipal,
    @Query() query: ListStudentsDto,
  ) {
    return this.students.list(principal, query);
  }

  @Get(":id")
  @RequireRoles(...studentReaders)
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOperation({ summary: "Lire une fiche élève accessible" })
  @ApiResponse({ status: 200, description: "Fiche élève." })
  @ApiResponse({ status: 404, description: "Élève introuvable." })
  getById(
    @SchoolContext() principal: SchoolPrincipal,
    @Param("id", new ParseUUIDPipe()) studentId: string,
  ) {
    return this.students.getById(principal, studentId);
  }

  @Post()
  @RequireRoles(...studentAdministrators)
  @ApiOperation({
    summary: "Créer un dossier élève avec matricule automatique",
  })
  @ApiResponse({ status: 201, description: "Élève créé." })
  create(
    @SchoolContext() principal: SchoolPrincipal,
    @Body() input: CreateStudentDto,
  ) {
    return this.students.create(principal, input);
  }

  @Patch(":id")
  @RequireRoles(...studentAdministrators)
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOperation({ summary: "Modifier ou désactiver une fiche élève" })
  @ApiResponse({ status: 200, description: "Fiche modifiée." })
  @ApiResponse({ status: 404, description: "Élève introuvable." })
  update(
    @SchoolContext() principal: SchoolPrincipal,
    @Param("id", new ParseUUIDPipe()) studentId: string,
    @Body() input: UpdateStudentDto,
  ) {
    return this.students.update(principal, studentId, input);
  }
}
