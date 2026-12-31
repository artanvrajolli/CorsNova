// ALLOWED_HOSTS is a comma-separated list of hostnames; each entry also covers
// its subdomains. When it is set, every other host is limited to GET and HEAD
// requests that return an image or a video. Unset or blank means no limits.
export function getAllowedHosts() {
  const hosts = (process.env.ALLOWED_HOSTS ?? '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  return hosts.length > 0 ? hosts : null;
}

export function isFullAccessHost(hostname, allowedHosts) {
  if (!allowedHosts) return true;
  const name = hostname.toLowerCase().replace(/\.$/, '');
  return allowedHosts.some((host) => name === host || name.endsWith(`.${host}`));
}

export function isMediaResponse(headers) {
  return /^(image|video)\//i.test(headers.get('content-type') ?? '');
}
