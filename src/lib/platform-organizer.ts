import "server-only";

export function isPlatformOrganizerEmail(email: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  const allowedEmails = new Set(
    [
      process.env.PLATFORM_ORGANIZER_EMAILS,
      process.env.PLATFORM_ADMIN_EMAILS,
    ]
      .filter(Boolean)
      .join(",")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean)
  );
  return allowedEmails.has(normalizedEmail);
}
