import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

/** Làm mới session Supabase và chặn /admin khi chưa đăng nhập. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string, value: string, options: any }>) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isLogin = pathname === "/admin/login";
  const isGame = pathname === "/game" || pathname.startsWith("/game/");
  const isApiGame = pathname.startsWith("/api/game/");

  if (!user && (pathname.startsWith("/admin") || isGame || isApiGame) && !isLogin) {
    if (isApiGame) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (user && (pathname.startsWith("/admin") || isGame || isApiGame) && !isLogin) {
    const adminSupabase = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );
    const { data: profile } = await adminSupabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const role = profile?.role;

    if (pathname.startsWith("/admin")) {
      if (role !== "admin") {
        if (isApiGame) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        const url = request.nextUrl.clone();
        url.pathname = "/admin/login";
        url.search = "error=forbidden";
        return NextResponse.redirect(url);
      }
    } else if (isGame || isApiGame) {
      if (role !== "admin" && role !== "user") {
        if (isApiGame) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        const url = request.nextUrl.clone();
        url.pathname = "/admin/login";
        url.search = "error=forbidden";
        return NextResponse.redirect(url);
      }
    }
  }

  return response;
}
