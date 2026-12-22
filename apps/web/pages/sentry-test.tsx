// TEMPORARY: Sentry test page. Delete in Step 9.
import type { GetServerSideProps } from "next";
import { useState } from "react";

type Props = { stamp: string };

export const getServerSideProps: GetServerSideProps<Props> = async ({ query }) => {
  const stamp = String(query.stamp || Date.now());
  if (query.ssr === "1") {
    throw new Error(`Sentry test SSR error ${stamp}`);
  }
  return { props: { stamp } };
};

export default function SentryTestPage({ stamp }: Props) {
  const [apiResult, setApiResult] = useState("");
  return (
    <main className="font-poppins bg-[var(--bg-primary)] text-[var(--text-primary)] min-h-screen flex flex-col gap-4 items-center justify-center">
      <h1>Sentry test (temporary)</h1>
      <button
        id="client-error"
        type="button"
        className="rounded-lg px-4 py-2 bg-[var(--color-primary)] text-[var(--text-on-primary)]"
        onClick={() => {
          throw new Error(`Sentry test client error ${stamp}`);
        }}
      >
        Throw client error
      </button>
      <button
        id="api-error"
        type="button"
        className="rounded-lg px-4 py-2 bg-[var(--color-primary)] text-[var(--text-on-primary)]"
        onClick={async () => {
          const res = await fetch(`/api/sentry-test?stamp=${stamp}`);
          setApiResult(`API answered ${res.status}`);
        }}
      >
        Call failing API route
      </button>
      <a id="ssr-error" href={`/sentry-test?ssr=1&stamp=${stamp}`} className="underline">
        Load page with getServerSideProps error
      </a>
      <p id="api-result">{apiResult}</p>
    </main>
  );
}
