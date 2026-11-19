import { NextResponse, type NextRequest } from "next/server";

// Algunos navegadores piden /favicon.ico por costumbre: los llevamos al logo de Pedilo.
export function GET(request: NextRequest) {
  return NextResponse.redirect(new URL("/logo.svg", request.url), 308);
}
