# Welcome to your Lovable project

TODO: Document your project here

## Payment providers

Customer payments try ZetuPay STK Push first, then fall back to NestLink only when ZetuPay explicitly rejects the request before creating a payment. Network failures and ambiguous responses do not trigger fallback, to avoid sending duplicate M-Pesa prompts.

Set `ZETUPAY_SECRET_KEY` as a Supabase Edge Function secret and deploy the `zetupay-payment` function. Keep the key out of Vercel and client-side code. Keep `NESTLINK_API_SECRET` configured for fallback. ZetuPay's test keys still send real M-Pesa prompts; test only with a small amount and a phone you control.
