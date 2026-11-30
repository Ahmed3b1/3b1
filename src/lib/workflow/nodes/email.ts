export async function executeEmailNode(config: any) {
    const { to, subject, body } = config;

    if (!to || !subject) {
        throw new Error("Send Email node requires both 'to' and 'subject'");
    }
    if (!process.env.MAILERSEND_API_KEY) {
        throw new Error("MAILERSEND_API_KEY is not configured");
    }

    const res = await fetch("https://api.mailersend.com/v1/email", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${process.env.MAILERSEND_API_KEY}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            from: {
                email:
                    process.env.MAILERSEND_FROM_EMAIL ||
                    "no-reply@test-ywj2lpnzvykg7oqz.mlsender.net",
                name: "Workflow Bot",
            },
            to: [{ email: to }],
            subject,
            html: body,
            text: body,
        }),
    });

    if (!res.ok) {
        const errorText = await res.text();
        console.error("MailerSend error:", errorText);
        throw new Error("Failed to send email via MailerSend API");
    }

    return {
        success: true,
    };
}
