import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  FileText, 
  Code2, 
  Hexagon,
  Moon,
  Sun
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "./ui/button";
import { ConnectWalletButton } from "./connect-wallet-button";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { theme, setTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 border-r bg-card flex-shrink-0 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <Hexagon className="h-6 w-6 text-primary fill-primary/20" />
          <span className="font-sans font-bold text-lg tracking-tight">ArcPay</span>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          <Link href="/" className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
            location === "/"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          )}>
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </Link>
          <Link href="/invoices" className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
            location.startsWith("/invoices")
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          )}>
            <FileText className="h-4 w-4" />
            Invoices
          </Link>
          <Link href="/contracts" className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
            location === "/contracts"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          )}>
            <Code2 className="h-4 w-4" />
            Smart Contracts
          </Link>
        </nav>

        <div className="p-4 mt-auto border-t space-y-3">
          <ConnectWalletButton />
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start text-muted-foreground"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 mr-2" />
            ) : (
              <Moon className="h-4 w-4 mr-2" />
            )}
            Toggle Theme
          </Button>
          <div className="px-3 py-2 bg-secondary rounded-md text-xs text-muted-foreground">
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-foreground">Arc Network</span>
              <span className="h-2 w-2 rounded-full bg-green-500"></span>
            </div>
            <p>Sub-second finality</p>
            <p>$0.01/tx average fee</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-6 md:p-8 max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
