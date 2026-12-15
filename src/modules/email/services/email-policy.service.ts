import { PolicyError } from "@/shared/errors/policy-error";
import { clubPassSubject } from "@/shared/templates/qmenut/club-pass-email";
import { reservationLocale } from "@/shared/templates/qmenut/reservation-email";

import type { ProductConfig, RuntimeConfig, SenderProfile } from "@/config/runtime";
import type { SendEmailRequest } from "@/modules/email/schemas/send-email.schema";

export interface ResolvedEmailPolicy {
  from: SenderProfile;
  product: ProductConfig;
  replyTo?: string;
  subject: string;
  to: string;
}

export function resolveEmailPolicy(
  config: RuntimeConfig,
  productId: string,
  payload: SendEmailRequest,
): ResolvedEmailPolicy {
  const product = config.products[productId];

  if (!product) {
    throw new PolicyError("PRODUCT_NOT_ALLOWED", "Product is not configured");
  }

  if (!product.allowedTemplates.includes(payload.template)) {
    throw new PolicyError("TEMPLATE_NOT_ALLOWED", "Template is not allowed for this product");
  }

  if (!product.allowedFromProfiles.includes(payload.fromProfile)) {
    throw new PolicyError(
      "SENDER_PROFILE_NOT_ALLOWED",
      "Sender profile is not allowed for this product",
    );
  }

  const from = config.senderProfiles[payload.fromProfile];

  if (!from) {
    throw new PolicyError("SENDER_NOT_ALLOWED", "Sender is not allowed");
  }

  if (
    payload.template === "reservation-booked" ||
    payload.template === "reservation-reminder" ||
    payload.template === "reservation-cancelled"
  ) {
    const subject =
      product.subjects.reservations?.[payload.template]?.[reservationLocale(payload.data.locale)];
    if (!subject) {
      throw new PolicyError(
        "RESERVATION_SUBJECT_NOT_CONFIGURED",
        "Reservation subject is not configured",
      );
    }
    return { from, product, subject, to: payload.to };
  }

  if (payload.template === "otp") {
    return {
      from,
      product,
      subject: product.subjects.otp,
      to: payload.to,
    };
  }

  if (payload.template === "analytics-digest") {
    if (!product.subjects.analyticsDigest) {
      throw new PolicyError("DIGEST_SUBJECT_NOT_CONFIGURED", "Digest subject is not configured");
    }

    // El destinatario lo aporta la llamada; el asunto siempre lo fija la política.
    return {
      from,
      product,
      subject: product.subjects.analyticsDigest,
      to: payload.to,
    };
  }

  if (payload.template === "quote-request") {
    const recipient = product.quoteRecipient ?? product.contactRecipient;
    if (!recipient) {
      throw new PolicyError("QUOTE_RECIPIENT_NOT_CONFIGURED", "Quote recipient is not configured");
    }
    if (!product.subjects.quoteRequest) {
      throw new PolicyError("QUOTE_SUBJECT_NOT_CONFIGURED", "Quote subject is not configured");
    }
    return {
      from,
      product,
      replyTo: payload.replyTo,
      subject: product.subjects.quoteRequest,
      to: recipient,
    };
  }

  if (payload.template === "referral-access") {
    const subject = product.subjects.referralAccess?.[payload.data.purpose];
    if (!subject) {
      throw new PolicyError(
        "REFERRAL_SUBJECT_NOT_CONFIGURED",
        "Referral subject is not configured",
      );
    }

    return { from, product, subject, to: payload.to };
  }

  if (payload.template === "onboarding-invite" || payload.template === "onboarding-submitted") {
    const subject =
      payload.template === "onboarding-invite"
        ? product.subjects.onboardingInvite
        : product.subjects.onboardingSubmitted;
    if (!subject)
      throw new PolicyError("TRIAL_SUBJECT_NOT_CONFIGURED", "Onboarding subject is not configured");
    return { from, product, subject, to: payload.to };
  }

  if (payload.template === "signup-alert") {
    if (!product.subjects.signupAlert)
      throw new PolicyError(
        "TRIAL_SUBJECT_NOT_CONFIGURED",
        "Signup alert subject is not configured",
      );
    return { from, product, subject: product.subjects.signupAlert, to: payload.to };
  }

  if (payload.template === "trial-welcome") {
    if (!product.subjects.trialWelcome)
      throw new PolicyError(
        "TRIAL_SUBJECT_NOT_CONFIGURED",
        "Trial welcome subject is not configured",
      );
    return { from, product, subject: product.subjects.trialWelcome, to: payload.to };
  }

  // The subject names the restaurant, so it comes from the template rather than the product config.
  if (payload.template === "club-pass") {
    return { from, product, subject: clubPassSubject(payload.data), to: payload.to };
  }

  if (payload.template === "trial-notice") {
    const subject = product.subjects.trialNotice?.[payload.data.kind];
    if (!subject) {
      throw new PolicyError(
        "TRIAL_SUBJECT_NOT_CONFIGURED",
        "Trial notice subject is not configured",
      );
    }

    return { from, product, subject, to: payload.to };
  }

  if (payload.template === "user-invite") {
    if (!product.subjects.userInvite) {
      throw new PolicyError("INVITE_SUBJECT_NOT_CONFIGURED", "Invite subject is not configured");
    }

    return {
      from,
      product,
      subject: product.subjects.userInvite,
      to: payload.to,
    };
  }

  if (!product.contactRecipient) {
    throw new PolicyError(
      "CONTACT_RECIPIENT_NOT_CONFIGURED",
      "Contact recipient is not configured",
    );
  }

  return {
    from,
    product,
    replyTo: payload.replyTo,
    subject: product.subjects.contactForm,
    to: product.contactRecipient,
  };
}
