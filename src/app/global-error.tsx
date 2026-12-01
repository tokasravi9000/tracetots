"use client";

/** Last-resort error page (when the root layout itself fails). Plain HTML and inline styles. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{ fontFamily: "system-ui, sans-serif", background: "#f6f8fb", color: "#1d2939", padding: "4rem 1rem" }}
      >
        <main style={{ maxWidth: 520, margin: "0 auto" }}>
          <h1>Something went wrong</h1>
          <p>Sorry! Please try again in a moment.</p>
          <button
            type="button"
            onClick={reset}
            style={{
              background: "#1f4fd1",
              color: "#fff",
              border: 0,
              borderRadius: 8,
              padding: "12px 20px",
              fontSize: 16,
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
