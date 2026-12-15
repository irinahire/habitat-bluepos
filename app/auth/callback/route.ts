// app/auth/callback/route.ts
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

function sanitizeNextPath(nextParam: string | null): string {
  if (!nextParam) return "/";
  if (!nextParam.startsWith("/") || nextParam.startsWith("//")) return "/";
  return nextParam;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = sanitizeNextPath(requestUrl.searchParams.get("next"));
  const errorRedirectBase = new URL("/auth/login", requestUrl.origin);

  if (!code) {
    console.error("Fallo silencioso Auth: No se encontró el código en los parámetros de la URL.");
    errorRedirectBase.searchParams.set("error", "missing_code");
    return NextResponse.redirect(errorRedirectBase);
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("Error detallado al intercambiar el código por sesión:", error.message, error);
      errorRedirectBase.searchParams.set("error", error.message);
      return NextResponse.redirect(errorRedirectBase);
    }

    return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Excepción no capturada en el callback de auth:", message);
    errorRedirectBase.searchParams.set("error", "server_exception");
    return NextResponse.redirect(errorRedirectBase);
  }
}
