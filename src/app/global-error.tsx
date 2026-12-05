"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0 }}>
        <main style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 20, fontWeight: 600 }}>Co-op Compass couldn&apos;t load</h1>
          <p style={{ color: "#666", fontSize: 14 }}>Refresh the page, or try again in a moment.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: "8px 14px", borderRadius: 8, border: "1px solid #ccc", background: "white", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
