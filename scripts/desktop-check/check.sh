#!/bin/sh
# Never the real app: it has another identifier and another home, so the user's data is safe.
set -eu
root=$(cd "$(dirname "$0")/../.." && pwd)
out="$root/src-tauri/target/desktop-check"
home=${CHECK_HOME:-$out/home}
app="$root/src-tauri/target/release/bundle/macos/Money Tale Check.app"
mkdir -p "$out" "$home/Documents" "$home/Downloads" "$home/Library"

case "${1:-}" in
build)
  cd "$root"
  pnpm tauri build --config '{"productName":"Money Tale Check","identifier":"com.example.moneytalecheck"}'
  swiftc -O scripts/desktop-check/ax.swift -o "$out/ax"
  ;;
start)
  HOME=$home CFFIXED_USER_HOME=$home "$app/Contents/MacOS/money-tale" >"$out/app.log" 2>&1 &
  echo $! >"$out/app.pid"
  echo "pid $!, home $home"
  ;;
gone)
  pid=$(cat "$out/app.pid")
  for _ in $(seq 1 24); do
    kill -0 "$pid" 2>/dev/null || { echo closed; exit 0; }
    sleep 0.25
  done
  echo "still running"
  exit 1
  ;;
stop)
  kill "$(cat "$out/app.pid")"
  ;;
ax)
  command=$2
  shift 2
  "$out/ax" "$command" "$(cat "$out/app.pid")" "$@"
  ;;
*)
  echo "usage: check.sh build | start | ax <command> ... | gone | stop" >&2
  exit 2
  ;;
esac
