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

export const referralAccessEmailDataSchema = z
  .object({
    purpose: z.enum(["verify", "access"]),
    url: z.url(),
  })
  .strict();

export interface ReferralAccessEmailProps {
  branding: TemplateBranding;
  data: z.infer<typeof referralAccessEmailDataSchema>;
}

// Spanish only: the referral program runs in Venezuela.
const copy = {
  verify: {
    preview: "Confirma tu correo para QMenut Referidos",
    heading: "Confirma tu correo",
    body: "Toca el botón para confirmar tu correo y registrar el restaurante que nos presentaste. El enlace vence en 24 horas y solo funciona una vez.",
    button: "Confirmar y entrar",
  },
  access: {
    preview: "Tu enlace de acceso a QMenut Referidos",
    heading: "Tu enlace de acceso",
    body: "Toca el botón para ver tus referidos. El enlace vence en 1 hora y solo funciona una vez.",
    button: "Ver mis referidos",
  },
} as const;

export function ReferralAccessEmail({ branding, data }: ReferralAccessEmailProps) {
  const content = copy[data.purpose];

  return (
    <Html lang="es" className="light">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{content.preview}</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={emailStyles.card}>
            <Text style={emailStyles.eyebrow}>{branding.name} / Referidos</Text>
            <Heading style={emailStyles.heading}>{content.heading}</Heading>
            <Text style={emailStyles.copy}>{content.body}</Text>
            <Button href={data.url} style={emailStyles.button}>
              {content.button}
            </Button>
            <Hr style={emailStyles.divider} />
            <Text style={emailStyles.value}>
              Si no lo pediste, ignora este correo: nadie entra sin este enlace.
            </Text>
          </Section>
          <Text style={emailStyles.footer}>[ {branding.name} ] Referidos</Text>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderReferralAccessEmail(
  props: ReferralAccessEmailProps,
): Promise<RenderedEmail> {
  const email = <ReferralAccessEmail {...props} />;
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);

  return { html, text };
}

ReferralAccessEmail.PreviewProps = {
  branding: { name: "QMenut", locale: "es" },
  data: { purpose: "verify", url: "https://referidos.qmenut.app/acceso#example" },
} satisfies ReferralAccessEmailProps;

export default ReferralAccessEmail;
