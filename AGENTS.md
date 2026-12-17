# Project decisions

- Store authoritative enrollment and payment state in Lovable Cloud; browser state may support selection UI but must not represent completed purchases, because purchases need durable, auditable ownership.
- Keep payment-provider calls and webhook verification server-side in Lovable Cloud Edge Functions, because provider secrets and payment events must not be trusted to browser code.
- Compute subscription cycles, pro-rated charges, renewals and discounts only through `src/lib/subscription.ts` (covered by `subscription.test.ts`), because catalog, checkout, renewals, reminders and the Mentor module must show the same figures.
- Mentor-set promotions, discount codes and cutoff/reminder days are read through `src/data/registrationSettings.ts` (in-memory in the prototype); move that module to Lovable Cloud when accounts are real rather than reading settings elsewhere, because student and Mentor screens must share one source.
- Simulated payment UI (`MockQrPayment`) must stay visibly labelled as a prototype and must never mark anything paid in Lovable Cloud; real payment confirmation comes only from server-side webhooks.
