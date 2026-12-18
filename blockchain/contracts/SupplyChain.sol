// SPDX-License-Identifier: MIT
// ARYMAK Supply Chain Smart Contract
// Personne 6 - Blockchain Integration

pragma solidity ^0.8.24;

/**
 * @title SupplyChain
 * @notice Smart contract for supply chain traceability
 * @dev This contract tracks the journey of materials from supplier to final destination,
 * integrating with the ARYMAK Django backend for full traceability.
 */
contract SupplyChain {
    // Material states
    enum MaterialState {
        RawMaterial,     // At supplier/warehouse
        InTransit,       // In transit between warehouses
        Received,        // At destination warehouse
        Accepted,        // Quality accepted
        Rejected,        // Quality rejected
        Cancelled        // Shipment cancelled
    }

    // Transaction types
    enum TransactionType {
        ENTRY,           // New material entry
        TRANSFER,        // Transfer between warehouses
        RECEIPT,         // Material received
        ACCEPTANCE,      // Quality accepted
        REJECTION,       // Quality rejected
        CANCELLATION     // Shipment cancelled
    }

    // Event: New material entry
    event MaterialEntered(
        uint256 indexed materialId,
        string indexed refCode,
        string name,
        string supplier,
        uint256 quantity,
        string unit,
        uint256 timestamp
    );

    // Event: Material transferred
    event MaterialTransferred(
        uint256 indexed materialId,
        string indexed fromWarehouse,
        string indexed toWarehouse,
        uint256 timestamp
    );

    // Event: Material received
    event MaterialReceived(
        uint256 indexed materialId,
        string indexed destinationWarehouse,
        uint256 receivedQuantity,
        uint256 timestamp
    );

    // Event: Material accepted
    event MaterialAccepted(
        uint256 indexed materialId,
        string indexed destinationWarehouse,
        uint256 acceptedQuantity,
        uint256 timestamp
    );

    // Event: Material rejected
    event MaterialRejected(
        uint256 indexed materialId,
        string indexed destinationWarehouse,
        string reason,
        uint256 timestamp
    );

    // Event: Material cancelled
    event MaterialCancelled(
        uint256 indexed materialId,
        string indexed reason,
        uint256 timestamp
    );

    // Structure for material tracking
    struct Material {
        uint256 id;
        string refCode;
        string name;
        string supplier;
        string currentWarehouse;
        MaterialState state;
        uint256 quantity;
        string unit;
        uint256 entryTimestamp;
        uint256 lastUpdate;
        address loggedBy;
        uint256[] scanHistory;  // QR code scan timestamps
    }

    // Mapping of material IDs to material records
    mapping(uint256 => Material) public materials;
    uint256 public materialCounter = 0;

    // Owner - typically the admin/manager
    address public owner;

    // Constructor
    constructor() {
        owner = msg.sender;
    }

    // Modifier: only owner
    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    // Modifier: prevent replay
    uint256 public constant REPLAY_GUARD_SIZE = 10;
    uint256[REPLAY_GUARD_SIZE] public replayGuard;
    uint256 public replayIndex = 0;

    modifier noReplay() {
        uint256 idx = replayIndex % REPLAY_GUARD_SIZE;
        require(replayGuard[idx] != block.timestamp, "Replay detected");
        replayGuard[idx] = block.timestamp;
        _;
    }

    /**
     * @notice Enter a new material into the supply chain
     * @param _reference Reference code for the material
     * @param _name Name of the material
     * @param _supplier Supplier name
     * @param _quantity Quantity
     * @param _unit Unit of measurement
     * @return materialId The ID of the created material
     */
    function enterMaterial(
        string calldata _reference,
        string calldata _name,
        string calldata _supplier,
        uint256 _quantity,
        string calldata _unit
    ) external onlyOwner noReplay returns (uint256 materialId) {
        materialId = ++materialCounter;

        materials[materialId] = Material({
            id: materialId,
            refCode: _reference,
            name: _name,
            supplier: _supplier,
            currentWarehouse: "Entrepot Source",
            state: MaterialState.RawMaterial,
            quantity: _quantity,
            unit: _unit,
            entryTimestamp: block.timestamp,
            lastUpdate: block.timestamp,
            loggedBy: msg.sender,
            scanHistory: new uint256[](0)
        });

        emit MaterialEntered(
            materialId,
            _reference,
            _name,
            _supplier,
            _quantity,
            _unit,
            block.timestamp
        );
    }

    /**
     * @notice Transfer material to another warehouse
     * @param _materialId Material ID
     * @param _toWarehouse Destination warehouse
     */
    function transferMaterial(
        uint256 _materialId,
        string calldata _toWarehouse
    ) external onlyOwner noReplay {
        require(_materialId <= materialCounter, "Material not found");
        Material storage mat = materials[_materialId];

        require(mat.state == MaterialState.RawMaterial || mat.state == MaterialState.InTransit,
            "Material can only be transferred from RawMaterial or InTransit state");

        string memory fromWarehouse = mat.currentWarehouse;
        mat.currentWarehouse = _toWarehouse;
        mat.state = MaterialState.InTransit;
        mat.lastUpdate = block.timestamp;

        emit MaterialTransferred(
            _materialId,
            fromWarehouse,
            _toWarehouse,
            block.timestamp
        );
    }

    /**
     * @notice Record material receipt at destination
     * @param _materialId Material ID
     * @param _receivedQuantity Quantity received
     * @param _destinationWarehouse Destination warehouse name
     */
    function receiveMaterial(
        uint256 _materialId,
        uint256 _receivedQuantity,
        string calldata _destinationWarehouse
    ) external onlyOwner noReplay {
        require(_materialId <= materialCounter, "Material not found");
        Material storage mat = materials[_materialId];

        require(mat.state == MaterialState.InTransit,
            "Material must be InTransit to be received");

        mat.quantity = _receivedQuantity;
        mat.currentWarehouse = _destinationWarehouse;
        mat.state = MaterialState.Received;
        mat.lastUpdate = block.timestamp;

        emit MaterialReceived(
            _materialId,
            _destinationWarehouse,
            _receivedQuantity,
            block.timestamp
        );
    }

    /**
     * @notice Accept material quality
     * @param _materialId Material ID
     * @param _acceptedQuantity Quantity accepted
     */
    function acceptMaterial(
        uint256 _materialId,
        uint256 _acceptedQuantity
    ) external onlyOwner noReplay {
        require(_materialId <= materialCounter, "Material not found");
        Material storage mat = materials[_materialId];

        require(mat.state == MaterialState.Received,
            "Material must be Received to be accepted");

        mat.quantity = _acceptedQuantity;
        mat.state = MaterialState.Accepted;
        mat.lastUpdate = block.timestamp;

        emit MaterialAccepted(
            _materialId,
            mat.currentWarehouse,
            _acceptedQuantity,
            block.timestamp
        );
    }

    /**
     * @notice Reject material quality
     * @param _materialId Material ID
     * @param _reason Reason for rejection
     */
    function rejectMaterial(
        uint256 _materialId,
        string calldata _reason
    ) external onlyOwner noReplay {
        require(_materialId <= materialCounter, "Material not found");
        Material storage mat = materials[_materialId];

        mat.state = MaterialState.Rejected;
        mat.lastUpdate = block.timestamp;
        mat.loggedBy = msg.sender;

        emit MaterialRejected(
            _materialId,
            mat.currentWarehouse,
            _reason,
            block.timestamp
        );
    }

    /**
     * @notice Cancel a material shipment
     * @param _materialId Material ID
     * @param _reason Reason for cancellation
     */
    function cancelMaterial(
        uint256 _materialId,
        string calldata _reason
    ) external onlyOwner noReplay {
        require(_materialId <= materialCounter, "Material not found");
        Material storage mat = materials[_materialId];

        mat.state = MaterialState.Cancelled;
        mat.lastUpdate = block.timestamp;
        mat.loggedBy = msg.sender;

        emit MaterialCancelled(
            _materialId,
            _reason,
            block.timestamp
        );
    }

    /**
     * @notice Register a QR code scan for material tracking
     * @param _materialId Material ID
     * @param _scanTimestamp Scan timestamp
     */
    function registerScan(uint256 _materialId, uint256 _scanTimestamp) external onlyOwner noReplay {
        require(_materialId <= materialCounter, "Material not found");
        Material storage mat = materials[_materialId];

        // Add to scan history
        mat.scanHistory.push(_scanTimestamp);
        mat.lastUpdate = block.timestamp;

        // Update state based on scans (e.g., if enough scans, mark as received)
        if (mat.state == MaterialState.RawMaterial && mat.scanHistory.length >= 3) {
            mat.state = MaterialState.InTransit;
        }
    }

    /**
     * @notice Get material details
     * @param _materialId Material ID
     * @return Material struct
     */
    function getMaterial(uint256 _materialId) public view returns (Material memory) {
        require(_materialId <= materialCounter, "Material not found");
        return materials[_materialId];
    }

    /**
     * @notice Get material state by reference
     * @param _reference Reference code
     * @return Material state
     */
    function getMaterialStateByReference(string calldata _reference) public view returns (MaterialState) {
        for (uint256 i = 1; i <= materialCounter; i++) {
            Material memory mat = materials[i];
            if (keccak256(bytes(mat.refCode)) == keccak256(bytes(_reference))) {
                return mat.state;
            }
        }
        return MaterialState.Cancelled; // Not found, return a default state
    }

    /**
     * @notice Get all materials in a specific state
     * @param _state Material state to filter by
     * @return Array of material IDs
     */
    function getMaterialsByState(MaterialState _state) public view returns (uint256[] memory) {
        uint256 count = 0;
        uint256[] memory ids = new uint256[](materialCounter);

        for (uint256 i = 1; i <= materialCounter; i++) {
            Material memory mat = materials[i];
            if (mat.state == _state) {
                ids[count++] = i;
            }
        }

        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = ids[i];
        }
        return result;
    }

    /**
     * @notice Check if material exists
     * @param _materialId Material ID
     * @return True if material exists
     */
    function exists(uint256 _materialId) public view returns (bool) {
        return _materialId <= materialCounter;
    }

    /**
     * @notice Get material count
     * @return Total number of materials
     */
    function totalMaterials() public view returns (uint256) {
        return materialCounter;
    }

    /**
     * @notice Renounce ownership (make contract ownerless)
     */
    function renounceOwnership() external onlyOwner {
        owner = address(0);
    }
}