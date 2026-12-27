# IN DEMAND — Production Email Delivery Setup (Supabase Auth + Resend SMTP)

> **Security Rule:** SMTP passwords / Resend API keys (`re_...`) are entered **only** in the Supabase Dashboard (and optionally in `backend/.env`). **Never** put SMTP credentials or `RESEND_API_KEY` inside `frontend/`.

---

## 1. Verify Your Sending Domain in Resend

1. Sign in at [resend.com](https://resend.com) → **Domains → Add Domain**.
2. Add your sending domain (e.g. `yourdomain.com` or `mail.yourdomain.com`).
3. Add the **SPF / DKIM / DMARC** DNS records shown by Resend to your DNS provider.
4. Wait until status shows **Verified**.
5. Go to **API Keys → Create API Key** (Sending access) and copy the key (`re_...`).

---

## 2. Enter Resend SMTP Settings in Supabase Dashboard

Go to **Supabase Dashboard → Authentication → Emails → SMTP Settings**, enable **Custom SMTP**, and enter:

| Field | Exact Value |
|---|---|
| **Sender email** | `noreply@yourdomain.com` *(must match your verified Resend domain)* |
| **Sender name** | `IN DEMAND` |
| **Host** | `smtp.resend.com` |
| **Port number** | `465` *(SSL)* — or `587` *(TLS)* |
| **Username** | `resend` |
| **Password** | `<YOUR_RESEND_API_KEY>` (`re_...`) |
| **Minimum interval per user** | `60` seconds *(matches our frontend cooldown)* |

> Do **not** disable **Confirm email** under **Authentication → Sign In / Providers → Email**. Keep email verification enabled!

---

## 3. Configure URLs (Fixes localhost Redirects)

Go to **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL:** `https://indemand-beige.vercel.app`
- **Redirect URLs:**
  - `https://indemand-beige.vercel.app/**`
  - `http://localhost:3000/**`

---

## 4. Upload Branded IN DEMAND Email Templates

Go to **Supabase Dashboard → Authentication → Email Templates**:

- **Confirm signup** → Subject: `Confirm your email — IN DEMAND` → Paste [`confirm-signup.html`](email-templates/confirm-signup.html)
- **Reset password** → Subject: `Reset your password — IN DEMAND` → Paste [`reset-password.html`](email-templates/reset-password.html)

---

## 5. End-to-End Verification Checklist (Required Before Marking Live)

1. Register a real test inbox at `https://indemand-beige.vercel.app/register`.
2. Confirm the email arrives from `IN DEMAND <noreply@yourdomain.com>` (check SPF/DKIM pass & spam folder).
3. Confirm clicking the link redirects to `https://indemand-beige.vercel.app/auth/callback?...` → `/account`.
4. Confirm double-clicking Submit / Resend sends **only one** email and enforces the **60s cooldown**.
5. Test **Forgot password?** on `/login` and confirm redirect lands on `/reset-password`.
