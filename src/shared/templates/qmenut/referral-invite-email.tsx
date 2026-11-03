import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { render } from "@react-email/render";
import { z } from "zod";

import { lightEmailStyles as styles } from "../ming/light-styles";

import type { RenderedEmail } from "../types";

export const referralInviteEmailDataSchema = z
  .object({
    rewardCents: z.number().int().min(100).max(100_000),
    offerUrl: z.union([z.url(), z.literal("{{offerUrl}}")]),
  })
  .strict();

export interface ReferralInviteEmailProps {
  data: z.infer<typeof referralInviteEmailDataSchema>;
}

export function ReferralInviteEmail({ data }: ReferralInviteEmailProps) {
  const reward = `$${data.rewardCents % 100 === 0 ? data.rewardCents / 100 : (data.rewardCents / 100).toFixed(2)}`;

  return (
    <Html lang="es" className="light">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <title>QMenut Referidos</title>
      </Head>
      <Preview>{`${reward} por cada restaurante que contrate QMenut Business anual`}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.card}>
            <Text style={styles.eyebrow}>QMenut / Referidos</Text>
            <Section style={{ marginBottom: 32 }}>
              <Text style={{ ...styles.copy, margin: 0, fontSize: 20, lineHeight: "28px" }}>
                Gana
              </Text>
              <Heading
                as="h1"
                style={{
                  ...styles.heading,
                  margin: 0,
                  fontSize: 80,
                  fontWeight: 600,
                  letterSpacing: "-0.06em",
                  lineHeight: "88px",
                }}
              >
                {reward}{" "}
                <span style={{ ...styles.eyebrow, marginLeft: 12, letterSpacing: "0.08em" }}>
                  USD
                </span>
              </Heading>
              <Text style={{ ...styles.copy, margin: "8px 0 0", fontSize: 22, lineHeight: "28px" }}>
                por <strong style={{ fontWeight: 600 }}>cada restaurante.</strong>
              </Text>
              <Text style={{ ...styles.note, margin: "8px 0 0" }}>
                Cuando contrate QMenut Business anual.
              </Text>
            </Section>
            <Text style={styles.copy}>Hola,</Text>
            <Text style={styles.copy}>
              Soy del equipo de{" "}
              <Link
                href="https://qmenut.app/"
                style={{ color: styles.copy.color, textDecoration: "underline" }}
              >
                QMenut
              </Link>
              . Ayudamos a restaurantes en Venezuela a mostrar su carta, recibir reservas y premiar
              a sus clientes desde su propia web.
            </Text>
            <Text style={styles.copy}>
              Si conoces un restaurante al que le sirva, preséntanoslo. Recibes tu recompensa por
              cada contratación del plan anual,{" "}
              <strong style={{ fontWeight: 600 }}>sin límite de restaurantes.</strong>
            </Text>
            <Section style={styles.action}>
              <Button href={data.offerUrl} style={styles.button}>
                Presentar restaurante
              </Button>
            </Section>
            <Text style={styles.note}>
              QMenut Business anual: $39 al mes, $468 pagados por un año.
            </Text>
            <Text style={styles.note}>Pagamos por Pago Móvil en bolívares, a la tasa del día.</Text>
            <Hr style={styles.divider} />
            <Text style={styles.note}>
              Si no quieres recibir más correos de QMenut, responde BAJA a este mensaje.
            </Text>
          </Section>
          <Text style={styles.footer}>Equipo QMenut · Programa de referidos</Text>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderReferralInviteEmail(
  data: ReferralInviteEmailProps["data"],
): Promise<RenderedEmail> {
  const email = <ReferralInviteEmail data={referralInviteEmailDataSchema.parse(data)} />;
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);

  return { html, text };
}

ReferralInviteEmail.PreviewProps = {
  data: { rewardCents: 3000, offerUrl: "https://referidos.qmenut.app/" },
} satisfies ReferralInviteEmailProps;

export default ReferralInviteEmail;
