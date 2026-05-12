import { useWallet } from "@/contexts/wallet-context";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Wallet, LogOut, RefreshCw, AlertTriangle, Copy, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function truncate(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function ConnectWalletButton() {
  const { state, connect, disconnect, switchToArc, address, isConnected, isArcChain, chainName } = useWallet();
  const { toast } = useToast();

  const handleCopy = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      toast({ title: "Address copied", description: address });
    }
  };

  if (state.status === "connecting") {
    return (
      <Button variant="outline" size="sm" className="w-full justify-start gap-2" disabled>
        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
        Connecting…
      </Button>
    );
  }

  if (state.status === "error") {
    return (
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start gap-2 text-destructive border-destructive/40"
        onClick={connect}
      >
        <AlertTriangle className="h-3.5 w-3.5" />
        Retry connection
      </Button>
    );
  }

  if (!isConnected || !address) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start gap-2"
        onClick={connect}
        data-testid="button-connect-wallet"
      >
        <Wallet className="h-3.5 w-3.5" />
        Connect Wallet
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start gap-2"
          data-testid="button-wallet-connected"
        >
          <span
            className={`h-2 w-2 rounded-full flex-shrink-0 ${isArcChain ? "bg-green-500" : "bg-amber-400"}`}
          />
          <span className="font-mono text-xs">{truncate(address)}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
          Connected Wallet
        </DropdownMenuLabel>
        <DropdownMenuLabel className="font-mono text-xs pt-0 pb-1 break-all">
          {address}
        </DropdownMenuLabel>

        {chainName && (
          <div className="px-2 pb-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full font-medium ${
                isArcChain
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isArcChain ? "bg-green-500" : "bg-amber-400"}`} />
              {chainName}
            </span>
          </div>
        )}

        <DropdownMenuSeparator />

        {!isArcChain && (
          <DropdownMenuItem onClick={switchToArc} className="text-amber-600 dark:text-amber-400 gap-2">
            <RefreshCw className="h-3.5 w-3.5" />
            Switch to Arc Network
          </DropdownMenuItem>
        )}

        <DropdownMenuItem onClick={handleCopy} className="gap-2">
          <Copy className="h-3.5 w-3.5" />
          Copy address
        </DropdownMenuItem>

        <DropdownMenuItem asChild className="gap-2">
          <a
            href={`https://explorer.arc.network/address/${address}`}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View on Explorer
          </a>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={disconnect} className="gap-2 text-muted-foreground">
          <LogOut className="h-3.5 w-3.5" />
          Disconnect
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
