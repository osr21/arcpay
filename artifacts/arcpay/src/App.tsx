import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WalletProvider } from "@/contexts/wallet-context";
import NotFound from "@/pages/not-found";

import Dashboard from "./pages/dashboard";
import InvoicesList from "./pages/invoices/list";
import InvoiceNew from "./pages/invoices/new";
import InvoiceDetail from "./pages/invoices/detail";
import PayPage from "./pages/pay";
import ContractsPage from "./pages/contracts";
import AnalyticsPage from "./pages/analytics";
import MainnetPage from "./pages/mainnet";
import { Layout } from "./components/layout";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/pay/:id" component={PayPage} />
      <Route>
        <Layout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/invoices" component={InvoicesList} />
            <Route path="/invoices/new" component={InvoiceNew} />
            <Route path="/invoices/:id" component={InvoiceDetail} />
            <Route path="/analytics" component={AnalyticsPage} />
            <Route path="/mainnet" component={MainnetPage} />
            <Route path="/contracts" component={ContractsPage} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WalletProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </WalletProvider>
    </QueryClientProvider>
  );
}

export default App;
