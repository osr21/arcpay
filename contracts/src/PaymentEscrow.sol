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
 * @title PaymentEscrow v3 — ArcPay Protocol
 * @notice Escrow contract with configurable protocol fee for ArcPay on Arc Network.
 * @dev Payers deposit USDC/EURC into escrow. On release, a protocol fee is deducted
 *      and sent to feeTo (ArcPay treasury), with the remainder going to the payee.
 *      Fee is in basis points: 1 bps = 0.01%. Hard cap: 500 bps (5%).
 *      Refunds always return the full amount to the payer — no fee on disputes.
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
        uint256 releaseDelay;
    }

    IInvoiceRegistry public immutable invoiceRegistry;

    address public owner;
    address public feeTo;            // Protocol fee recipient — ArcPay treasury wallet
    uint16  public feeBps;           // Fee in basis points, e.g. 30 = 0.30%
    uint16  public constant MAX_FEE_BPS = 500; // Hard cap: 5%

    mapping(uint256 => Escrow) public escrows;
    uint256 private _nextEscrowId = 1;

    event EscrowFunded(
        uint256 indexed escrowId,
        uint256 indexed invoiceId,
        address indexed payer,
        address payee,
        uint256 amount,
        address token
    );
    event EscrowReleased(
        uint256 indexed escrowId,
        uint256 indexed invoiceId,
        address payee,
        uint256 payeeAmount   // net amount after fee
    );
    event EscrowRefunded(
        uint256 indexed escrowId,
        uint256 indexed invoiceId,
        address payer,
        uint256 amount
    );
    event FeeCollected(
        uint256 indexed escrowId,
        address indexed feeTo,
        uint256 feeAmount,
        address token
    );
    event FeeUpdated(address indexed feeTo, uint16 feeBps);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    /**
     * @param _invoiceRegistry InvoiceRegistry contract address
     * @param _feeTo           ArcPay treasury wallet that receives protocol fees
     * @param _feeBps          Fee in basis points (30 = 0.30%)
     */
    constructor(address _invoiceRegistry, address _feeTo, uint16 _feeBps) {
        require(_invoiceRegistry != address(0), "PaymentEscrow: zero registry");
        require(_feeTo != address(0), "PaymentEscrow: zero feeTo");
        require(_feeBps <= MAX_FEE_BPS, "PaymentEscrow: fee exceeds max");
        invoiceRegistry = IInvoiceRegistry(_invoiceRegistry);
        owner = msg.sender;
        feeTo = _feeTo;
        feeBps = _feeBps;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "PaymentEscrow: only owner");
        _;
    }

    /**
     * @notice Update the protocol fee rate and recipient wallet.
     *         Bounded to MAX_FEE_BPS (5%) — cannot be made predatory.
     */
    function setFee(address _feeTo, uint16 _feeBps) external onlyOwner {
        require(_feeTo != address(0), "PaymentEscrow: zero feeTo");
        require(_feeBps <= MAX_FEE_BPS, "PaymentEscrow: fee exceeds max");
        feeTo = _feeTo;
        feeBps = _feeBps;
        emit FeeUpdated(_feeTo, _feeBps);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "PaymentEscrow: zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    /**
     * @notice Compute the protocol fee for a given amount.
     */
    function protocolFee(uint256 amount) public view returns (uint256) {
        return (amount * feeBps) / 10_000;
    }

    /**
     * @notice Fund escrow for an invoice — payer locks USDC/EURC.
     *         Caller must first ERC-20 approve this contract for `amount`.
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
        require(ok, "PaymentEscrow: transfer failed. Did you approve?");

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
     * @notice Release escrowed funds to payee, collecting the ArcPay protocol fee.
     *         Callable by the payer at any time, or by anyone once releaseDelay elapses.
     *         Payee receives: amount - protocolFee(amount).
     *         ArcPay feeTo receives: protocolFee(amount).
     */
    function releaseEscrow(uint256 escrowId) external {
        Escrow storage e = escrows[escrowId];
        require(e.status == EscrowStatus.Funded, "PaymentEscrow: not funded");
        require(
            msg.sender == e.payer ||
            (e.releaseDelay > 0 && block.timestamp >= e.fundedAt + e.releaseDelay),
            "PaymentEscrow: not authorized or delay not elapsed"
        );

        e.status = EscrowStatus.Released;
        e.releasedAt = block.timestamp;

        uint256 fee = protocolFee(e.amount);
        uint256 payeeAmount = e.amount - fee;

        if (fee > 0) {
            IERC20(e.token).transfer(feeTo, fee);
            emit FeeCollected(escrowId, feeTo, fee, e.token);
        }

        bool transferred = IERC20(e.token).transfer(e.payee, payeeAmount);
        require(transferred, "PaymentEscrow: payee transfer failed");

        // Best-effort registry update — never block the payment if invoice not found.
        try invoiceRegistry.markPaid(
            e.invoiceId,
            bytes32(uint256(uint160(address(this))))
        ) {} catch {}

        emit EscrowReleased(escrowId, e.invoiceId, e.payee, payeeAmount);
    }

    /**
     * @notice Refund full escrowed amount to payer. No fee on refunds.
     *         Only the payer can trigger a refund.
     */
    function refundEscrow(uint256 escrowId) external {
        Escrow storage e = escrows[escrowId];
        require(e.status == EscrowStatus.Funded, "PaymentEscrow: not funded");
        require(msg.sender == e.payer, "PaymentEscrow: only payer can refund");

        e.status = EscrowStatus.Refunded;
        IERC20(e.token).transfer(e.payer, e.amount);

        emit EscrowRefunded(escrowId, e.invoiceId, e.payer, e.amount);
    }
}
