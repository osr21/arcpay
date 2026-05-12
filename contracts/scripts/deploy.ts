import { ethers, network } from "hardhat";
import * as fs from "fs";
import * as path from "path";

// Stablecoin addresses per network
const TOKEN_ADDRESSES: Record<string, { usdc: string; eurc: string }> = {
  // Ethereum Sepolia testnet — Circle's official USDC/EURC
  sepolia: {
    usdc: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    eurc: "0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4",
  },
  // Arc Network Testnet — replace with actual addresses once live
  arc: {
    usdc: process.env.ARC_USDC_ADDRESS ?? "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    eurc: process.env.ARC_EURC_ADDRESS ?? "0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4",
  },
  // Local Hardhat network — deploy mock ERC-20 tokens
  hardhat: { usdc: "", eurc: "" },
  localhost: { usdc: "", eurc: "" },
};

async function deployMockToken(name: string, symbol: string, decimals: number) {
  // Minimal ERC-20 mock for local testing
  const MockToken = await ethers.getContractFactory("MockERC20");
  const token = await MockToken.deploy(name, symbol, decimals);
  await token.waitForDeployment();
  return await token.getAddress();
}

async function main() {
  const [deployer] = await ethers.getSigners();
  const networkName = network.name;

  console.log(`\n🚀 Deploying ArcPay contracts to: ${networkName}`);
  console.log(`   Deployer: ${deployer.address}`);
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`   Balance:  ${ethers.formatEther(balance)} ETH\n`);

  let usdcAddress: string;
  let eurcAddress: string;

  if (networkName === "hardhat" || networkName === "localhost") {
    console.log("📦 Deploying mock ERC-20 tokens for local testing...");
    usdcAddress = await deployMockToken("USD Coin", "USDC", 6);
    eurcAddress = await deployMockToken("Euro Coin", "EURC", 6);
    console.log(`   Mock USDC: ${usdcAddress}`);
    console.log(`   Mock EURC: ${eurcAddress}`);
  } else {
    const addrs = TOKEN_ADDRESSES[networkName];
    if (!addrs) throw new Error(`No token addresses configured for network: ${networkName}`);
    usdcAddress = addrs.usdc;
    eurcAddress = addrs.eurc;
    console.log(`💰 Using existing tokens:`);
    console.log(`   USDC: ${usdcAddress}`);
    console.log(`   EURC: ${eurcAddress}`);
  }

  // Deploy InvoiceRegistry
  console.log("\n📄 Deploying InvoiceRegistry...");
  const InvoiceRegistry = await ethers.getContractFactory("InvoiceRegistry");
  const invoiceRegistry = await InvoiceRegistry.deploy(usdcAddress, eurcAddress);
  await invoiceRegistry.waitForDeployment();
  const registryAddress = await invoiceRegistry.getAddress();
  console.log(`   ✅ InvoiceRegistry: ${registryAddress}`);

  // Deploy PaymentEscrow (depends on InvoiceRegistry)
  console.log("\n🔒 Deploying PaymentEscrow...");
  const PaymentEscrow = await ethers.getContractFactory("PaymentEscrow");
  const paymentEscrow = await PaymentEscrow.deploy(registryAddress);
  await paymentEscrow.waitForDeployment();
  const escrowAddress = await paymentEscrow.getAddress();
  console.log(`   ✅ PaymentEscrow: ${escrowAddress}`);

  // Deploy InvoiceNFT
  console.log("\n🖼️  Deploying InvoiceNFT...");
  const InvoiceNFT = await ethers.getContractFactory("InvoiceNFT");
  const invoiceNFT = await InvoiceNFT.deploy();
  await invoiceNFT.waitForDeployment();
  const nftAddress = await invoiceNFT.getAddress();
  console.log(`   ✅ InvoiceNFT: ${nftAddress}`);

  // Write deployment addresses
  const deployment = {
    network: networkName,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      InvoiceRegistry: registryAddress,
      PaymentEscrow: escrowAddress,
      InvoiceNFT: nftAddress,
    },
    tokens: {
      USDC: usdcAddress,
      EURC: eurcAddress,
    },
  };

  const outDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const outFile = path.join(outDir, `${networkName}.json`);
  fs.writeFileSync(outFile, JSON.stringify(deployment, null, 2));
  console.log(`\n📝 Addresses written to: deployments/${networkName}.json`);

  // Also write a .env snippet for the frontend
  const envSnippet = `
# ArcPay contract addresses — ${networkName} (deployed ${deployment.deployedAt})
VITE_CHAIN_ID=${deployment.chainId}
VITE_INVOICE_REGISTRY_ADDRESS=${registryAddress}
VITE_PAYMENT_ESCROW_ADDRESS=${escrowAddress}
VITE_INVOICE_NFT_ADDRESS=${nftAddress}
VITE_USDC_ADDRESS=${usdcAddress}
VITE_EURC_ADDRESS=${eurcAddress}
`.trim();

  fs.writeFileSync(path.join(outDir, `${networkName}.env`), envSnippet);
  console.log(`📋 Frontend .env snippet written to: deployments/${networkName}.env`);

  console.log(`\n✅ All contracts deployed successfully on ${networkName}!\n`);
  console.log("Next steps:");
  if (networkName === "hardhat" || networkName === "localhost") {
    console.log("  1. Copy deployments/localhost.env → artifacts/arcpay/.env.local");
    console.log("  2. Run the frontend: pnpm --filter @workspace/arcpay run dev");
  } else {
    console.log(`  1. Copy deployments/${networkName}.env → artifacts/arcpay/.env.local`);
    console.log(`  2. Verify contracts: npx hardhat verify --network ${networkName} ${registryAddress} ${usdcAddress} ${eurcAddress}`);
  }

  return deployment;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
