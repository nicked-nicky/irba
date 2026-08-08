#!/bin/sh
set -e

load_secret() {
  local name="$1"
  local path="/run/secrets/$name"
  local var="$2"
  if [ -f "$path" ] && [ -z "$(eval echo \"\$$var\")" ]; then
    export "$var"="$(tr -d '\r\n ' < "$path")"
  fi
}

load_secret db_password DB_PASSWORD
load_secret bot_token BOT_TOKEN
load_secret jwt_secret JWT_SECRET

exec "$@"
