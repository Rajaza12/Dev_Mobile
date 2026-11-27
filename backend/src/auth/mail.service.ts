import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import nodemailer, { type Transporter } from "nodemailer";

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>("SMTP_HOST");
    const user = this.config.get<string>("SMTP_USER");
    const password = this.config.get<string>("SMTP_PASSWORD");

    this.transporter = host
      ? nodemailer.createTransport({
          host,
          port: this.config.get<number>("SMTP_PORT", 587),
          secure: this.config.get<boolean>("SMTP_SECURE", false),
          ...(user && password ? { auth: { user, pass: password } } : {}),
        })
      : null;
  }

  async sendPasswordReset(email: string, token: string): Promise<void> {
    const resetUrl = new URL(
      this.config.getOrThrow<string>("PASSWORD_RESET_URL"),
    );
    resetUrl.searchParams.set("token", token);

    if (!this.transporter) {
      this.logger.warn(
        `SMTP absent ; lien de réinitialisation local (développement uniquement) : ${resetUrl.toString()}`,
      );
      return;
    }

    await this.transporter.sendMail({
      from: this.config.getOrThrow<string>("SMTP_FROM"),
      to: email,
      subject: "Réinitialisation de votre mot de passe",
      text: `Pour définir un nouveau mot de passe, ouvrez ce lien avant son expiration : ${resetUrl.toString()}`,
    });
  }
}
