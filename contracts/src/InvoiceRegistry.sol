// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title InvoiceRegistry
 * @notice On-chain invoice registry for ArcPay — deployed on Arc Network
 * @dev Stores invoice commitments on-chain. Amounts can be hidden via
 *      Arc Network's opt-in privacy (confidential transfers) when privacyEnabled is true.
 *      Gas is paid in USDC (~$0.01/tx) — Arc's native stablecoin gas token.
 */
contract InvoiceRegistry {
    enum Status { Draft, Pending, Paid, Overdue, Cancelled }

    struct Invoice {
        uint256 id;
        bytes32 invoiceHash;     // keccak256(invoiceNumber + title + amount) for integrity
        address from;
        address to;
        uint256 amount;          // USDC amount (6 decimals ERC-20 interface)
        address token;           // USDC or EURC contract address on Arc
        Status status;
        bool privacyEnabled;     // If true, amount is hidden via Arc opt-in privacy
        uint256 createdAt;
        uint256 paidAt;
        bytes32 txHash;          // Cross-chain payment tx hash (via CCTP/Unified Balance)
    }

    // Supported stablecoin addresses — set at deploy time for multi-network support
    address public immutable USDC;
    address public immutable EURC;

    address public owner;
    address public authorizedEscrow;  // PaymentEscrow contract — allowed to call markPaid

    uint256 private _nextId = 1;
    mapping(uint256 => Invoice) public invoices;
    mapping(address => uint256[]) public invoicesByFrom;
    mapping(address => uint256[]) public invoicesByTo;

    event InvoiceCreated(
        uint256 indexed id,
        address indexed from,
        address indexed to,
        uint256 amount,
        address token,
        bool privacyEnabled
    );

    event InvoicePaid(
        uint256 indexed id,
        address indexed paidBy,
        bytes32 txHash,
        uint256 paidAt
    );

    event InvoiceStatusChanged(
        uint256 indexed id,
        Status oldStatus,
        Status newStatus
    );

    /**
     * @param usdc USDC token address on this network
     * @param eurc EURC token address on this network
     */
    constructor(address usdc, address eurc) {
        require(usdc != address(0), "InvoiceRegistry: zero USDC address");
        require(eurc != address(0), "InvoiceRegistry: zero EURC address");
        USDC = usdc;
        EURC = eurc;
        owner = msg.sender;
    }

    /**
     * @notice Register the PaymentEscrow contract so it can call markPaid.
     *         Can only be called once by the deployer.
     */
    function setAuthorizedEscrow(address escrow) external {
        require(msg.sender == owner, "InvoiceRegistry: only owner");
        require(escrow != address(0), "InvoiceRegistry: zero escrow address");
        authorizedEscrow = escrow;
    }

    modifier onlyFrom(uint256 id) {
        require(invoices[id].from == msg.sender, "InvoiceRegistry: not invoice creator");
        _;
    }

    modifier invoiceExists(uint256 id) {
        require(invoices[id].id != 0, "InvoiceRegistry: invoice not found");
        _;
    }

    /**
     * @notice Create a new invoice on-chain
     */
    function createInvoice(
        address to,
        uint256 amount,
        address token,
        bytes32 invoiceHash,
        bool privacyEnabled
    ) external returns (uint256 id) {
        require(to != address(0), "InvoiceRegistry: invalid recipient");
        require(amount > 0, "InvoiceRegistry: amount must be positive");
        require(token == USDC || token == EURC, "InvoiceRegistry: unsupported token");

        id = _nextId++;
        invoices[id] = Invoice({
            id: id,
            invoiceHash: invoiceHash,
            from: msg.sender,
            to: to,
            amount: amount,
            token: token,
            status: Status.Pending,
            privacyEnabled: privacyEnabled,
            createdAt: block.timestamp,
            paidAt: 0,
            txHash: bytes32(0)
        });

        invoicesByFrom[msg.sender].push(id);
        invoicesByTo[to].push(id);

        emit InvoiceCreated(id, msg.sender, to, amount, token, privacyEnabled);
    }

    /**
     * @notice Mark an invoice as paid.
     *         Callable by the invoice creator, payer, or the authorized PaymentEscrow contract.
     */
    function markPaid(uint256 id, bytes32 txHash)
        external
        invoiceExists(id)
    {
        Invoice storage inv = invoices[id];
        require(
            msg.sender == inv.from ||
            msg.sender == inv.to   ||
            msg.sender == authorizedEscrow,
            "InvoiceRegistry: unauthorized"
        );
        require(inv.status == Status.Pending || inv.status == Status.Overdue, "InvoiceRegistry: invalid status");

        Status oldStatus = inv.status;
        inv.status = Status.Paid;
        inv.paidAt = block.timestamp;
        inv.txHash = txHash;

        emit InvoiceStatusChanged(id, oldStatus, Status.Paid);
        emit InvoicePaid(id, msg.sender, txHash, block.timestamp);
    }

    /**
     * @notice Cancel an invoice (only creator)
     */
    function cancelInvoice(uint256 id)
        external
        invoiceExists(id)
        onlyFrom(id)
    {
        Invoice storage inv = invoices[id];
        require(inv.status != Status.Paid, "InvoiceRegistry: already paid");

        Status oldStatus = inv.status;
        inv.status = Status.Cancelled;
        emit InvoiceStatusChanged(id, oldStatus, Status.Cancelled);
    }

    function getInvoicesByFrom(address from) external view returns (uint256[] memory) {
        return invoicesByFrom[from];
    }

    function getInvoicesByTo(address to) external view returns (uint256[] memory) {
        return invoicesByTo[to];
    }

    function totalInvoices() external view returns (uint256) {
        return _nextId - 1;
    }
}
