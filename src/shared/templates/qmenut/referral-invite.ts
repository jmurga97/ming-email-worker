import { renderReferralInviteEmail } from "./referral-invite-email";
import { lightEmailPalette } from "../ming/light-styles";

/**
 * Controlled copy for QMenut referral campaigns, sent by Instantly. Versions are immutable once a
 * batch launches with them: change the copy by adding a version, never by editing one. Versions 1
 * and 2 use the light Ming frame; version 3 uses the React Email template.
 */
export const REFERRAL_INVITE_VERSIONS = [1, 2, 3] as const;

export type ReferralInviteVersion = (typeof REFERRAL_INVITE_VERSIONS)[number];

export interface ReferralInvite {
  subject: string;
  /** Email-ready HTML, passed to Instantly unchanged. */
  body: string;
  text: string;
}

function usd(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

function applyLightTheme(body: string): string {
  const { background, border, card, foreground, primary, primaryForeground } = lightEmailPalette;
  const buttonStyle = [
    "display:inline-block",
    `border:1px solid ${primary}`,
    "border-radius:2px",
    `background-color:${primary}`,
    `color:${primaryForeground}`,
    "font-family:Geist Mono,Courier New,monospace",
    "font-size:12px",
    "font-weight:500",
    "letter-spacing:0.06em",
    "line-height:16px",
    "padding:12px 16px",
    "text-decoration:none",
    "text-transform:uppercase",
  ].join(";");
  const containerStyle = `width:100%;background-color:${background};color:${foreground};color-scheme:light;font-family:Geist,Arial,Helvetica,sans-serif;font-size:15px;line-height:24px`;
  const cardStyle = `width:100%;max-width:560px;border:1px solid ${border};border-radius:4px;background-color:${card}`;
  const styledBody = body.replace(/<a href=/, `<a style="${buttonStyle}" href=`);

  return [
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${containerStyle}">`,
    '<tbody><tr><td align="center" style="padding:40px 16px">',
    `<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="${cardStyle}">`,
    '<tbody><tr><td style="padding:24px">',
    styledBody,
    "</td></tr></tbody></table></td></tr></tbody></table>",
  ].join("");
}

const versions: Record<
  Exclude<ReferralInviteVersion, 3>,
  (reward: string, offerUrl: string) => Omit<ReferralInvite, "text">
> = {
  1: (reward, offerUrl) => ({
    subject: `${reward} por cada restaurante que nos presentes`,
    body: [
      "Hola,",
      "Soy del equipo de QMenut. Ayudamos a restaurantes en Venezuela a mostrar su carta, recibir reservas y premiar a sus clientes desde su propia web.",
      `Si conoces un restaurante al que le sirva, preséntanoslo. Te pagamos ${reward} por cada restaurante que contrate QMenut Business anual, sin límite de restaurantes.`,
      "Pagamos por Pago Móvil en bolívares, a la tasa del día.",
      `<a href="${offerUrl}">Ver la oferta y presentar un restaurante</a>`,
      "Gracias,<br/>Equipo QMenut",
    ].join("<br/><br/>"),
  }),
  2: (reward, offerUrl) => {
    const invite = versions[1](reward, offerUrl);
    return {
      ...invite,
      body: `${invite.body}<br/><br/>Si no quieres recibir más correos de QMenut, responde BAJA a este mensaje.`,
    };
  },
};

export async function renderReferralInvite({
  version,
  rewardCents,
  offerUrl,
}: {
  version: ReferralInviteVersion;
  rewardCents: number;
  offerUrl: string;
}): Promise<ReferralInvite> {
  if (version === 3) {
    const { html, text } = await renderReferralInviteEmail({ rewardCents, offerUrl });
    return {
      subject: `${usd(rewardCents)} por cada restaurante que nos presentes`,
      body: html,
      text,
    };
  }
  const invite = versions[version](usd(rewardCents), offerUrl);
  const body = applyLightTheme(invite.body);

  return { ...invite, body, text: referralInviteText(body) };
}

export function referralInviteText(body: string): string {
  return body
    .replace(/<br\/>/g, "\n")
    .replace(/<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g, "$2: $1")
    .replace(/<[^>]+>/g, "");
}
