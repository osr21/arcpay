import { useEffect, useState } from "react";
import { getTokenBalance, getDeployedAddresses, formatStablecoin } from "@/lib/onchain";

interface TokenBalanceResult {
  raw: bigint | null;
  formatted: string | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useTokenBalance(
  account: `0x${string}` | null,
  currency: "USDC" | "EURC" = "USDC"
): TokenBalanceResult {
  const [raw, setRaw] = useState<bigint | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = () => setTick((t) => t + 1);

  useEffect(() => {
    if (!account) {
      setRaw(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    const addresses = getDeployedAddresses();
    const tokenAddress = currency === "USDC" ? addresses.USDC : addresses.EURC;

    getTokenBalance(tokenAddress, account)
      .then((balance) => {
        if (!cancelled) {
          setRaw(balance);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to fetch balance");
          setIsLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [account, currency, tick]);

  return {
    raw,
    formatted: raw !== null ? formatStablecoin(raw, 6) : null,
    isLoading,
    error,
    refetch,
  };
}
