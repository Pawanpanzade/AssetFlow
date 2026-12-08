import { Link } from "react-router-dom";

export function TermsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-16 text-slate-900 dark:text-slate-100">
      <Link
        to="/"
        className="text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400"
      >
        Back to AssetFlow
      </Link>
      <article className="mt-8">
        <h1 className="text-3xl font-bold">Terms and Conditions</h1>
        <p className="mt-3 text-sm text-slate-500">
          Effective December 1, 2026
        </p>

        <section className="mt-10 space-y-4 leading-7 text-slate-700 dark:text-slate-300">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Use of the service
          </h2>
          <p>
            You may use AssetFlow only for authorized asset-management
            activities and in accordance with your organization's policies.
          </p>

          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Account responsibility
          </h2>
          <p>
            Users are responsible for keeping account credentials secure and for
            actions performed under their accounts.
          </p>

          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Acceptable use
          </h2>
          <p>
            Do not misuse the service, attempt unauthorized access, interfere
            with operations, or upload unlawful or malicious content.
          </p>

          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Service changes
          </h2>
          <p>
            Features and availability may change as AssetFlow is maintained and
            improved. These terms may be updated to reflect such changes.
          </p>

          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Contact
          </h2>
          <p>
            For account or terms questions, contact the AssetFlow administrator
            through the organization that provisioned your account.
          </p>
        </section>
      </article>
    </main>
  );
}
