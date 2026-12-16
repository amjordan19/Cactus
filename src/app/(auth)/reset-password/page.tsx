import { Island } from "@/components/islands/island";

export const metadata = { title: "New password" };

/** Where the emailed reset link lands: pick a new password. */
export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12">
      <Island name="ResetPassword" props={{}} className="block w-full max-w-sm" />
    </main>
  );
}
