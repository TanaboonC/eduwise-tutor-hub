# Project decisions

- Store authoritative enrollment and payment state in Lovable Cloud; browser state may support selection UI but must not represent completed purchases, because purchases need durable, auditable ownership.
- Keep payment-provider calls and webhook verification server-side in Lovable Cloud Edge Functions, because provider secrets and payment events must not be trusted to browser code.
