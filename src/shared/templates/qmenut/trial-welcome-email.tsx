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
    countryCode: z.enum(["ESP", "VEN"]),
    // Still sent by API deploys from before free Basic sign-up; ignored.
    trialEndsAt: z.number().int().positive().optional(),
  })
  .strict();

type Props = { branding: TemplateBranding; data: z.infer<typeof trialWelcomeEmailDataSchema> };
export function TrialWelcomeEmail({ branding, data }: Props) {
  return (
    <Html lang="es">
      <Head />
      <Preview>Tu carta en QMenut ya está creada</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={emailStyles.card}>
            <Text style={emailStyles.eyebrow}>
              {branding.name} / {data.restaurantName}
            </Text>
            <Heading style={emailStyles.heading}>Bienvenido a QMenut</Heading>
            <Text style={emailStyles.copy}>
              Hola {data.ownerName}, tu carta ya tiene dirección:{" "}
              <a href={data.webUrl}>{data.webUrl}</a>. Está vacía hasta que cargues tus platos.
            </Text>
            <Text style={emailStyles.copy}>
              Este es tu acceso al panel, donde cargas la carta, tu logo y tu foto de portada.
              Guarda este correo para volver.
            </Text>
            <Button href={data.adminUrl} style={emailStyles.button}>
              Abrir el panel
            </Button>
            <Text style={emailStyles.copy}>
              No hay contraseña: para entrar escribe este correo y te enviamos un código de 6
              dígitos. Cada vez que entres desde un dispositivo nuevo te llegará uno.
            </Text>
            <Text style={emailStyles.copy}>
              Tu plan es Basic, gratuito. Si quieres fotos de platos, promociones, tus colores o
              tu propio dominio, puedes probar Business 14 días gratis desde Facturación.
            </Text>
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

/** Internal notice to the QMenut team for every self-serve sign-up. */
export const signupAlertEmailDataSchema = z
  .object({
    restaurantName: z.string().trim().min(1).max(80),
    ownerName: z.string().trim().min(1).max(80),
    email: z.email(),
    phone: z.string().trim().min(1).max(20),
    countryCode: z.enum(["ESP", "VEN"]),
    webUrl: z.url(),
  })
  .strict();

type AlertProps = { branding: TemplateBranding; data: z.infer<typeof signupAlertEmailDataSchema> };
function SignupAlertEmail({ branding, data }: AlertProps) {
  return (
    <Html lang="es">
      <Head />
      <Preview>Nueva alta: {data.restaurantName}</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={emailStyles.card}>
            <Text style={emailStyles.eyebrow}>{branding.name} / Nueva alta</Text>
            <Heading style={emailStyles.heading}>{data.restaurantName}</Heading>
            <Text style={emailStyles.copy}>
              {data.ownerName} · {data.email} · {data.phone} · {data.countryCode}
            </Text>
            <Button href={data.webUrl} style={emailStyles.button}>
              Ver la carta
            </Button>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
export async function renderSignupAlertEmail(props: AlertProps): Promise<RenderedEmail> {
  const email = <SignupAlertEmail {...props} />;
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);
  return { html, text };
}
