"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Zap, Play, MoreVertical, Calendar, Edit2, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { runFlowManually } from "@/app/dashboard/flows/[flowId]/actions";

interface FlowCardProps {
    flow: {
        _id: string;
        name: string;
        description?: string;
        published?: boolean;
        lastRun?: Date;
        createdAt: Date;
    };
}

export function FlowCard({ flow }: FlowCardProps) {
    const router = useRouter()
    const [isRunning, setIsRunning] = useState(false)

    // flows are stored with a "published" flag, the badge is derived from it
    const status = flow.published ? "active" : "draft"
    const statusVariant = flow.published ? "default" : "secondary"

    const handleCardClick = () => {
        router.push(`/dashboard/flows/${flow._id}`)
    };

    async function handleDelete() {
        if (!window.confirm(`Delete "${flow.name}"? This cannot be undone.`)) return;
        try {
            const res = await fetch(`/api/flows/${flow._id}`, { method: "DELETE" })
            if (!res.ok) throw new Error("Failed to delete flow")
            toast.success("Flow deleted")
            router.refresh()
        } catch {
            toast.error("Failed to delete flow")
        }
    }

    async function handleRun() {
        setIsRunning(true)
        const toastId = toast.loading("Executing flow...")
        try {
            const result = await runFlowManually(flow._id)
            if (result.success) {
                toast.success("Flow executed successfully", { id: toastId })
            } else {
                toast.error(`Execution failed: ${result.error}`, { id: toastId })
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Unknown error"
            toast.error(`Execution failed: ${message}`, { id: toastId })
        } finally {
            setIsRunning(false)
        }
    }

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}>
            <Card className="group relative overflow-hidden cursor-pointer
            hover:border-primary/50 transition-colors"
                onClick={handleCardClick}>
                <div className="absolute right-4 top-4 z-10 opacity-0 transition-opacity
                group-hover:opacity-100"
                    onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full
                                bg-background/50 backdrop-blur-sm hover:bg-background" />
                            }
                        >
                            <MoreVertical className="h-4 w-4 text-muted-foreground" />
                            <span className="sr-only">Open menu</span>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onClick={() => router.push(`/dashboard/flows/${flow._id}`)}>
                                <Edit2 className="h-4 w-4 mr-2" />
                                <span>Edit</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive focus:text-destructive"
                                onClick={handleDelete}>
                                <Trash2 className="h-4 w-4 mr-2" />
                                <span>Delete</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                    <div className="space-y-1 pr-8">
                        <CardTitle className="text-xl font-bold group-hover:text-primary
                        transition-colors">
                            {flow.name}
                        </CardTitle>
                        <CardDescription className="line-clamp-2 min-h-10">
                            {flow.description || "No Description provided."}
                        </CardDescription>
                    </div>
                    <Badge variant={statusVariant} className="capitalize">
                        {status}
                    </Badge>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>Created {formatDistanceToNow(new Date(flow.createdAt))} ago</span>
                        </div>
                        {flow.lastRun && (
                            <div className="flex items-center gap-1">
                                <Play className="w-3 h-3" />
                                <span>Last run {formatDistanceToNow(new Date(flow.lastRun))} ago</span>
                            </div>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="flex justify-between border-t bg-muted/50 px-6 py-4 pb-5">
                    <div className="flex gap-2">
                        <Button variant="default" size="sm" className="h-8 gap-2"
                            disabled={isRunning}
                            onClick={(e) => {
                                e.stopPropagation()
                                handleRun()
                            }}>
                            <Play className="h-3.5 w-3.5" />
                            {isRunning ? "Running..." : "Run Now"}
                        </Button>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Zap className="h-3 w-3" />
                        <span>Ready</span>
                    </div>
                </CardFooter>
            </Card>
        </motion.div>
    )
}
