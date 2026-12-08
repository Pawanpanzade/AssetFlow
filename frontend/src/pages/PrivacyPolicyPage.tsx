import { Link } from "react-router-dom";

export function PrivacyPolicyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-16 text-slate-900 dark:text-slate-100">
      <Link
        to="/"
        className="text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400"
      >
        Back to AssetFlow
      </Link>
      <article className="mt-8">
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="mt-3 text-sm text-slate-500">
          Effective December 1, 2026
        </p>

        <section className="mt-10 space-y-4 leading-7 text-slate-700 dark:text-slate-300">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Information we collect
          </h2>
          <p>
            AssetFlow processes account details, organization information, and
            activity needed to provide asset management features.
          </p>

          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            How information is used
          </h2>
          <p>
            Information is used to authenticate users, operate workflows,
            provide notifications, maintain audit records, and secure the
            service.
          </p>

          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Data retention and security
          </h2>
          <p>
            Data is retained only as needed for the service and applicable
            requirements. Reasonable administrative and technical safeguards are
            used to protect it.
          </p>

          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Contact
          </h2>
          <p>
            For privacy questions, contact the AssetFlow administrator through
            the organization that provisioned your account.
          </p>
        </section>
      </article>
    </main>
  );
}
