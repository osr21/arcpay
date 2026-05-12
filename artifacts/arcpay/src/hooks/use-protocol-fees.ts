/**
 * useProtocolFees — reads FeeCollected events from ArcScan Blockscout API
 * and aggregates total fees earned by the ArcPay treasury wallet.
 */
import { useState, useEffect, useCallback } from "react";
import { getDeployedAddresses, getExplorerUrl } from "@/lib/onchain";

export interface FeeEvent {
  txHash: string;
  blockNumber: number;
  timestamp: number;
  feeAmount: string;   // human-readable (6 decimals)
  token: string;       // token address
  escrowId: string;
}

export interface ProtocolFeeStats {
  totalUsdc: number;
  totalEurc: number;
  eventCount: number;
  events: FeeEvent[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

const FEE_COLLECTED_TOPIC = "0x" +
  // keccak256("FeeCollected(uint256,address,uint256,address)")
  "3c8c14b7dc9ca84af1d784b9d95e7e8b5de3dc1be4ba00d97e9e4fdd065a1d5a";

function hexToDecimal(hex: string): bigint {
  return BigInt(hex);
}

function formatUnits(raw: bigint, decimals = 6): number {
  const divisor = BigInt(10 ** decimals);
  const whole = raw / divisor;
  const frac = raw % divisor;
  return Number(whole) + Number(frac) / 10 ** decimals;
}

export function useProtocolFees(): ProtocolFeeStats {
  const [events, setEvents] = useState<FeeEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch_ = useCallback(async () => {
    const addrs = getDeployedAddresses();
    const escrow = addrs.PaymentEscrow;
    if (!escrow || escrow === "0x0000000000000000000000000000000000000000") {
      setError("Contract not deployed");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const explorerBase = getExplorerUrl();
      const url = `${explorerBase}/api/v2/addresses/${escrow}/logs?topic=${FEE_COLLECTED_TOPIC}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`ArcScan API ${res.status}`);
      const data = await res.json();
      const items: FeeEvent[] = (data.items ?? []).map((log: {
        transaction_hash: string;
        block_number: number;
        block_timestamp: string;
        data: string;
        topics: string[];
      }) => {
        // topics: [sig, escrowId (indexed), feeTo (indexed)]
        // data: feeAmount (uint256), token (address)
        const rawData = log.data.slice(2); // strip 0x
        const feeAmountHex = "0x" + rawData.slice(0, 64);
        const tokenHex = "0x" + rawData.slice(64 + 24, 64 + 64); // last 20 bytes of second word
        const escrowIdHex = log.topics[1] ?? "0x0";
        const feeRaw = hexToDecimal(feeAmountHex);
        return {
          txHash: log.transaction_hash,
          blockNumber: log.block_number,
          timestamp: log.block_timestamp ? new Date(log.block_timestamp).getTime() : 0,
          feeAmount: formatUnits(feeRaw).toFixed(6),
          token: "0x" + tokenHex,
          escrowId: String(hexToDecimal(escrowIdHex)),
        };
      });
      setEvents(items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load fee events");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetch_(); }, [fetch_]);

  const usdc = getDeployedAddresses().USDC.toLowerCase();
  const totalUsdc = events
    .filter(e => e.token.toLowerCase() === usdc)
    .reduce((s, e) => s + parseFloat(e.feeAmount), 0);
  const totalEurc = events
    .filter(e => e.token.toLowerCase() !== usdc)
    .reduce((s, e) => s + parseFloat(e.feeAmount), 0);

  return { totalUsdc, totalEurc, eventCount: events.length, events, isLoading, error, refetch: fetch_ };
}
