import Link from "next/link";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-24 text-center">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Zap className="h-7 w-7" />
      </div>
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
        AutoFlow ai
      </h1>
      <p className="mt-4 max-w-xl text-lg text-muted-foreground">
        Build webhook-triggered automations that call APIs, generate text with AI and send emails — all from a visual flow builder.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" nativeButton={false} render={<Link href="/register" />}>
          Get started
        </Button>
        <Button size="lg" variant="outline" nativeButton={false} render={<Link href="/login" />}>
          Login
        </Button>
      </div>
    </div>
  );
}
