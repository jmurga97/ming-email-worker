import { z } from "@hono/zod-openapi";

import { createSuccessResponseSchema } from "@/shared/lib/http";
import { registeredTemplates } from "@/shared/templates/registry";

const identifierSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9][a-z0-9-]*$/);

const metadataSchema = z
  .object({
    requestId: z.string().trim().min(1).max(120).optional(),
    source: z.string().trim().min(1).max(80).optional(),
  })
  .strict();

const commonRequestFields = {
  fromProfile: identifierSchema,
  metadata: metadataSchema.optional(),
};

export const sendEmailQuerySchema = z
  .object({
    productId: identifierSchema,
  })
  .strict();

export const analyticsDigestSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("analytics-digest"),
    to: z.email().trim(),
    data: registeredTemplates["analytics-digest"].dataSchema,
  })
  .strict();

export const otpSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("otp"),
    to: z.email().trim(),
    data: registeredTemplates.otp.dataSchema,
  })
  .strict();

export const userInviteSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("user-invite"),
    to: z.email().trim(),
    data: registeredTemplates["user-invite"].dataSchema,
  })
  .strict();

export const referralAccessSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("referral-access"),
    to: z.email().trim(),
    data: registeredTemplates["referral-access"].dataSchema,
  })
  .strict();

export const onboardingInviteSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("onboarding-invite"),
    to: z.email().trim(),
    data: registeredTemplates["onboarding-invite"].dataSchema,
  })
  .strict();
export const onboardingSubmittedSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("onboarding-submitted"),
    to: z.email().trim(),
    data: registeredTemplates["onboarding-submitted"].dataSchema,
  })
  .strict();

export const trialWelcomeSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("trial-welcome"),
    to: z.email().trim(),
    data: registeredTemplates["trial-welcome"].dataSchema,
  })
  .strict();

export const signupAlertSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("signup-alert"),
    to: z.email().trim(),
    data: registeredTemplates["signup-alert"].dataSchema,
  })
  .strict();

export const trialNoticeSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("trial-notice"),
    to: z.email().trim(),
    data: registeredTemplates["trial-notice"].dataSchema,
  })
  .strict();

export const clubPassSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("club-pass"),
    to: z.email().trim(),
    data: registeredTemplates["club-pass"].dataSchema,
  })
  .strict();

export const contactFormSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("contact-form"),
    replyTo: z.email().trim(),
    data: registeredTemplates["contact-form"].dataSchema,
  })
  .strict()
  .superRefine((payload, context) => {
    if (payload.replyTo.toLowerCase() !== payload.data.email.toLowerCase()) {
      context.addIssue({
        code: "custom",
        message: "replyTo must match data.email",
        path: ["replyTo"],
      });
    }
  });

export const quoteRequestSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("quote-request"),
    replyTo: z.email().trim(),
    data: registeredTemplates["quote-request"].dataSchema,
  })
  .strict()
  .superRefine((payload, context) => {
    if (payload.replyTo.toLowerCase() !== payload.data.email.toLowerCase()) {
      context.addIssue({
        code: "custom",
        message: "replyTo must match data.email",
        path: ["replyTo"],
      });
    }
  });

export const reservationBookedSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("reservation-booked"),
    to: z.email().trim(),
    data: registeredTemplates["reservation-booked"].dataSchema,
  })
  .strict();

export const reservationReminderSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("reservation-reminder"),
    to: z.email().trim(),
    data: registeredTemplates["reservation-reminder"].dataSchema,
  })
  .strict();

export const reservationCancelledSendRequestSchema = z
  .object({
    ...commonRequestFields,
    template: z.literal("reservation-cancelled"),
    to: z.email().trim(),
    data: registeredTemplates["reservation-cancelled"].dataSchema,
  })
  .strict();

export const sendEmailRequestSchema = z
  .discriminatedUnion("template", [
    otpSendRequestSchema,
    analyticsDigestSendRequestSchema,
    contactFormSendRequestSchema,
    quoteRequestSendRequestSchema,
    userInviteSendRequestSchema,
    referralAccessSendRequestSchema,
    trialNoticeSendRequestSchema,
    clubPassSendRequestSchema,
    trialWelcomeSendRequestSchema,
    signupAlertSendRequestSchema,
    onboardingInviteSendRequestSchema,
    onboardingSubmittedSendRequestSchema,
    reservationBookedSendRequestSchema,
    reservationReminderSendRequestSchema,
    reservationCancelledSendRequestSchema,
  ])
  .openapi("SendEmailRequest");

export const sendEmailResponseDataSchema = z.object({
  messageId: z.string().min(1),
});

export const sendEmailResponseSchema = createSuccessResponseSchema(
  sendEmailResponseDataSchema,
).openapi("SendEmailResponse");

export type SendEmailRequest = z.infer<typeof sendEmailRequestSchema>;
export type OtpSendRequest = z.infer<typeof otpSendRequestSchema>;
export type AnalyticsDigestSendRequest = z.infer<typeof analyticsDigestSendRequestSchema>;
export type ContactFormSendRequest = z.infer<typeof contactFormSendRequestSchema>;
export type QuoteRequestSendRequest = z.infer<typeof quoteRequestSendRequestSchema>;
export type UserInviteSendRequest = z.infer<typeof userInviteSendRequestSchema>;
