import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { getChainName } from "@/lib/arc-chain";
import {
  getDeployedChainIdHex,
  getDeployedChainId,
  getDeployedChainParams,
} from "@/lib/onchain";

type WalletState =
  | { status: "disconnected" }
  | { status: "connecting" }
  | { status: "connected"; address: string; chainId: string; isCorrectChain: boolean }
  | { status: "error"; message: string };

interface WalletContextValue {
  state: WalletState;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToDeployedChain: () => Promise<void>;
  address: string | null;
  isConnected: boolean;
  /** True when the wallet is on the same chain the contracts are deployed to */
  isCorrectChain: boolean;
  /** @deprecated use isCorrectChain */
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

function chainMatches(chainIdHex: string): boolean {
  const walletId = parseInt(chainIdHex, 16);
  return walletId === getDeployedChainId();
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({ status: "disconnected" });

  const setConnected = useCallback((address: string, chainId: string) => {
    setState({
      status: "connected",
      address,
      chainId,
      isCorrectChain: chainMatches(chainId),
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
          return { ...prev, chainId: id, isCorrectChain: chainMatches(id) };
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

  const switchToDeployedChain = useCallback(async () => {
    const ethereum = getEthereum();
    if (!ethereum) return;
    const targetChainId = getDeployedChainIdHex();
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: targetChainId }],
      });
    } catch (err: unknown) {
      const code = (err as { code?: number }).code;
      if (code === 4902) {
        // Chain not in wallet — try to add it
        const params = getDeployedChainParams();
        if (params) {
          try {
            await ethereum.request({
              method: "wallet_addEthereumChain",
              params: [params],
            });
          } catch {
            // User rejected adding the chain — silently ignore
          }
        }
      }
      // User rejected the switch — silently ignore (no unhandled throw)
    }
  }, []);

  const address = state.status === "connected" ? state.address : null;
  const isConnected = state.status === "connected";
  const isCorrectChain = state.status === "connected" ? state.isCorrectChain : false;
  const chainName =
    state.status === "connected" ? getChainName(state.chainId) : null;

  return (
    <WalletContext.Provider
      value={{
        state, connect, disconnect,
        switchToDeployedChain,
        /** @deprecated */ switchToArc: switchToDeployedChain,
        address, isConnected,
        isCorrectChain,
        isArcChain: isCorrectChain,
        chainName,
      } as WalletContextValue & { switchToArc: () => Promise<void> }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue & { switchToArc: () => Promise<void>; switchToDeployedChain: () => Promise<void> } {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx as WalletContextValue & { switchToArc: () => Promise<void>; switchToDeployedChain: () => Promise<void> };
}
