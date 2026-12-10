import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props { period?: string; format?: string; trips?: number; km?: string; url?: string }

const ExportReady = ({ period, format, trips, km, url }: Props) => (
  <Html lang="nl" dir="ltr">
    <Head />
    <Preview>Je RITORA-rittenoverzicht staat klaar</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Je rittenoverzicht staat klaar</Heading>
        <Text style={text}>Periode: {period ?? 'onbekend'} · {(format ?? 'pdf').toUpperCase()}</Text>
        {trips != null && <Text style={text}>{trips} ritten, {km ?? '0'} km in totaal.</Text>}
        {url && <Button href={url} style={button}>Download export</Button>}
        <Text style={muted}>De downloadlink is 24 uur geldig. Daarna kun je de export opnieuw downloaden via Bedrijf in RITORA. Dit overzicht garandeert geen fiscale compliance.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: ExportReady,
  subject: (d: Record<string, any>) => `RITORA-export ${d['period'] ?? ''}`.trim(),
  displayName: 'Export klaar',
  previewData: { period: '2026-11-01 t/m 2026-11-30', format: 'pdf', trips: 42, km: '1.234,5', url: 'https://example.com' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Manrope, Arial, sans-serif' }
const container = { padding: '28px 24px', maxWidth: '560px' }
const h1 = { fontSize: '22px', color: '#111111', margin: '0 0 16px' }
const text = { fontSize: '15px', color: '#333333', lineHeight: '22px' }
const muted = { fontSize: '12px', color: '#777777', lineHeight: '18px', marginTop: '24px' }
const button = { backgroundColor: '#b5e61d', color: '#111111', padding: '12px 20px', borderRadius: '8px', fontWeight: 700, fontSize: '15px', textDecoration: 'none' }
