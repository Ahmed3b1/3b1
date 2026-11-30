import { auth } from "@/auth";
import { redirect } from "next/navigation";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function SettingsPage() {
    const session = await auth();
    if (!session?.user?.email) redirect("/login");

    await connectToDatabase();
    const user = await User.findOne({ email: session.user.email });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground">Your account details.</p>
            </div>

            <Card className="max-w-xl">
                <CardHeader>
                    <CardTitle>Account</CardTitle>
                    <CardDescription>Information about your AutoFlow ai account.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Name</span>
                        <span className="font-medium">{user?.name ?? session.user.name}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Email</span>
                        <span className="font-medium">{session.user.email}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Plan</span>
                        <span className="font-medium capitalize">{user?.plan ?? "free"}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Credits</span>
                        <span className="font-medium">{user?.credits ?? 0}</span>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
