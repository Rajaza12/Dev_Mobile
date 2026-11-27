import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ApiException } from "./api-exception";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (!(exception instanceof HttpException)) {
      this.logger.error(
        `Unhandled API error on ${request.method} ${request.path}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    if (exception instanceof ApiException) {
      response.status(status).json({
        code: exception.code,
        message: exception.message,
      });
      return;
    }

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const validationMessage =
        typeof body === "object" &&
        body !== null &&
        "message" in body &&
        Array.isArray(body.message)
          ? "Les données envoyées sont invalides."
          : typeof body === "object" &&
              body !== null &&
              "message" in body &&
              typeof body.message === "string"
            ? body.message
            : "La requête n’a pas abouti.";

      response.status(status).json({
        code:
          status === HttpStatus.TOO_MANY_REQUESTS
            ? "TOO_MANY_REQUESTS"
            : status === HttpStatus.BAD_REQUEST
              ? "VALIDATION_ERROR"
              : status === HttpStatus.UNAUTHORIZED
                ? "UNAUTHORIZED"
                : "HTTP_ERROR",
        message: validationMessage,
      });
      return;
    }

    response.status(status).json({
      code: "INTERNAL_SERVER_ERROR",
      message: "Une erreur interne est survenue.",
    });
  }
}
