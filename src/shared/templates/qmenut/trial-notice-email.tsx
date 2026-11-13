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

export const TRIAL_NOTICE_KINDS = [
  "trial-ending",
  "trial-ended",
  "plan-ending",
  "plan-ended",
] as const;

export const trialNoticeEmailDataSchema = z
  .object({
    kind: z.enum(TRIAL_NOTICE_KINDS),
    restaurantName: z.string().trim().min(1).max(120),
    ownerName: z.string().trim().max(120),
    daysLeft: z.number().int().min(1).max(30),
    panelUrl: z.url(),
  })
  .strict();

type TrialNoticeData = z.infer<typeof trialNoticeEmailDataSchema>;

export interface TrialNoticeEmailProps {
  branding: TemplateBranding;
  data: TrialNoticeData;
}

// Figures from the landing (docs/sales/landing-content.md); keep them in step with it.
const WHY = [
  "El 83% de los clientes revisa el menú antes de salir, y la mitad elige ahí su plato.",
  "El 77% visita la web del restaurante antes de decidir dónde ir.",
  "El 31% descarta un restaurante cuya web parece desactualizada.",
];

const COPY: Record<
  TrialNoticeData["kind"],
  {
    heading: (data: TrialNoticeData) => string;
    body: (data: TrialNoticeData) => string;
    button: string;
  }
> = {
  "trial-ending": {
    heading: (data) => `A tu prueba le quedan ${data.daysLeft} días`,
    body: (data) =>
      `La web de ${data.restaurantName} sigue publicada hasta que termine la prueba. Activa tu plan y no se apaga: todo lo que has cargado se queda como está.`,
    button: "Activar mi plan",
  },
  "trial-ended": {
    heading: () => "Tu prueba ha terminado",
    body: (data) =>
      `La web de ${data.restaurantName} ya no está publicada. No hemos borrado nada: en cuanto actives tu plan, vuelve tal cual estaba.`,
    button: "Activar mi plan",
  },
  "plan-ending": {
    heading: (data) => `Tu plan vence en ${data.daysLeft} días`,
    body: (data) =>
      `Renueva el plan de ${data.restaurantName} para que tu web siga publicada sin interrupciones.`,
    button: "Renovar mi plan",
  },
  "plan-ended": {
    heading: () => "Tu plan ha vencido",
    body: (data) =>
      `La web de ${data.restaurantName} ya no está publicada. No hemos borrado nada: al renovar, vuelve tal cual estaba.`,
    button: "Renovar mi plan",
  },
};

export function TrialNoticeEmail({ branding, data }: TrialNoticeEmailProps) {
  const copy = COPY[data.kind];
  const heading = copy.heading(data);

  return (
    <Html lang="es" className="light">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{heading}</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={emailStyles.card}>
            <Text style={emailStyles.eyebrow}>
              {branding.name} / {data.restaurantName}
            </Text>
            <Heading style={emailStyles.heading}>{heading}</Heading>
            {data.ownerName ? <Text style={emailStyles.copy}>Hola {data.ownerName},</Text> : null}
            <Text style={emailStyles.copy}>{copy.body(data)}</Text>
            <Button href={data.panelUrl} style={emailStyles.button}>
              {copy.button}
            </Button>
            <Hr style={emailStyles.divider} />
            <Text style={emailStyles.label}>Por qué importa tu web</Text>
            {WHY.map((line) => (
              <Text key={line} style={emailStyles.value}>
                {line}
              </Text>
            ))}
            <Text style={emailStyles.note}>
              ¿Dudas? Escríbenos por WhatsApp y te ayudamos.
            </Text>
          </Section>
          <Text style={emailStyles.footer}>[ {branding.name} ]</Text>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderTrialNoticeEmail(props: TrialNoticeEmailProps): Promise<RenderedEmail> {
  const email = <TrialNoticeEmail {...props} />;
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);

  return { html, text };
}

TrialNoticeEmail.PreviewProps = {
  branding: { name: "QMenut", locale: "es" },
  data: {
    kind: "trial-ending",
    restaurantName: "La Tasca",
    ownerName: "María",
    daysLeft: 5,
    panelUrl: "https://admin.qmenut.app/billing",
  },
} satisfies TrialNoticeEmailProps;

export default TrialNoticeEmail;
