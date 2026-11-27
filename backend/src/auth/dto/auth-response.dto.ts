import { ApiProperty } from "@nestjs/swagger";
import { MembershipRole } from "@prisma/client";

export class MembershipResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  schoolId!: string;

  @ApiProperty()
  schoolName!: string;

  @ApiProperty({ enum: MembershipRole })
  role!: MembershipRole;
}

export class UserResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  fullName!: string;

  @ApiProperty({ type: [MembershipResponseDto] })
  memberships!: MembershipResponseDto[];
}

export class TokenResponseDto {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty()
  refreshToken!: string;

  @ApiProperty({ example: 900 })
  expiresIn!: number;
}

export class LoginResponseDto extends TokenResponseDto {
  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;
}

export class UserEnvelopeResponseDto {
  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;
}

export class MessageResponseDto {
  @ApiProperty({
    example:
      "Si un compte correspondant existe, les instructions ont été envoyées.",
  })
  message!: string;
}
