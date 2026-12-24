#!/usr/bin/env bash
# Builds both variants of Ovelo Guard v1 with the pinned toolchain (Anchor.toml):
#   target/build/mainnet/      default features: no minting code, Jupiter route_v2 path (M8)
#   target/build/devnet-mock/  --features devnet-mock: mints at the oracle price (devnet, localnet)
# SBPF v0: anchor-cli 1.2.1 defaults to --arch v3, but SBPFv3 deployment is inactive on devnet
# and mainnet (feature BUwGLeF3…, checked 2026-11-14), so a v3 binary cannot be deployed there.
# Never deploys and never reads a wallet.
set -euo pipefail
cd "$(dirname "$0")/.."
# Never let `anchor build` create a program keypair: a missing or mismatched one is an error.
# CI has no program keypair and never deploys: OVELO_BUILD_NO_KEYPAIR=1 (refused outside CI)
# compiles for the checked-in program ID and deletes the throwaway keypair anchor writes.
ANCHOR_FLAGS=(--arch v0)
CHECK_FLAGS=()
if [ "${OVELO_BUILD_NO_KEYPAIR:-}" = "1" ]; then
  [ "${CI:-}" = "true" ] || { echo "OVELO_BUILD_NO_KEYPAIR is for CI only." >&2; exit 1; }
  ANCHOR_FLAGS+=(--ignore-keys)
  CHECK_FLAGS+=(--no-keypair)
fi
node scripts/check-program-id.mjs ${CHECK_FLAGS[@]+"${CHECK_FLAGS[@]}"}
# Set only once the check above has proved that no real keypair was there.
if [ "${#CHECK_FLAGS[@]}" -gt 0 ]; then trap 'rm -f target/deploy/ovelo_guard-keypair.json' EXIT; fi
for variant in mainnet devnet-mock; do
  if [ "$variant" = "mainnet" ]; then anchor build "${ANCHOR_FLAGS[@]}"; else anchor build "${ANCHOR_FLAGS[@]}" -- --features devnet-mock; fi
  mkdir -p "target/build/$variant"
  cp target/deploy/ovelo_guard.so target/idl/ovelo_guard.json "target/build/$variant/"
done
cmp -s target/build/mainnet/ovelo_guard.json target/build/devnet-mock/ovelo_guard.json \
  || { echo "The two builds produced different IDLs; the generated client must serve both." >&2; exit 1; }
# Leave the devnet-mock binary in target/deploy (what localnet and devnet run).
cp target/build/devnet-mock/ovelo_guard.so target/deploy/ovelo_guard.so
if [ "${#CHECK_FLAGS[@]}" -gt 0 ]; then rm -f target/deploy/ovelo_guard-keypair.json; fi
node scripts/check-program-id.mjs --require-idl ${CHECK_FLAGS[@]+"${CHECK_FLAGS[@]}"}
node scripts/check-build.mjs
