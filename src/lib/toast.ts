import { toast as manager } from "@/components/ui/toast";

type ToastType = "success" | "error" | "info" | "warning" | "loading";

interface ToastOptions {
    id?: string;
    description?: string;
}

// Minimal typing for the Base UI toast manager methods we use.
const toastManager = manager as unknown as {
    add: (options: Record<string, unknown>) => string;
    update: (id: string, options: Record<string, unknown>) => void;
};

function show(type: ToastType, title: string, options: ToastOptions = {}): string {
    const payload = {
        title,
        description: options.description,
        type,
        // loading toasts stay until they are updated, the rest close automatically
        timeout: type === "loading" ? 0 : 4000,
    };

    if (options.id) {
        toastManager.update(options.id, payload);
        return options.id;
    }
    return toastManager.add(payload);
}

export const toast = {
    success: (title: string, options?: ToastOptions) => show("success", title, options),
    error: (title: string, options?: ToastOptions) => show("error", title, options),
    info: (title: string, options?: ToastOptions) => show("info", title, options),
    warning: (title: string, options?: ToastOptions) => show("warning", title, options),
    loading: (title: string, options?: ToastOptions) => show("loading", title, options),
};
