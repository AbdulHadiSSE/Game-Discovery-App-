type TwitchTokenResponse = {
  access_token: string;
  expires_in: number;
  token_type: string;
};

let tokenCache: { token: string | null; expiresAtMs: number } = {
  token: null,
  expiresAtMs: 0,
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

async function getTwitchToken(): Promise<string> {
  const now = Date.now();
  if (tokenCache.token && now < tokenCache.expiresAtMs) return tokenCache.token;

  const clientId = requireEnv("TWITCH_CLIENT_ID");
  const clientSecret = requireEnv("TWITCH_CLIENT_SECRET");

  const url = new URL("https://id.twitch.tv/oauth2/token");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("client_secret", clientSecret);
  url.searchParams.set("grant_type", "client_credentials");

  const res = await fetch(url, { method: "POST" });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Twitch token request failed: ${res.status} ${text}`);
  }

  const data = (await res.json()) as TwitchTokenResponse;
  tokenCache.token = data.access_token;
  tokenCache.expiresAtMs = Date.now() + Math.max(0, data.expires_in - 60) * 1000;
  return tokenCache.token;
}

export async function igdbRequest<TResponse>(
  endpoint: "games" | "genres" | "platforms",
  query: string
): Promise<TResponse> {
  const clientId = requireEnv("TWITCH_CLIENT_ID");
  const token = await getTwitchToken();

  const res = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: "POST",
    headers: {
      "Client-ID": clientId,
      Authorization: `Bearer ${token}`,
      "Content-Type": "text/plain",
    },
    body: query,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error(`[DEBUG] IGDB request failed: ${res.status} ${text} (Endpoint: ${endpoint})`);
    throw new Error(`IGDB request failed: ${res.status} ${text}`);
  }

  return (await res.json()) as TResponse;
}

export function normalizeIgdbImageUrl(url?: string | null): string | null {
  if (!url) return null;
  return url.startsWith("//") ? `https:${url}` : url;
}

