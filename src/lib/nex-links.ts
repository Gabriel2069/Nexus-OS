export function safeGoogleLink(value: unknown) {
  try {
    const u = new URL(String(value));
    return u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      [
        "docs.google.com",
        "calendar.google.com",
        "tasks.google.com",
        "drive.google.com",
        "mail.google.com",
        "keep.google.com",
        "meet.google.com",
        "contacts.google.com",
      ].includes(u.hostname)
      ? u.href
      : null;
  } catch {
    return null;
  }
}
