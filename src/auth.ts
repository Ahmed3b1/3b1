import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import connectToDatabase from "./lib/db";
import User from "./models/User";
import bcrypt from "bcryptjs"
import { z } from "zod";
import { authConfig } from "./auth.config" ;

async function getUser(email: string) {
    try {
        await connectToDatabase();
        const user = await User.findOne({ email }).select("+password")
        return user
    } catch (error) {
        console.error("failed to fetch user: ", error)
        throw new Error("Failed to fetch user.")
    }
}

export const { auth, signIn, signOut, handlers } = NextAuth({
    ...authConfig,
    providers: [
        Credentials({
            async authorize(credentials) {
                const parsedCredentials = z
                    .object({ email: z.string().email(), password: z.string().min(6) })
                    .safeParse(credentials);
                if (parsedCredentials.success) {
                    const { email, password } = parsedCredentials.data;
                    const user = await getUser(email);
                    if (!user || !user.password) return null;
                    const passwordsMatch = await bcrypt.compare(password, user.password);
                    if (passwordsMatch) {
                        return {
                            id: user._id.toString(),
                            name: user.name,
                            email: user.email,
                            image: user.images ?? null,
                        }
                    }
                }
                console.log("Invalid credentials")
                return null
            },
        }),
    ],
});
