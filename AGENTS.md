# Project decisions

- Store authoritative enrollment and payment state in Lovable Cloud; browser state may support selection UI but must not represent completed purchases, because purchases need durable, auditable ownership.
- Keep payment-provider calls and webhook verification server-side in Lovable Cloud Edge Functions, because provider secrets and payment events must not be trusted to browser code.
- Compute installment amounts and due/cutoff dates only through `src/lib/installments.ts` (covered by `installments.test.ts`), because checkout, payment history and reminders must show the same figures.
- Simulated payment UI (`MockQrPayment`) must stay visibly labelled as a prototype and must never mark anything paid in Lovable Cloud; real payment confirmation comes only from server-side webhooks.
