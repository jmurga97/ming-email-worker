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

export const clubPassEmailDataSchema = z
  .object({
    locale: z.string().trim().max(20),
    restaurantName: z.string().trim().min(1).max(200),
    planName: z.string().trim().min(1).max(200),
    // The token travels in the fragment (#t=…), so it never reaches a server log.
    passUrl: z.url({ protocol: /^https$/ }),
  })
  .strict();

type ClubPassData = z.infer<typeof clubPassEmailDataSchema>;

const copy = {
  es: {
    subject: (data: ClubPassData) => `Tu pase de ${data.restaurantName}`,
    heading: "Tu pase del club",
    intro: (data: ClubPassData) =>
      `Ya eres socio de ${data.restaurantName} con el plan ${data.planName}. Abre tu pase en el móvil y canjéalo en el local con el código que te dé el personal.`,
    button: "Abrir mi pase",
    note: "El pase funciona en un dispositivo a la vez: si pides el enlace de nuevo, deja de funcionar en los demás. Puedes cancelar cuando quieras desde el propio pase.",
  },
  en: {
    subject: (data: ClubPassData) => `Your ${data.restaurantName} pass`,
    heading: "Your club pass",
    intro: (data: ClubPassData) =>
      `You're now a ${data.restaurantName} member on the ${data.planName} plan. Open your pass on your phone and redeem it at the counter with the code the staff give you.`,
    button: "Open my pass",
    note: "The pass works on one device at a time: asking for the link again signs out the others. You can cancel any time from the pass itself.",
  },
};

const copyFor = (locale: string) => (/^en(?:[-_]|$)/i.test(locale) ? copy.en : copy.es);

export function clubPassSubject(data: ClubPassData): string {
  return copyFor(data.locale).subject(data);
}

export function ClubPassEmail({
  branding,
  data,
}: {
  branding: TemplateBranding;
  data: ClubPassData;
}) {
  const text = copyFor(data.locale);
  return (
    <Html lang={text === copy.en ? "en" : "es"} className="light">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{text.heading}</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={emailStyles.card}>
            <Text style={emailStyles.eyebrow}>{data.restaurantName}</Text>
            <Heading style={emailStyles.heading}>{text.heading}</Heading>
            <Text style={emailStyles.copy}>{text.intro(data)}</Text>
            <Button href={data.passUrl} style={emailStyles.button}>
              {text.button}
            </Button>
            <Text style={emailStyles.note}>{text.note}</Text>
          </Section>
          <Text style={emailStyles.footer}>[ {branding.name} ]</Text>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderClubPassEmail(props: {
  branding: TemplateBranding;
  data: ClubPassData;
}): Promise<RenderedEmail> {
  const email = <ClubPassEmail {...props} />;
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);

  return { html, text };
}

ClubPassEmail.PreviewProps = {
  branding: { name: "QMenut", locale: "es" },
  data: {
    locale: "es",
    restaurantName: "La Tasca",
    planName: "Café diario",
    passUrl: "https://latasca.qmenut.app/es/club/pase#t=example",
  },
};
