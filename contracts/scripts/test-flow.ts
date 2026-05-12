/**
 * ArcPay end-to-end flow test — runs against an in-process Hardhat network.
 *
 * Flow:
 *   1. Deploy MockERC20 (USDC) + InvoiceRegistry + PaymentEscrow + InvoiceNFT
 *   2. Authorize PaymentEscrow in InvoiceRegistry
 *   3. Mint 500 USDC to payer
 *   4. Invoice creator registers an invoice on-chain
 *   5. Payer approves PaymentEscrow and funds escrow
 *   6. Payer releases escrow → payee receives USDC, invoice marked Paid
 *   7. Mint InvoiceNFT to payee as a receipt
 *   8. Assert all final state
 *
 * Run: cd contracts && HARDHAT_DISABLE_TELEMETRY_PROMPT=true npx hardhat run scripts/test-flow.ts --network hardhat
 */
import { ethers } from "hardhat";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`ASSERTION FAILED: ${msg}`);
}

function log(msg: string) {
  process.stdout.write(msg + "\n");
}

async function main() {
  const [deployer, payee, payer] = await ethers.getSigners();

  log("\n══════════════════════════════════════════════════");
  log("  ArcPay End-to-End Flow Test");
  log("══════════════════════════════════════════════════\n");

  log(`Deployer : ${deployer.address}`);
  log(`Payee    : ${payee.address}  (invoice creator, receives USDC)`);
  log(`Payer    : ${payer.address}  (client, pays the invoice)\n`);

  // ── 1. Deploy contracts ──────────────────────────────────────────────────
  log("── Step 1: Deploy contracts ──────────────────────");

  const MockERC20 = await ethers.getContractFactory("MockERC20");
  const usdc = await MockERC20.deploy("USD Coin", "USDC", 6);
  await usdc.waitForDeployment();
  const usdcAddress = await usdc.getAddress();
  log(`  MockUSDC      : ${usdcAddress}`);

  const InvoiceRegistry = await ethers.getContractFactory("InvoiceRegistry");
  const registry = await InvoiceRegistry.deploy(usdcAddress, usdcAddress); // same addr for USDC/EURC in test
  await registry.waitForDeployment();
  const registryAddress = await registry.getAddress();
  log(`  InvoiceRegistry: ${registryAddress}`);

  const PaymentEscrow = await ethers.getContractFactory("PaymentEscrow");
  const escrow = await PaymentEscrow.deploy(registryAddress);
  await escrow.waitForDeployment();
  const escrowAddress = await escrow.getAddress();
  log(`  PaymentEscrow  : ${escrowAddress}`);

  const InvoiceNFT = await ethers.getContractFactory("InvoiceNFT");
  const nft = await InvoiceNFT.deploy();
  await nft.waitForDeployment();
  const nftAddress = await nft.getAddress();
  log(`  InvoiceNFT     : ${nftAddress}`);

  // ── 2. Authorize escrow ───────────────────────────────────────────────────
  log("\n── Step 2: Authorize PaymentEscrow in registry ───");
  await registry.connect(deployer).setAuthorizedEscrow(escrowAddress);
  const authorizedEscrow = await registry.authorizedEscrow();
  assert(authorizedEscrow === escrowAddress, "authorizedEscrow should be escrow contract");
  log(`  ✅ PaymentEscrow authorized`);

  // ── 3. Mint USDC to payer ─────────────────────────────────────────────────
  log("\n── Step 3: Fund payer with USDC ──────────────────");
  const invoiceAmount = ethers.parseUnits("500", 6); // 500 USDC
  await usdc.connect(deployer).mint(payer.address, invoiceAmount);
  const payerBalanceBefore = await usdc.balanceOf(payer.address);
  assert(payerBalanceBefore === invoiceAmount, "Payer should have 500 USDC");
  log(`  ✅ Payer balance: ${ethers.formatUnits(payerBalanceBefore, 6)} USDC`);

  // ── 4. Payee creates invoice on-chain ─────────────────────────────────────
  log("\n── Step 4: Payee registers invoice on-chain ──────");
  const invoiceHash = ethers.keccak256(ethers.toUtf8Bytes("ARC-2026-001:Smart Contract Audit"));
  const createTx = await registry.connect(payee).createInvoice(
    payer.address,   // to (the client/payer)
    invoiceAmount,   // amount
    usdcAddress,     // token
    invoiceHash,     // hash
    false            // privacyEnabled
  );
  const createReceipt = await createTx.wait();
  assert(createReceipt !== null, "Create tx should be mined");

  // Parse InvoiceCreated event to get on-chain ID
  let onChainInvoiceId = 1n;
  for (const log_ of createReceipt!.logs) {
    try {
      const parsed = registry.interface.parseLog({ topics: [...log_.topics], data: log_.data });
      if (parsed?.name === "InvoiceCreated") {
        onChainInvoiceId = parsed.args[0] as bigint;
      }
    } catch { /* skip */ }
  }
  log(`  ✅ Invoice #${onChainInvoiceId} created on-chain`);

  const invoice = await registry.invoices(onChainInvoiceId);
  assert(invoice.status === 1n, "Invoice should be Pending (status=1)"); // Status.Pending = 1
  assert(invoice.from === payee.address, "Invoice from should be payee");
  assert(invoice.to === payer.address, "Invoice to should be payer");
  log(`  ✅ Invoice status: Pending`);

  // ── 5. Payer approves escrow and funds it ─────────────────────────────────
  log("\n── Step 5: Payer funds escrow ────────────────────");
  await usdc.connect(payer).approve(escrowAddress, invoiceAmount);
  const allowance = await usdc.allowance(payer.address, escrowAddress);
  assert(allowance === invoiceAmount, "Allowance should equal invoice amount");
  log(`  ✅ Approved ${ethers.formatUnits(allowance, 6)} USDC to escrow`);

  const fundTx = await escrow.connect(payer).fundEscrow(
    onChainInvoiceId, // invoiceId
    payee.address,    // payee (receives on release)
    usdcAddress,      // token
    invoiceAmount,    // amount
    0                 // releaseDelay = 0 (instant release by payer)
  );
  const fundReceipt = await fundTx.wait();
  assert(fundReceipt !== null, "Fund tx should be mined");

  // Parse EscrowFunded event
  let escrowId = 1n;
  for (const log_ of fundReceipt!.logs) {
    try {
      const parsed = escrow.interface.parseLog({ topics: [...log_.topics], data: log_.data });
      if (parsed?.name === "EscrowFunded") {
        escrowId = parsed.args[0] as bigint;
      }
    } catch { /* skip */ }
  }
  log(`  ✅ Escrow #${escrowId} funded`);

  // Verify payer's balance went down
  const payerBalanceAfterFund = await usdc.balanceOf(payer.address);
  assert(payerBalanceAfterFund === 0n, "Payer should have 0 USDC after funding");
  log(`  ✅ Payer balance after fund: ${ethers.formatUnits(payerBalanceAfterFund, 6)} USDC`);

  const escrowBalance = await usdc.balanceOf(escrowAddress);
  assert(escrowBalance === invoiceAmount, "Escrow should hold the USDC");
  log(`  ✅ Escrow holds: ${ethers.formatUnits(escrowBalance, 6)} USDC`);

  // ── 6. Payer releases escrow ──────────────────────────────────────────────
  log("\n── Step 6: Payer releases escrow to payee ────────");
  const releaseTx = await escrow.connect(payer).releaseEscrow(escrowId);
  await releaseTx.wait();
  log(`  ✅ Escrow released`);

  // Verify payee received USDC
  const payeeBalance = await usdc.balanceOf(payee.address);
  assert(payeeBalance === invoiceAmount, "Payee should have received 500 USDC");
  log(`  ✅ Payee received: ${ethers.formatUnits(payeeBalance, 6)} USDC`);

  // Verify invoice is now Paid (status=2)
  const invoiceAfter = await registry.invoices(onChainInvoiceId);
  assert(invoiceAfter.status === 2n, "Invoice should be Paid (status=2)");
  log(`  ✅ Invoice status: Paid`);

  // ── 7. Mint InvoiceNFT to payee as receipt ────────────────────────────────
  log("\n── Step 7: Mint InvoiceNFT receipt to payee ──────");
  const mintTx = await nft.connect(payer).mint(
    payee.address,      // recipient
    onChainInvoiceId,   // invoiceId
    invoiceAmount,      // faceValue
    usdcAddress,        // token
    0                   // dueDate (0 = upon receipt)
  );
  const mintReceipt = await mintTx.wait();
  assert(mintReceipt !== null, "Mint tx should be mined");
  log(`  ✅ InvoiceNFT minted`);

  const nftBalance = await nft.balanceOf(payee.address);
  assert(nftBalance === 1n, "Payee should hold 1 InvoiceNFT");
  log(`  ✅ Payee NFT balance: ${nftBalance}`);

  const tokenByInvoice = await nft.tokenByInvoiceId(onChainInvoiceId);
  assert(tokenByInvoice > 0n, "NFT token ID should be > 0");
  log(`  ✅ NFT token ID: ${tokenByInvoice}`);

  // Verify tokenURI is set
  const uri = await nft.tokenURI(tokenByInvoice);
  assert(uri.startsWith("data:application/json;base64,"), "tokenURI should be data URI");
  log(`  ✅ tokenURI set`);

  // ── 8. Final state summary ────────────────────────────────────────────────
  log("\n══════════════════════════════════════════════════");
  log("  ✅ ALL ASSERTIONS PASSED");
  log("══════════════════════════════════════════════════");
  log(`\n  Invoice #${onChainInvoiceId}:`);
  log(`    Status     : Paid`);
  log(`    Payer USDC : ${ethers.formatUnits(await usdc.balanceOf(payer.address), 6)}`);
  log(`    Payee USDC : ${ethers.formatUnits(await usdc.balanceOf(payee.address), 6)}`);
  log(`    Payee NFTs : ${await nft.balanceOf(payee.address)}`);
  log(`    NFT token  : #${tokenByInvoice}\n`);
}

main().catch((err) => {
  console.error("\n❌ FLOW TEST FAILED:", err.message);
  process.exit(1);
});
