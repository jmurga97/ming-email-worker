import { contactFormEmailDataSchema, renderContactFormEmail } from "./ming/contact-form-email";
import { otpEmailDataSchema, renderOtpEmail } from "./ming/otp-email";
import { quoteRequestEmailDataSchema, renderQuoteRequestEmail } from "./ming/quote-request-email";
import {
  analyticsDigestEmailDataSchema,
  renderQmenutAnalyticsDigestEmail,
} from "./qmenut/analytics-digest-email";
import { clubPassEmailDataSchema, renderClubPassEmail } from "./qmenut/club-pass-email";
import { onboardingEmailDataSchema, renderOnboardingEmail } from "./qmenut/onboarding-email";
import { renderQmenutOtpEmail } from "./qmenut/otp-email";
import {
  referralAccessEmailDataSchema,
  renderReferralAccessEmail,
} from "./qmenut/referral-access-email";
import { reservationEmailDataSchema, renderReservationEmail } from "./qmenut/reservation-email";
import { renderTrialNoticeEmail, trialNoticeEmailDataSchema } from "./qmenut/trial-notice-email";
import {
  renderSignupAlertEmail,
  renderTrialWelcomeEmail,
  signupAlertEmailDataSchema,
  trialWelcomeEmailDataSchema,
} from "./qmenut/trial-welcome-email";
import { renderUserInviteEmail, userInviteEmailDataSchema } from "./qmenut/user-invite-email";

import type { RenderedEmail } from "./types";
import type { ProductConfig } from "@/config/runtime";
import type { SendEmailRequest } from "@/modules/email/schemas/send-email.schema";

export const registeredTemplates = {
  "reservation-booked": {
    dataSchema: reservationEmailDataSchema,
    render: renderReservationEmail,
  },
  "reservation-reminder": {
    dataSchema: reservationEmailDataSchema,
    render: renderReservationEmail,
  },
  "reservation-cancelled": {
    dataSchema: reservationEmailDataSchema,
    render: renderReservationEmail,
  },
  "analytics-digest": {
    dataSchema: analyticsDigestEmailDataSchema,
    render: renderQmenutAnalyticsDigestEmail,
  },
  "contact-form": {
    dataSchema: contactFormEmailDataSchema,
    render: renderContactFormEmail,
  },
  otp: {
    dataSchema: otpEmailDataSchema,
    render: renderOtpEmail,
  },
  "quote-request": {
    dataSchema: quoteRequestEmailDataSchema,
    render: renderQuoteRequestEmail,
  },
  "user-invite": {
    dataSchema: userInviteEmailDataSchema,
    render: renderUserInviteEmail,
  },
  "referral-access": {
    dataSchema: referralAccessEmailDataSchema,
    render: renderReferralAccessEmail,
  },
  "onboarding-invite": { dataSchema: onboardingEmailDataSchema, render: renderOnboardingEmail },
  "onboarding-submitted": { dataSchema: onboardingEmailDataSchema, render: renderOnboardingEmail },
  "trial-welcome": { dataSchema: trialWelcomeEmailDataSchema, render: renderTrialWelcomeEmail },
  "signup-alert": { dataSchema: signupAlertEmailDataSchema, render: renderSignupAlertEmail },
  "trial-notice": {
    dataSchema: trialNoticeEmailDataSchema,
    render: renderTrialNoticeEmail,
  },
  "club-pass": { dataSchema: clubPassEmailDataSchema, render: renderClubPassEmail },
} as const;

export async function renderRegisteredTemplate(
  payload: SendEmailRequest,
  product: ProductConfig,
  productId: string,
): Promise<RenderedEmail> {
  switch (payload.template) {
    case "reservation-booked":
    case "reservation-reminder":
    case "reservation-cancelled":
      return renderReservationEmail({
        branding: product.branding,
        template: payload.template,
        data: payload.data,
      });
    case "otp":
      return (productId === "qmenut" ? renderQmenutOtpEmail : registeredTemplates.otp.render)({
        branding: product.branding,
        otp: payload.data.otp,
        expiresIn: payload.data.expiresIn,
      });
    case "analytics-digest":
      return renderQmenutAnalyticsDigestEmail({
        branding: product.branding,
        data: payload.data,
      });
    case "contact-form":
      return registeredTemplates["contact-form"].render({
        branding: product.branding,
        name: payload.data.name,
        email: payload.data.email,
        fields: payload.data.fields,
        message: payload.data.message,
      });
    case "quote-request":
      return registeredTemplates["quote-request"].render({
        branding: product.branding,
        email: payload.data.email,
        fields: payload.data.fields,
        items: payload.data.items,
        name: payload.data.name,
        phone: payload.data.phone,
      });
    case "user-invite":
      return renderUserInviteEmail({
        branding: product.branding,
        data: payload.data,
      });
    case "referral-access":
      return renderReferralAccessEmail({
        branding: product.branding,
        data: payload.data,
      });
    case "onboarding-invite":
    case "onboarding-submitted":
      return renderOnboardingEmail({
        branding: product.branding,
        data: payload.data,
        template: payload.template,
      });
    case "trial-welcome":
      return renderTrialWelcomeEmail({ branding: product.branding, data: payload.data });
    case "signup-alert":
      return renderSignupAlertEmail({ branding: product.branding, data: payload.data });
    case "club-pass":
      return renderClubPassEmail({ branding: product.branding, data: payload.data });
    case "trial-notice":
      return renderTrialNoticeEmail({
        branding: product.branding,
        data: payload.data,
      });
  }
}
