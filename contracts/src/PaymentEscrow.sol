// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
}

interface IInvoiceRegistry {
    function markPaid(uint256 id, bytes32 txHash) external;
}

/**
 * @title PaymentEscrow
 * @notice Escrow contract for milestone-based invoice payments on Arc Network
 * @dev Payers deposit USDC/EURC into escrow. Creator releases on milestone completion.
 *      Leverages Arc's sub-second finality for instant settlement confirmation.
 *      Fees paid in USDC (~$0.01/tx) — no ETH needed.
 */
contract PaymentEscrow {
    enum EscrowStatus { Funded, Released, Refunded, Disputed }

    struct Escrow {
        uint256 invoiceId;
        address payer;
        address payee;
        address token;
        uint256 amount;
        EscrowStatus status;
        uint256 fundedAt;
        uint256 releasedAt;
        uint256 releaseDelay;  // seconds before auto-release (0 = manual only)
    }

    IInvoiceRegistry public immutable invoiceRegistry;

    mapping(uint256 => Escrow) public escrows; // escrowId => Escrow
    uint256 private _nextEscrowId = 1;

    event EscrowFunded(
        uint256 indexed escrowId,
        uint256 indexed invoiceId,
        address indexed payer,
        address payee,
        uint256 amount,
        address token
    );

    event EscrowReleased(uint256 indexed escrowId, uint256 indexed invoiceId, address payee, uint256 amount);
    event EscrowRefunded(uint256 indexed escrowId, uint256 indexed invoiceId, address payer, uint256 amount);

    constructor(address _invoiceRegistry) {
        invoiceRegistry = IInvoiceRegistry(_invoiceRegistry);
    }

    /**
     * @notice Fund escrow for an invoice — payer locks USDC/EURC
     * @param invoiceId The InvoiceRegistry invoice ID
     * @param payee Who receives the funds on release
     * @param token USDC or EURC address on Arc
     * @param amount Amount to lock in escrow
     * @param releaseDelay Seconds until auto-release (0 = manual release only)
     */
    function fundEscrow(
        uint256 invoiceId,
        address payee,
        address token,
        uint256 amount,
        uint256 releaseDelay
    ) external returns (uint256 escrowId) {
        require(payee != address(0), "PaymentEscrow: invalid payee");
        require(amount > 0, "PaymentEscrow: amount must be positive");

        bool ok = IERC20(token).transferFrom(msg.sender, address(this), amount);
        require(ok, "PaymentEscrow: transfer failed");

        escrowId = _nextEscrowId++;
        escrows[escrowId] = Escrow({
            invoiceId: invoiceId,
            payer: msg.sender,
            payee: payee,
            token: token,
            amount: amount,
            status: EscrowStatus.Funded,
            fundedAt: block.timestamp,
            releasedAt: 0,
            releaseDelay: releaseDelay
        });

        emit EscrowFunded(escrowId, invoiceId, msg.sender, payee, amount, token);
    }

    /**
     * @notice Release escrow to payee (called by payer or after delay)
     */
    function releaseEscrow(uint256 escrowId) external {
        Escrow storage e = escrows[escrowId];
        require(e.status == EscrowStatus.Funded, "PaymentEscrow: not in funded state");
        require(
            msg.sender == e.payer ||
            (e.releaseDelay > 0 && block.timestamp >= e.fundedAt + e.releaseDelay),
            "PaymentEscrow: not authorized or delay not elapsed"
        );

        e.status = EscrowStatus.Released;
        e.releasedAt = block.timestamp;

        IERC20(e.token).transfer(e.payee, e.amount);

        // Mark invoice as paid in the registry
        invoiceRegistry.markPaid(
            e.invoiceId,
            bytes32(uint256(uint160(address(this))))
        );

        emit EscrowReleased(escrowId, e.invoiceId, e.payee, e.amount);
    }

    /**
     * @notice Refund escrow to payer (dispute resolution)
     */
    function refundEscrow(uint256 escrowId) external {
        Escrow storage e = escrows[escrowId];
        require(e.status == EscrowStatus.Funded, "PaymentEscrow: not in funded state");
        require(msg.sender == e.payer, "PaymentEscrow: only payer can refund");

        e.status = EscrowStatus.Refunded;
        IERC20(e.token).transfer(e.payer, e.amount);

        emit EscrowRefunded(escrowId, e.invoiceId, e.payer, e.amount);
    }
}
