import * as Ably from "ably";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Mints short-lived Ably token requests so the API key never ships to the
 * browser. Each player opens two connections:
 *   - identity  (?clientId=<id>)  → used for presence + reveal messages
 *   - anonymous (no clientId)     → publishes answers/guesses/tiers with NO
 *                                    sender identity in the envelope
 *
 * NOTE: this endpoint mints a token for whatever clientId is asked — it does not
 * authenticate the user, which is fine for an office party game with no accounts.
 * A production app with real identity would verify the user before minting a
 * token bound to their clientId.
 */
export async function GET(req: NextRequest) {
  const key = process.env.ABLY_API_KEY;
  if (!key) {
    return NextResponse.json(
      { error: "ABLY_API_KEY is not set. Add it to .env.local (see .env.example)." },
      { status: 500 },
    );
  }

  const clientId = req.nextUrl.searchParams.get("clientId") ?? undefined;
  const rest = new Ably.Rest(key);
  const tokenRequest = await rest.auth.createTokenRequest({ clientId });

  return NextResponse.json(tokenRequest, {
    headers: { "cache-control": "no-store" },
  });
}
