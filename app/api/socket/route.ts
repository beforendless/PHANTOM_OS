import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    socketUrl: process.env.NEXT_PUBLIC_SOCKET_URL ?? "",
    note: "Socket.IO runs on a separate Node process (see server/socket.ts).",
  });
}
