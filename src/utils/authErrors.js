export function getAuthErrorMessage(error, emailRateLimitedMessage, fallbackMessage) {
  const code = String(error?.code || '').toLowerCase();
  const message = String(error?.message || '').toLowerCase();

  if (
    code === 'over_email_send_rate_limit' ||
    message.includes('email rate limit') ||
    message.includes('email rate exceeded')
  ) {
    return emailRateLimitedMessage;
  }

  return error?.message || fallbackMessage;
}
