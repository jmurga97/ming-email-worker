import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { render } from "@react-email/render";
import { z } from "zod";

import { emailStyles } from "../ming/styles";

import type { RenderedEmail, TemplateBranding } from "../types";

export const trialWelcomeEmailDataSchema = z
  .object({
    ownerName: z.string().trim().min(1).max(80),
    restaurantName: z.string().trim().min(1).max(80),
    webUrl: z.url(),
    adminUrl: z.url(),
    trialEndsAt: z.number().int().positive(),
    countryCode: z.enum(["ESP", "VEN"]),
  })
  .strict();

type Props = { branding: TemplateBranding; data: z.infer<typeof trialWelcomeEmailDataSchema> };
export function TrialWelcomeEmail({ branding, data }: Props) {
  return (
    <Html lang="es">
      <Head />
      <Preview>Bienvenido a QMenut</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={emailStyles.card}>
            <Text style={emailStyles.eyebrow}>
              {branding.name} / {data.restaurantName}
            </Text>
            <Heading style={emailStyles.heading}>Bienvenido a QMenut</Heading>
            <Text style={emailStyles.copy}>
              Hola {data.ownerName}, tu web está lista: <a href={data.webUrl}>{data.webUrl}</a>.
            </Text>
            <Text style={emailStyles.copy}>
              Para cargar tu carta entra en el panel con este correo. Tu prueba termina el{" "}
              {new Intl.DateTimeFormat("es", {
                dateStyle: "long",
                timeZone: data.countryCode === "VEN" ? "America/Caracas" : "Europe/Madrid",
              }).format(data.trialEndsAt)}
              .
            </Text>
            <Button href={data.adminUrl} style={emailStyles.button}>
              Abrir el panel
            </Button>
            {data.countryCode === "VEN" ? (
              <Text style={emailStyles.copy}>
                Para activar tu plan en Venezuela, contacta con QMenut desde el panel y te
                ayudaremos con el pago.
              </Text>
            ) : null}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
export async function renderTrialWelcomeEmail(props: Props): Promise<RenderedEmail> {
  const email = <TrialWelcomeEmail {...props} />;
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);
  return { html, text };
}
