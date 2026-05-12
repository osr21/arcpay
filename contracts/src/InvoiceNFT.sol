// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title InvoiceNFT
 * @notice ERC-721 NFT representing a receivable invoice on Arc Network
 * @dev Each unpaid invoice can be minted as an NFT, enabling invoice financing:
 *      - Sell the NFT to a DeFi protocol or investor at a discount
 *      - Buyer receives the payment when the invoice is settled
 *      - Leverages Arc's $0.01 USDC gas and sub-second finality
 */
contract InvoiceNFT {
    // Minimal ERC-721 implementation

    string public name = "ArcPay Invoice";
    string public symbol = "ARCINV";

    struct InvoiceMetadata {
        uint256 invoiceId;      // InvoiceRegistry invoice ID
        address originalOwner;  // Who created/minted the NFT
        uint256 faceValue;      // Invoice amount (USDC 6 decimals)
        address token;          // USDC or EURC
        uint256 dueDate;        // Unix timestamp
        bool settled;           // Has the underlying invoice been paid
    }

    uint256 private _nextTokenId = 1;
    mapping(uint256 => address) public ownerOf;
    mapping(uint256 => address) public getApproved;
    mapping(address => uint256) public balanceOf;
    mapping(uint256 => InvoiceMetadata) public invoiceMetadata;
    mapping(uint256 => uint256) public tokenByInvoiceId;  // invoiceId => tokenId
    mapping(address => mapping(address => bool)) public isApprovedForAll;

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId);
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);
    event InvoiceNFTMinted(uint256 indexed tokenId, uint256 indexed invoiceId, address indexed minter, uint256 faceValue);
    event InvoiceNFTSettled(uint256 indexed tokenId, uint256 indexed invoiceId, address indexed holder);

    /**
     * @notice Mint an Invoice NFT representing an outstanding receivable
     * @param to Recipient of the NFT
     * @param invoiceId The InvoiceRegistry invoice ID
     * @param faceValue The invoice amount (can be sold at discount for financing)
     * @param token USDC or EURC token address
     * @param dueDate Unix timestamp when invoice is due
     */
    function mint(
        address to,
        uint256 invoiceId,
        uint256 faceValue,
        address token,
        uint256 dueDate
    ) external returns (uint256 tokenId) {
        require(to != address(0), "InvoiceNFT: mint to zero address");
        require(tokenByInvoiceId[invoiceId] == 0, "InvoiceNFT: invoice already tokenized");

        tokenId = _nextTokenId++;
        ownerOf[tokenId] = to;
        balanceOf[to]++;
        tokenByInvoiceId[invoiceId] = tokenId;

        invoiceMetadata[tokenId] = InvoiceMetadata({
            invoiceId: invoiceId,
            originalOwner: to,
            faceValue: faceValue,
            token: token,
            dueDate: dueDate,
            settled: false
        });

        emit Transfer(address(0), to, tokenId);
        emit InvoiceNFTMinted(tokenId, invoiceId, to, faceValue);
    }

    /**
     * @notice Mark invoice NFT as settled (called after payment confirmed)
     * @param tokenId The NFT token ID
     */
    function markSettled(uint256 tokenId) external {
        require(ownerOf[tokenId] != address(0), "InvoiceNFT: token does not exist");
        InvoiceMetadata storage meta = invoiceMetadata[tokenId];
        require(!meta.settled, "InvoiceNFT: already settled");
        meta.settled = true;
        emit InvoiceNFTSettled(tokenId, meta.invoiceId, ownerOf[tokenId]);
    }

    function transferFrom(address from, address to, uint256 tokenId) external {
        require(ownerOf[tokenId] == from, "InvoiceNFT: wrong owner");
        require(
            msg.sender == from ||
            msg.sender == getApproved[tokenId] ||
            isApprovedForAll[from][msg.sender],
            "InvoiceNFT: not authorized"
        );
        require(to != address(0), "InvoiceNFT: transfer to zero address");

        delete getApproved[tokenId];
        ownerOf[tokenId] = to;
        balanceOf[from]--;
        balanceOf[to]++;

        emit Transfer(from, to, tokenId);
    }

    function approve(address to, uint256 tokenId) external {
        address owner = ownerOf[tokenId];
        require(msg.sender == owner || isApprovedForAll[owner][msg.sender], "InvoiceNFT: not authorized");
        getApproved[tokenId] = to;
        emit Approval(owner, to, tokenId);
    }

    function setApprovalForAll(address operator, bool approved) external {
        isApprovedForAll[msg.sender][operator] = approved;
        emit ApprovalForAll(msg.sender, operator, approved);
    }

    function tokenURI(uint256 tokenId) external view returns (string memory) {
        require(ownerOf[tokenId] != address(0), "InvoiceNFT: token does not exist");
        InvoiceMetadata memory meta = invoiceMetadata[tokenId];
        return string(abi.encodePacked(
            "data:application/json;base64,",
            "{\"name\":\"ArcPay Invoice #",
            _toString(meta.invoiceId),
            "\",\"description\":\"A tokenized invoice receivable on Arc Network\",",
            "\"attributes\":[{\"trait_type\":\"Face Value\",\"value\":\"",
            _toString(meta.faceValue),
            "\"},{\"trait_type\":\"Settled\",\"value\":\"",
            meta.settled ? "true" : "false",
            "\"}]}"
        ));
    }

    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) return "0";
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) { digits++; temp /= 10; }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        return string(buffer);
    }

    function supportsInterface(bytes4 interfaceId) external pure returns (bool) {
        return interfaceId == 0x80ac58cd || // ERC-721
               interfaceId == 0x01ffc9a7;  // ERC-165
    }
}
