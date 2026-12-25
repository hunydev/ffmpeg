const SECURITY_HEADERS: Record<string, string> = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "credentialless",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin"
};

const PUBLIC_CORS_ASSETS = new Set([
  "/og-image.png",
  "/apple-touch-icon.png",
  "/favicon.svg",
  "/site.webmanifest"
]);

function withSecurityHeaders(response: Response, pathname: string): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  if (PUBLIC_CORS_ASSETS.has(pathname)) {
    headers.set("Cross-Origin-Resource-Policy", "cross-origin");
    headers.set("Cache-Control", "public, max-age=86400");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json(
        {
          ok: true,
          service: env.APP_NAME,
          origin: env.APP_ORIGIN,
          colo: (request.cf?.colo as string | undefined) || null,
          timestamp: new Date().toISOString()
        },
        {
          headers: {
            "Cache-Control": "no-store",
            ...SECURITY_HEADERS
          }
        }
      );
    }

    const assetResponse = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetResponse, url.pathname);
  }
} satisfies ExportedHandler<Env>;
