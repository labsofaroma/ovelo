import { createHash } from "node:crypto";

/**
 * Order-independent fingerprint of a compiled Solana message. Wallets may re-serialize a
 * reviewed transaction (Solflare re-derives account order) and sign those bytes. The trade
 * is the same when the fee payer, lifetime, resource config, account roles and instructions
 * match, even if static account order and instruction indices differ.
 */

type Header = {
  numSignerAccounts: number;
  numReadonlySignerAccounts: number;
  numReadonlyNonSignerAccounts: number;
};

type Lookup = {
  lookupTableAddress: string;
  writableIndexes: readonly number[];
  readonlyIndexes: readonly number[];
};

type CompiledInstruction = {
  programAddressIndex: number;
  accountIndices?: readonly number[];
  data?: ArrayLike<number>;
};

export type CanonicalCompiledMessage = {
  version: number | "legacy";
  header: Header;
  staticAccounts: readonly string[];
  lifetimeToken: string;
  instructions?: readonly CompiledInstruction[];
  addressTableLookups?: readonly Lookup[];
};

type AccountRef =
  | { kind: "static"; address: string; signer: boolean; writable: boolean }
  | {
      kind: "lookup";
      table: string;
      index: number;
      writable: boolean;
    };

function loadedAccounts(lookups: readonly Lookup[] | undefined): AccountRef[] {
  if (!lookups?.length) return [];
  const writable: AccountRef[] = [];
  const readonly: AccountRef[] = [];
  for (const lookup of lookups) {
    for (const index of lookup.writableIndexes)
      writable.push({
        kind: "lookup",
        table: lookup.lookupTableAddress,
        index,
        writable: true,
      });
    for (const index of lookup.readonlyIndexes)
      readonly.push({
        kind: "lookup",
        table: lookup.lookupTableAddress,
        index,
        writable: false,
      });
  }
  return [...writable, ...readonly];
}

function staticRole(
  header: Header,
  index: number,
  staticCount: number,
): { signer: boolean; writable: boolean } {
  const signer = index < header.numSignerAccounts;
  const writable = signer
    ? index < header.numSignerAccounts - header.numReadonlySignerAccounts
    : index < staticCount - header.numReadonlyNonSignerAccounts;
  return { signer, writable };
}

function resolveAccount(
  message: CanonicalCompiledMessage,
  index: number,
): AccountRef {
  const staticCount = message.staticAccounts.length;
  if (index < staticCount) {
    const address = message.staticAccounts[index];
    if (!address) throw new Error("account index out of range");
    return {
      kind: "static",
      address,
      ...staticRole(message.header, index, staticCount),
    };
  }
  const loaded = loadedAccounts(message.addressTableLookups)[
    index - staticCount
  ];
  if (!loaded) throw new Error("account index out of range");
  return loaded;
}

function accountKey(account: AccountRef): string {
  return account.kind === "static"
    ? `s:${account.address}:${account.signer ? 1 : 0}:${account.writable ? 1 : 0}`
    : `l:${account.table}:${account.index}:${account.writable ? 1 : 0}`;
}

function bytesKey(data: ArrayLike<number> | undefined): string {
  return Buffer.from(data ? Uint8Array.from(data) : []).toString("base64");
}

function configKey(config: unknown): string {
  if (config == null) return "";
  return JSON.stringify(config, (_key, value) =>
    typeof value === "bigint" ? value.toString() : value,
  );
}

async function instructionsOf(message: CanonicalCompiledMessage) {
  if (message.instructions) {
    return message.instructions.map((instruction) => ({
      program: accountKey(
        resolveAccount(message, instruction.programAddressIndex),
      ),
      accounts: (instruction.accountIndices ?? []).map((index) =>
        accountKey(resolveAccount(message, index)),
      ),
      data: bytesKey(instruction.data),
    }));
  }
  const kit = await import("@solana/kit");
  const decompiled = kit.decompileTransactionMessage(
    message as Parameters<typeof kit.decompileTransactionMessage>[0],
  ) as {
    instructions: readonly {
      programAddress: string;
      accounts?: readonly { address: string; role: number }[];
      data?: ArrayLike<number>;
    }[];
    config?: unknown;
  };
  return {
    config: decompiled.config,
    instructions: decompiled.instructions.map((instruction) => ({
      program: instruction.programAddress,
      accounts: (instruction.accounts ?? []).map((account) => ({
        address: account.address,
        role: account.role,
      })),
      data: bytesKey(instruction.data),
    })),
  };
}

/** SHA-256 of the reviewed trade, ignoring static account order. */
export async function canonicalMessageHash(
  message: CanonicalCompiledMessage,
): Promise<string> {
  const resolved = await instructionsOf(message);
  const instructions = Array.isArray(resolved)
    ? resolved
    : resolved.instructions;
  const config = Array.isArray(resolved) ? "" : configKey(resolved.config);
  const staticAccounts = message.staticAccounts
    .map((address, index) =>
      accountKey({
        kind: "static",
        address,
        ...staticRole(message.header, index, message.staticAccounts.length),
      }),
    )
    .sort();
  const lookups = (message.addressTableLookups ?? [])
    .map(
      (lookup) =>
        `${lookup.lookupTableAddress}:${lookup.writableIndexes.join(",")}:${lookup.readonlyIndexes.join(",")}`,
    )
    .sort();
  const body = JSON.stringify({
    version: message.version,
    feePayer: message.staticAccounts[0] ?? "",
    blockhash: message.lifetimeToken,
    config,
    staticAccounts,
    lookups,
    instructions,
  });
  return createHash("sha256").update(body).digest("hex");
}
