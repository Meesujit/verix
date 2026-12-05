import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { RoomConfiguration, RoomAgentDispatch } from "@livekit/protocol";

/**
 * Standard LiveKit token-endpoint contract consumed by `TokenSource.endpoint()` on the client:
 * https://docs.livekit.io/frontends/.
 */
interface TokenRequestBody {
  room_name?: string;
  participant_identity?: string;
  participant_name?: string;
}

export async function POST(req: NextRequest) {
  const url = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!url || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "LiveKit is not configured on the server." },
      { status: 503 }
    );
  }

  let body: TokenRequestBody = {};
  try {
    body = (await req.json()) as TokenRequestBody;
  } catch {
    // An empty body is valid -- the client just wants a fresh room + identity.
  }

  const roomName = body.room_name ?? `verix-${randomUUID().slice(0, 8)}`;
  const participantIdentity = body.participant_identity ?? `user-${randomUUID().slice(0, 8)}`;

  const token = new AccessToken(apiKey, apiSecret, {
    identity: participantIdentity,
    name: body.participant_name,
    ttl: "15m",
  });

  token.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  // Named agents require explicit dispatch, which only takes effect on room creation.
  token.roomConfig = new RoomConfiguration({
    agents: [new RoomAgentDispatch({ agentName: "verix" })],
  });

  const participantToken = await token.toJwt();

  return NextResponse.json(
    { server_url: url, participant_token: participantToken },
    { status: 201 }
  );
}
