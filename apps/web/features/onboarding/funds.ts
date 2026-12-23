/** True when the wallet can pay: USDC, USDT, or SOL left after token-account rent. */
export function canPay(input: {
  sol: bigint;
  usdc: bigint;
  usdt: bigint;
  needed: bigint;
}): boolean {
  return input.usdc > 0n || input.usdt > 0n || input.sol > input.needed;
}
