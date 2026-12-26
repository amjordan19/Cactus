# Emails

The design is at https://claude.ai/artifact/2ZJpdMLc9Er1Xmc8ypziBj (look A). Pictures are in `public/email`.

| File | Subject | Sent by |
| --- | --- | --- |
| `confirm-email.html` | Confirm your email | Supabase, Authentication > Emails > Confirm sign up |
| `reset-password.html` | Reset your password | Supabase, Authentication > Emails > Reset password |
| `welcome.html` | Welcome to Cactus | Nothing yet. For new accounts, once Resend is set up |

- The two Supabase emails say the button works for 1 hour. Keep that the same as the email link expiry in Supabase's Auth settings.
- `welcome.html` says trading isn't open yet. Change that line when it opens.
- Links and pictures use the Vercel address. Change it here when investcactus.com points at the site.
