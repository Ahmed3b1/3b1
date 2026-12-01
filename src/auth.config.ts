import type { NextAuthConfig } from "next-auth"

export const authConfig = {
    pages: {
        signIn: "/login",
    },
    providers: [],
    callbacks: {
        authorized({ auth, request }) {
            const { nextUrl } = request;
            const isLoggedIn = !!auth?.user;
            const isOnDashboard = nextUrl.pathname.startsWith("/dashboard");
            if (isOnDashboard) {
                return isLoggedIn;
            }
            if (isLoggedIn) {
                if (nextUrl.pathname === "/login" || nextUrl.pathname === "/register") {
                    // Build the redirect from the real request host instead of nextUrl:
                    // Auth.js rewrites nextUrl with AUTH_URL, which sent users to localhost.
                    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
                    const proto = request.headers.get("x-forwarded-proto") ?? "https"
                    const origin = host ? `${proto}://${host}` : nextUrl.origin
                    return Response.redirect(new URL("/dashboard", origin))
                }
            }
            return true
        },
        async jwt({ token, user }) {
            if (user?.id) {
                token.sub = user.id
            }
            return token
        },
        async session({ session, token }) {
            if (token.sub && session.user) {
                session.user.id = token.sub
            }
            return session
        },
    },
} satisfies NextAuthConfig
