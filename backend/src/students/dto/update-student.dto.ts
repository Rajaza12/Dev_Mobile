import { PartialType, PickType } from "@nestjs/swagger";
import { IsBoolean, IsOptional } from "class-validator";
import { CreateStudentDto } from "./create-student.dto";

export class UpdateStudentDto extends PartialType(
  PickType(CreateStudentDto, [
    "firstName",
    "lastName",
    "birthDate",
    "gender",
    "levelId",
  ] as const),
) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
