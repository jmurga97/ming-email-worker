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

export const onboardingEmailDataSchema = z
  .object({ label: z.string().trim().min(1).max(120), url: z.url() })
  .strict();
type Props = {
  branding: TemplateBranding;
  data: z.infer<typeof onboardingEmailDataSchema>;
  template: "onboarding-invite" | "onboarding-submitted";
};
export function OnboardingEmail({ branding, data, template }: Props) {
  const invite = template === "onboarding-invite";
  const heading = invite ? "Completa los datos de tu restaurante" : "Ficha de alta recibida";
  return (
    <Html lang="es">
      <Head />
      <Preview>{heading}</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={emailStyles.card}>
            <Text style={emailStyles.eyebrow}>
              {branding.name} / {data.label}
            </Text>
            <Heading style={emailStyles.heading}>{heading}</Heading>
            <Text style={emailStyles.copy}>
              {invite
                ? "Rellena esta ficha para que podamos preparar tu web. Puedes volver al enlace para corregirla hasta que publiquemos el restaurante."
                : `La ficha de ${data.label} está lista para revisar en Lab.`}
            </Text>
            <Button href={data.url} style={emailStyles.button}>
              {invite ? "Rellenar ficha" : "Abrir Lab"}
            </Button>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
export async function renderOnboardingEmail(props: Props): Promise<RenderedEmail> {
  const email = <OnboardingEmail {...props} />;
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);
  return { html, text };
}
