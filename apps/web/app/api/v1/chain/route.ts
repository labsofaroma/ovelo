import { getDevnetConnection, getMainnetConnection } from "@/server/rpc";
import { AppError } from "@/server/errors";
import { errorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/v1/chain?cluster=mainnet|devnet
 * Read-only genesis of the server RPC for that cluster. The wallet stack uses this when the
 * browser RPC cannot be read, so a blocked public endpoint is not reported as the wrong network.
 * The server connection is genesis-checked before the hash is returned.
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const cluster =
      new URL(request.url).searchParams.get("cluster") ?? "mainnet";
    if (cluster !== "mainnet" && cluster !== "devnet")
      throw new AppError("BAD_REQUEST", {
        publicMessage: "cluster must be mainnet or devnet.",
      });
    const connection =
      cluster === "mainnet"
        ? await getMainnetConnection()
        : await getDevnetConnection();
    return Response.json(
      { cluster, genesis: await connection.getGenesisHash() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, { route: "v1/chain" });
  }
}
