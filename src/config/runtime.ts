import { z } from "zod";

import emailPolicy from "@/config/email-policy.json";

import type { Bindings } from "@/config/types";

const templateNameSchema = z.enum([
  "analytics-digest",
  "contact-form",
  "otp",
  "quote-request",
  "user-invite",
  "reservation-booked",
  "reservation-reminder",
  "reservation-cancelled",
  "referral-access",
  "trial-notice",
  "club-pass",
  "trial-welcome",
  "signup-alert",
  "onboarding-invite",
  "onboarding-submitted",
]);

const reservationSubjectsSchema = z.partialRecord(
  z.enum(["reservation-booked", "reservation-reminder", "reservation-cancelled"]),
  z
    .object({ en: z.string().trim().min(1).max(200), es: z.string().trim().min(1).max(200) })
    .strict(),
);

const senderProfileSchema = z
  .object({
    email: z.email().trim(),
    name: z.string().trim().min(1).max(120),
  })
  .strict();

const productSchema = z
  .object({
    branding: z
      .object({
        name: z.string().trim().min(1).max(120),
        locale: z.enum(["en", "es"]),
      })
      .strict(),
    allowedTemplates: z.array(templateNameSchema).min(1),
    allowedFromProfiles: z.array(z.string().trim().min(1)).min(1),
    subjects: z
      .object({
        otp: z.string().trim().min(1).max(200),
        contactForm: z.string().trim().min(1).max(200),
        quoteRequest: z.string().trim().min(1).max(200).optional(),
        analyticsDigest: z.string().trim().min(1).max(200).optional(),
        userInvite: z.string().trim().min(1).max(200).optional(),
        onboardingInvite: z.string().trim().min(1).max(200).optional(),
        onboardingSubmitted: z.string().trim().min(1).max(200).optional(),
        trialWelcome: z.string().trim().min(1).max(200).optional(),
        signupAlert: z.string().trim().min(1).max(200).optional(),
        trialNotice: z
          .object({
            "trial-ending": z.string().trim().min(1).max(200),
            "trial-ended": z.string().trim().min(1).max(200),
            "plan-ending": z.string().trim().min(1).max(200),
            "plan-ended": z.string().trim().min(1).max(200),
          })
          .strict()
          .optional(),
        reservations: reservationSubjectsSchema.optional(),
        referralAccess: z
          .object({
            verify: z.string().trim().min(1).max(200),
            access: z.string().trim().min(1).max(200),
          })
          .strict()
          .optional(),
      })
      .strict(),
    contactRecipient: z.email().trim().optional(),
    quoteRecipient: z.email().trim().optional(),
  })
  .strict()
  .superRefine((product, context) => {
    for (const template of reservationSubjectsSchema.keyType.options) {
      if (
        product.allowedTemplates.includes(template) &&
        !product.subjects.reservations?.[template]
      ) {
        context.addIssue({
          code: "custom",
          message: `Subject is required when ${template} is enabled`,
          path: ["subjects", "reservations", template],
        });
      }
    }
    if (
      product.allowedTemplates.includes("contact-form") &&
      product.contactRecipient === undefined
    ) {
      context.addIssue({
        code: "custom",
        message: "contactRecipient is required when contact-form is enabled",
        path: ["contactRecipient"],
      });
    }
    if (
      product.allowedTemplates.includes("quote-request") &&
      product.quoteRecipient === undefined &&
      product.contactRecipient === undefined
    ) {
      context.addIssue({
        code: "custom",
        message: "quoteRecipient or contactRecipient is required when quote-request is enabled",
        path: ["quoteRecipient"],
      });
    }
    if (
      product.allowedTemplates.includes("quote-request") &&
      product.subjects.quoteRequest === undefined
    ) {
      context.addIssue({
        code: "custom",
        message: "subjects.quoteRequest is required when quote-request is enabled",
        path: ["subjects", "quoteRequest"],
      });
    }
    if (
      product.allowedTemplates.includes("analytics-digest") &&
      product.subjects.analyticsDigest === undefined
    ) {
      context.addIssue({
        code: "custom",
        message: "subjects.analyticsDigest is required when analytics-digest is enabled",
        path: ["subjects", "analyticsDigest"],
      });
    }
    if (
      product.allowedTemplates.includes("referral-access") &&
      product.subjects.referralAccess === undefined
    ) {
      context.addIssue({
        code: "custom",
        message: "subjects.referralAccess is required when referral-access is enabled",
        path: ["subjects", "referralAccess"],
      });
    }
    for (const [template, key] of [
      ["onboarding-invite", "onboardingInvite"],
      ["onboarding-submitted", "onboardingSubmitted"],
      ["signup-alert", "signupAlert"],
    ] as const) {
      if (product.allowedTemplates.includes(template) && !product.subjects[key])
        context.addIssue({
          code: "custom",
          message: `Subject is required when ${template} is enabled`,
          path: ["subjects", key],
        });
    }
    if (product.allowedTemplates.includes("trial-welcome") && !product.subjects.trialWelcome) {
      context.addIssue({
        code: "custom",
        message: "subjects.trialWelcome is required when trial-welcome is enabled",
        path: ["subjects", "trialWelcome"],
      });
    }
    if (
      product.allowedTemplates.includes("trial-notice") &&
      product.subjects.trialNotice === undefined
    ) {
      context.addIssue({
        code: "custom",
        message: "subjects.trialNotice is required when trial-notice is enabled",
        path: ["subjects", "trialNotice"],
      });
    }
    if (
      product.allowedTemplates.includes("user-invite") &&
      product.subjects.userInvite === undefined
    ) {
      context.addIssue({
        code: "custom",
        message: "subjects.userInvite is required when user-invite is enabled",
        path: ["subjects", "userInvite"],
      });
    }
  });

const runtimeConfigSchema = z
  .object({
    senderProfiles: z.record(z.string().trim().min(1), senderProfileSchema),
    products: z.record(z.string().trim().min(1), productSchema),
    nodeEnv: z.enum(["development", "test", "production"]),
    logLevel: z.enum(["debug", "info", "warn", "error"]),
  })
  .strict()
  .superRefine((config, context) => {
    for (const [productId, product] of Object.entries(config.products)) {
      for (const profileId of product.allowedFromProfiles) {
        if (config.senderProfiles[profileId] === undefined) {
          context.addIssue({
            code: "custom",
            message: `Unknown sender profile "${profileId}"`,
            path: ["products", productId, "allowedFromProfiles"],
          });
        }
      }
    }
  });

export type RuntimeConfig = z.infer<typeof runtimeConfigSchema>;
export type ProductConfig = RuntimeConfig["products"][string];
export type SenderProfile = RuntimeConfig["senderProfiles"][string];
export type TemplateName = z.infer<typeof templateNameSchema>;

export function parseRuntimeConfig(env: Bindings): RuntimeConfig {
  const result = runtimeConfigSchema.safeParse({
    ...emailPolicy,
    nodeEnv: env.NODE_ENV,
    logLevel: env.LOG_LEVEL,
  });

  if (!result.success) {
    throw new Error("Invalid Config");
  }

  return result.data;
}
