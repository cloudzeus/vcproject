import { auth } from "@/auth";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const isHome = req.nextUrl.pathname === "/";

  if (isHome) {
    if (isLoggedIn) {
      return Response.redirect(new URL("/dashboard", req.url));
    }
    return;
  }

  if (!isLoggedIn) {
    const home = new URL("/", req.url);
    home.searchParams.set("callbackUrl", req.nextUrl.pathname);
    return Response.redirect(home);
  }

  return;
});

export const config = {
  matcher: ["/dashboard/:path*", "/"],
};
