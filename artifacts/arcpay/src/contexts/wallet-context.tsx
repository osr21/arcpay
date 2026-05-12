import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ARC_TESTNET, ARC_TESTNET_CHAIN_ID, getChainName, isArcNetwork } from "@/lib/arc-chain";

type WalletState =
  | { status: "disconnected" }
  | { status: "connecting" }
  | { status: "connected"; address: string; chainId: string; isArcNetwork: boolean }
  | { status: "error"; message: string };

interface WalletContextValue {
  state: WalletState;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToArc: () => Promise<void>;
  address: string | null;
  isConnected: boolean;
  isArcChain: boolean;
  chainName: string | null;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function getEthereum() {
  return (window as unknown as { ethereum?: EIP1193Provider }).ethereum ?? null;
}

interface EIP1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener: (event: string, handler: (...args: unknown[]) => void) => void;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({ status: "disconnected" });

  const setConnected = useCallback((address: string, chainId: string) => {
    setState({
      status: "connected",
      address,
      chainId,
      isArcNetwork: isArcNetwork(chainId),
    });
  }, []);

  useEffect(() => {
    const ethereum = getEthereum();
    if (!ethereum) return;

    const onAccountsChanged = (accounts: unknown) => {
      const list = accounts as string[];
      if (!list.length) {
        setState({ status: "disconnected" });
      } else {
        ethereum
          .request({ method: "eth_chainId" })
          .then((id) => setConnected(list[0], id as string))
          .catch(() => setState({ status: "disconnected" }));
      }
    };

    const onChainChanged = (chainId: unknown) => {
      setState((prev) => {
        if (prev.status === "connected") {
          const id = chainId as string;
          return { ...prev, chainId: id, isArcNetwork: isArcNetwork(id) };
        }
        return prev;
      });
    };

    ethereum.on("accountsChanged", onAccountsChanged);
    ethereum.on("chainChanged", onChainChanged);

    ethereum
      .request({ method: "eth_accounts" })
      .then((accounts) => {
        const list = accounts as string[];
        if (list.length) {
          ethereum
            .request({ method: "eth_chainId" })
            .then((id) => setConnected(list[0], id as string))
            .catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      ethereum.removeListener("accountsChanged", onAccountsChanged);
      ethereum.removeListener("chainChanged", onChainChanged);
    };
  }, [setConnected]);

  const connect = useCallback(async () => {
    const ethereum = getEthereum();
    if (!ethereum) {
      setState({ status: "error", message: "No wallet detected. Install MetaMask or a compatible browser wallet." });
      return;
    }
    setState({ status: "connecting" });
    try {
      const accounts = (await ethereum.request({ method: "eth_requestAccounts" })) as string[];
      const chainId = (await ethereum.request({ method: "eth_chainId" })) as string;
      setConnected(accounts[0], chainId);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Connection rejected";
      setState({ status: "error", message });
    }
  }, [setConnected]);

  const disconnect = useCallback(() => {
    setState({ status: "disconnected" });
  }, []);

  const switchToArc = useCallback(async () => {
    const ethereum = getEthereum();
    if (!ethereum) return;
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: ARC_TESTNET_CHAIN_ID }],
      });
    } catch (err: unknown) {
      const code = (err as { code?: number }).code;
      if (code === 4902) {
        await ethereum.request({
          method: "wallet_addEthereumChain",
          params: [ARC_TESTNET],
        });
      } else {
        throw err;
      }
    }
  }, []);

  const address = state.status === "connected" ? state.address : null;
  const isConnected = state.status === "connected";
  const isArcChain = state.status === "connected" ? state.isArcNetwork : false;
  const chainName =
    state.status === "connected" ? getChainName(state.chainId) : null;

  return (
    <WalletContext.Provider
      value={{ state, connect, disconnect, switchToArc, address, isConnected, isArcChain, chainName }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}
