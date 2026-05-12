import { useListContracts } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { truncateAddress } from "@/lib/utils";
import { Copy, ExternalLink, Code2, Database } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function ContractsPage() {
  const { data: contracts, isLoading } = useListContracts();
  const { toast } = useToast();

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Address copied",
      description: "Smart contract address copied to clipboard.",
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Smart Contracts</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Registry of core ArcPay protocol contracts deployed on the Arc Network. 
          Use these addresses to interact with the protocol programmatically.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3].map(i => (
            <Card key={i} className="h-[250px]">
              <CardHeader>
                <Skeleton className="h-6 w-48 mb-2" />
                <Skeleton className="h-4 w-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-10 w-full mb-4" />
                <div className="flex gap-2 mt-auto pt-6">
                  <Skeleton className="h-9 w-24" />
                  <Skeleton className="h-9 w-24" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
          {contracts?.map((contract) => (
            <Card key={contract.address} className="flex flex-col border-primary/10 hover:border-primary/30 transition-colors shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start mb-2">
                  <div className="p-2 bg-primary/10 text-primary rounded-md">
                    <Database className="h-5 w-5" />
                  </div>
                  <Badge variant="outline" className="bg-secondary text-secondary-foreground font-mono text-xs">
                    {contract.network}
                  </Badge>
                </div>
                <CardTitle className="text-xl">{contract.name}</CardTitle>
                <CardDescription className="line-clamp-2 h-10">
                  {contract.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-end">
                <div className="bg-muted rounded-md p-3 mb-6 flex items-center justify-between border">
                  <div className="overflow-hidden">
                    <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Contract Address</p>
                    <p className="font-mono text-sm truncate pr-4">{truncateAddress(contract.address)}</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 flex-shrink-0"
                    onClick={() => handleCopy(contract.address)}
                    title="Copy address"
                  >
                    <Copy className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
                
                <div className="flex gap-3 mt-auto">
                  {contract.explorerUrl && (
                    <Button variant="outline" className="flex-1" asChild>
                      <a href={contract.explorerUrl} target="_blank" rel="noreferrer">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Explorer
                      </a>
                    </Button>
                  )}
                  <Button variant="secondary" className="flex-1" onClick={() => {
                    navigator.clipboard.writeText(contract.abi);
                    toast({ title: "ABI Copied", description: "Contract ABI copied to clipboard." });
                  }}>
                    <Code2 className="mr-2 h-4 w-4" />
                    Copy ABI
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      <div className="rounded-lg bg-primary/5 border border-primary/20 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 mt-8">
        <div>
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <Code2 className="h-5 w-5 text-primary" />
            Build on ArcPay
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-xl">
            Integrate cross-border settlement directly into your application using our SDK and smart contracts.
          </p>
        </div>
        <Button>Read Documentation</Button>
      </div>
    </div>
  );
}
