#!/usr/bin/env bash
# Run with sudo on the server that ruhicomputers.work.gd points to:
#   sudo bash deploy/setup-domain.sh <PROXY_KEY> [email-for-letsencrypt]
set -euo pipefail
KEY="${1:?usage: setup-domain.sh <PROXY_KEY> [email]}"
EMAIL="${2:-}"
DOMAIN=ruhicomputers.work.gd
DIR="$(cd "$(dirname "$0")" && pwd)"

sed "s/__PROXY_KEY__/${KEY}/" "$DIR/nginx-ruhicomputers.conf" > /etc/nginx/sites-available/$DOMAIN
chmod 640 /etc/nginx/sites-available/$DOMAIN
ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/$DOMAIN
nginx -t
systemctl reload nginx

# Free SSL certificate from Let's Encrypt; certbot also adds the HTTPS server block and http->https redirect
if [ -n "$EMAIL" ]; then
  certbot --nginx -d "$DOMAIN" --redirect --agree-tos -m "$EMAIL" --non-interactive
else
  certbot --nginx -d "$DOMAIN" --redirect --agree-tos --register-unsafely-without-email --non-interactive
fi
systemctl reload nginx
echo "Done: https://$DOMAIN"
