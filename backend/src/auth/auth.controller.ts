import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { AccessTokenGuard } from "./access-token.guard";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import type { AuthPrincipal } from "./auth-principal";
import { ChangePasswordDto } from "./dto/change-password.dto";
import {
  LoginResponseDto,
  MessageResponseDto,
  TokenResponseDto,
  UserEnvelopeResponseDto,
} from "./dto/auth-response.dto";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { LoginDto } from "./dto/login.dto";
import { RefreshDto } from "./dto/refresh.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";

@ApiTags("Authentication")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: "Ouvrir une session" })
  @ApiResponse({
    status: 200,
    description: "Jetons et profil avec memberships actifs.",
    type: LoginResponseDto,
  })
  @ApiResponse({ status: 401, description: "Identifiants invalides." })
  @ApiBody({ type: LoginDto })
  login(@Body() input: LoginDto) {
    return this.auth.login(input);
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: "Renouveler et faire tourner les jetons" })
  @ApiBody({ type: RefreshDto })
  @ApiResponse({
    status: 200,
    description: "Nouveaux jetons.",
    type: TokenResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: "Refresh token invalide ou expiré.",
  })
  refresh(@Body() input: RefreshDto) {
    return this.auth.refresh(input);
  }

  @Get("me")
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Lire le profil et les memberships actifs" })
  @ApiResponse({
    status: 200,
    description: "Profil authentifié.",
    type: UserEnvelopeResponseDto,
  })
  @ApiResponse({ status: 401, description: "Access token invalide." })
  me(@CurrentUser() principal: AuthPrincipal) {
    return this.auth.getCurrentUser(principal.userId);
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Révoquer la session courante" })
  @ApiBody({ type: RefreshDto })
  @ApiResponse({ status: 204, description: "Session révoquée." })
  logout(@CurrentUser() principal: AuthPrincipal, @Body() _input: RefreshDto) {
    return this.auth.logout(principal);
  }

  @Post("forgot-password")
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary:
      "Demander un lien de réinitialisation sans révéler l’existence du compte",
  })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({
    status: 202,
    description: "Même réponse pour les adresses inconnues ou connues.",
    type: MessageResponseDto,
  })
  async forgotPassword(@Body() input: ForgotPasswordDto) {
    await this.auth.requestPasswordReset(input);
    return {
      message:
        "Si un compte correspondant existe, les instructions ont été envoyées.",
    };
  }

  @Post("reset-password")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: "Consommer un lien et définir un nouveau mot de passe",
  })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({ status: 204, description: "Mot de passe réinitialisé." })
  @ApiResponse({
    status: 400,
    description: "Jeton invalide, expiré ou réutilisé.",
  })
  resetPassword(@Body() input: ResetPasswordDto) {
    return this.auth.resetPassword(input);
  }

  @Post("change-password")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Changer le mot de passe de la session" })
  @ApiBody({ type: ChangePasswordDto })
  @ApiResponse({ status: 204, description: "Mot de passe modifié." })
  @ApiResponse({ status: 400, description: "Mot de passe actuel incorrect." })
  changePassword(
    @CurrentUser() principal: AuthPrincipal,
    @Body() input: ChangePasswordDto,
  ) {
    return this.auth.changePassword(principal, input);
  }
}
