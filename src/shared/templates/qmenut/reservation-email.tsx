import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { render } from "@react-email/render";
import { z } from "zod";

import { emailStyles } from "../ming/styles";

import type { RenderedEmail, TemplateBranding } from "../types";
import type { TemplateName } from "@/config/runtime";

export const reservationEmailDataSchema = z
  .object({
    locale: z.string().trim().max(80),
    restaurantName: z.string().trim().min(1).max(200),
    branchName: z.string().trim().min(1).max(200),
    date: z.iso.date(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    partySize: z.number().int().positive(),
    guestName: z.string().trim().min(1).max(200).nullable(),
    branchPhone: z.string().trim().max(80).nullable(),
    manageUrl: z.url({ protocol: /^https?$/ }).nullable(),
  })
  .strict();

export function reservationLocale(locale: string): "en" | "es" {
  return /^en(?:[-_]|$)/i.test(locale) ? "en" : "es";
}

const copy = {
  es: {
    reservations: "Reservas",
    restaurant: "Restaurante",
    branch: "Local",
    date: "Fecha",
    time: "Hora local del restaurante",
    partySize: "Personas",
    guestName: "Nombre de la reserva",
    contact: "Si necesitas ayuda, contacta con el restaurante:",
    manage: "Ver mi reserva",
    manageHint:
      "Puedes confirmar tu asistencia o cancelar desde el enlace. Si no confirmas, mantienes tu mesa.",
    "reservation-booked": {
      heading: "Reserva hecha",
      intro: "Tu mesa ya está reservada. Te esperamos en el restaurante.",
    },
    "reservation-reminder": {
      heading: "Recordatorio de tu reserva",
      intro: "Te recordamos los detalles de tu próxima visita. Tu mesa sigue reservada.",
    },
    "reservation-cancelled": {
      heading: "Reserva cancelada",
      intro: "Tu reserva se ha cancelado.",
    },
  },
  en: {
    reservations: "Reservations",
    restaurant: "Restaurant",
    branch: "Location",
    date: "Date",
    time: "Restaurant local time",
    partySize: "Guests",
    guestName: "Reservation name",
    contact: "If you need help, contact the restaurant:",
    manage: "View my reservation",
    manageHint:
      "Use the link to confirm your attendance or cancel if your plans have changed. You keep your table even if you don't confirm.",
    "reservation-booked": {
      heading: "Reservation booked",
      intro: "Your table is reserved. We're looking forward to seeing you.",
    },
    "reservation-reminder": {
      heading: "Your reservation reminder",
      intro: "A reminder of your upcoming visit. Your table is still reserved.",
    },
    "reservation-cancelled": {
      heading: "Reservation cancelled",
      intro: "Your reservation has been cancelled.",
    },
  },
} as const;

export interface ReservationEmailProps {
  branding: TemplateBranding;
  template: Extract<TemplateName, `reservation-${string}`>;
  data: z.infer<typeof reservationEmailDataSchema>;
}

export function ReservationEmail({ branding, template, data }: ReservationEmailProps) {
  const locale = reservationLocale(data.locale);
  const content = copy[locale];
  const message = content[template];
  const details = [
    [content.restaurant, data.restaurantName],
    [content.branch, data.branchName],
    [
      content.date,
      new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
        new Date(`${data.date}T00:00:00Z`),
      ),
    ],
    [content.time, data.time],
    [content.partySize, String(data.partySize)],
    [content.guestName, data.guestName],
  ];

  return (
    <Html lang={locale} className="light">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{message.heading}</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={emailStyles.card}>
            <Text style={emailStyles.eyebrow}>
              {branding.name} / {content.reservations}
            </Text>
            <Heading style={emailStyles.heading}>{message.heading}</Heading>
            <Text style={emailStyles.copy}>{message.intro}</Text>
            {details.map(([label, value]) =>
              value ? (
                <Section key={label} style={emailStyles.row}>
                  <Text style={emailStyles.label}>{label}</Text>
                  <Text style={emailStyles.value}>{value}</Text>
                </Section>
              ) : null,
            )}
            {data.branchPhone ? (
              <Text style={emailStyles.copy}>
                {content.contact} {data.branchPhone}
              </Text>
            ) : null}
            {data.manageUrl ? (
              <>
                <Hr style={emailStyles.divider} />
                {template !== "reservation-cancelled" ? (
                  <Text style={emailStyles.copy}>{content.manageHint}</Text>
                ) : null}
                <Button href={data.manageUrl} style={emailStyles.button}>
                  {content.manage}
                </Button>
              </>
            ) : null}
          </Section>
          <Text style={emailStyles.footer}>
            [ {branding.name} ] {content.reservations}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderReservationEmail(props: ReservationEmailProps): Promise<RenderedEmail> {
  const email = <ReservationEmail {...props} />;
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);
  return { html, text };
}

ReservationEmail.PreviewProps = {
  branding: { name: "QMenut", locale: "es" },
  template: "reservation-booked",
  data: {
    locale: "es",
    restaurantName: "Casa QMenut",
    branchName: "Centro",
    date: "2026-11-06",
    time: "21:00",
    partySize: 4,
    guestName: "María",
    branchPhone: null,
    manageUrl: "https://casa.example/es/reservar?reserva=example-reservation",
  },
} satisfies ReservationEmailProps;

export default ReservationEmail;
