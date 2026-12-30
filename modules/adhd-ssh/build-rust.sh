#!/usr/bin/env bash
# Builds the Rust SSH core for iPhone. Run before pod install, on macOS with rustup.
set -euo pipefail
cd "$(dirname "$0")/rust"
export IPHONEOS_DEPLOYMENT_TARGET=16.4
rustup target add aarch64-apple-ios
cargo build --release --locked --lib --target aarch64-apple-ios
cp target/aarch64-apple-ios/release/libadhd_ssh.a ../ios/
