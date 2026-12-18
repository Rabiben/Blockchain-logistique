import json
import os
from web3 import Web3
from django.conf import settings

# Hardhat local network RPC URL
HARDHAT_RPC_URL = getattr(settings, 'HARDHAT_RPC_URL', 'http://127.0.0.1:8545')

# Contract address - deploy after running npx hardhat deploy
CONTRACT_ADDRESS = getattr(settings, 'SUPPLYCHAIN_CONTRACT_ADDRESS', None)

# ABI for the SupplyChain contract - simplified for core functions
SUPPLYCHAIN_ABI = json.loads('''[
    {
        "inputs": [
            {"internalType": "string", "name": "_reference", "type": "string"},
            {"internalType": "string", "name": "_name", "type": "string"},
            {"internalType": "string", "name": "_supplier", "type": "string"},
            {"internalType": "uint256", "name": "_quantity", "type": "uint256"},
            {"internalType": "string", "name": "_unit", "type": "string"}
        ],
        "stateMutability": "nonpayable",
        "type": "function",
        "name": "enterMaterial"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_materialId", "type": "uint256"},
            {"internalType": "string", "name": "_toWarehouse", "type": "string"}
        ],
        "stateMutability": "nonpayable",
        "type": "function",
        "name": "transferMaterial"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_materialId", "type": "uint256"},
            {"internalType": "uint256", "name": "_receivedQuantity", "type": "uint256"},
            {"internalType": "string", "name": "_destinationWarehouse", "type": "string"}
        ],
        "stateMutability": "nonpayable",
        "type": "function",
        "name": "receiveMaterial"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_materialId", "type": "uint256"},
            {"internalType": "uint256", "name": "_acceptedQuantity", "type": "uint256"}
        ],
        "stateMutability": "nonpayable",
        "type": "function",
        "name": "acceptMaterial"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_materialId", "type": "uint256"},
            {"internalType": "string", "name": "_reason", "type": "string"}
        ],
        "stateMutability": "nonpayable",
        "type": "function",
        "name": "rejectMaterial"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_materialId", "type": "uint256"},
            {"internalType": "string", "name": "_reason", "type": "string"}
        ],
        "stateMutability": "nonpayable",
        "type": "function",
        "name": "cancelMaterial"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_materialId", "type": "uint256"},
            {"internalType": "uint256", "name": "_scanTimestamp", "type": "uint256"}
        ],
        "stateMutability": "nonpayable",
        "type": "function",
        "name": "registerScan"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_materialId", "type": "uint256"}
        ],
        "stateMutability": "view",
        "type": "function",
        "name": "getMaterial"
    },
    {
        "inputs": [
            {"internalType": "string", "name": "_reference", "type": "string"}
        ],
        "stateMutability": "view",
        "type": "function",
        "name": "getMaterialStateByReference"
    },
    {
        "inputs": [
            {"internalType": "uint8", "name": "_state", "type": "uint8"}
        ],
        "stateMutability": "view",
        "type": "function",
        "name": "getMaterialsByState"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_materialId", "type": "uint256"}
        ],
        "stateMutability": "view",
        "type": "function",
        "name": "exists"
    },
    {
        "inputs": [],
        "stateMutability": "view",
        "type": "function",
        "name": "totalMaterials"
    },
    {
        "inputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
        "name": "renounceOwnership"
    }
]''')


class Web3Service:
    """Service for interacting with the SupplyChain smart contract via Web3."""

    def __init__(self):
        self.w3 = Web3(Web3.HTTPProvider(HARDHAT_RPC_URL))
        self.contract = None
        self._initialize_contract()

    def _initialize_contract(self):
        """Initialize the contract instance if address is set."""
        if self.w3.isConnected() and CONTRACT_ADDRESS:
            self.contract = self.w3.eth.contract(address=CONTRACT_ADDRESS, abi=SUPPLYCHAIN_ABI)

    @property
    def is_connected(self):
        """Check if connected to the Ethereum node."""
        return self.w3.isConnected()

    @property
    def contract_instance(self):
        """Get the contract instance, initializing if needed."""
        if self.contract is None:
            self._initialize_contract()
        return self.contract

    def is_deployed(self):
        """Check if the contract is deployed at the configured address."""
        if not CONTRACT_ADDRESS:
            return False
        if not self.is_connected:
            return False
        try:
            # Basic check: call a view function
            self.contract_instance.totalMaterials()
            return True
        except Exception:
            return False

    def enter_material(self, reference, name, supplier, quantity, unit, from_account=None):
        """
        Enter a new material into the supply chain.

        Args:
            reference: Reference code for the material
            name: Name of the material
            supplier: Supplier name
            quantity: Quantity
            unit: Unit of measurement
            from_account: Ethereum address to send from (defaults to first account)

        Returns:
            Transaction receipt
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed or initialized")

        args = [reference, name, supplier, quantity, unit]

        if from_account:
            tx = contract.functions.enterMaterial(*args).transact({'from': from_account})
        else:
            # Get default account
            accounts = self.w3.eth.accounts
            if accounts:
                tx = contract.functions.enterMaterial(*args).transact({'from': accounts[0]})
            else:
                raise ValueError("No accounts available")

        return self.w3.eth.waitForTransactionReceipt(tx)

    def transfer_material(self, material_id, to_warehouse, from_account=None):
        """
        Transfer material to another warehouse.

        Args:
            material_id: Material ID
            to_warehouse: Destination warehouse name
            from_account: Ethereum address to send from

        Returns:
            Transaction receipt
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        if from_account:
            tx = contract.functions.transferMaterial(material_id, to_warehouse).transact({'from': from_account})
        else:
            accounts = self.w3.eth.accounts
            if accounts:
                tx = contract.functions.transferMaterial(material_id, to_warehouse).transact({'from': accounts[0]})
            else:
                raise ValueError("No accounts available")

        return self.w3.eth.waitForTransactionReceipt(tx)

    def receive_material(self, material_id, received_quantity, destination_warehouse, from_account=None):
        """
        Record material receipt at destination warehouse.

        Args:
            material_id: Material ID
            received_quantity: Quantity received
            destination_warehouse: Destination warehouse name
            from_account: Ethereum address to send from

        Returns:
            Transaction receipt
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        if from_account:
            tx = contract.functions.receiveMaterial(material_id, received_quantity, destination_warehouse).transact({'from': from_account})
        else:
            accounts = self.w3.eth.accounts
            if accounts:
                tx = contract.functions.receiveMaterial(material_id, received_quantity, destination_warehouse).transact({'from': accounts[0]})
            else:
                raise ValueError("No accounts available")

        return self.w3.eth.waitForTransactionReceipt(tx)

    def accept_material(self, material_id, accepted_quantity, from_account=None):
        """
        Accept material quality.

        Args:
            material_id: Material ID
            accepted_quantity: Quantity accepted
            from_account: Ethereum address to send from

        Returns:
            Transaction receipt
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        if from_account:
            tx = contract.functions.acceptMaterial(material_id, accepted_quantity).transact({'from': from_account})
        else:
            accounts = self.w3.eth.accounts
            if accounts:
                tx = contract.functions.acceptMaterial(material_id, accepted_quantity).transact({'from': accounts[0]})
            else:
                raise ValueError("No accounts available")

        return self.w3.eth.waitForTransactionReceipt(tx)

    def reject_material(self, material_id, reason, from_account=None):
        """
        Reject material quality.

        Args:
            material_id: Material ID
            reason: Reason for rejection
            from_account: Ethereum address to send from

        Returns:
            Transaction receipt
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        if from_account:
            tx = contract.functions.rejectMaterial(material_id, reason).transact({'from': from_account})
        else:
            accounts = self.w3.eth.accounts
            if accounts:
                tx = contract.functions.rejectMaterial(material_id, reason).transact({'from': accounts[0]})
            else:
                raise ValueError("No accounts available")

        return self.w3.eth.waitForTransactionReceipt(tx)

    def cancel_material(self, material_id, reason, from_account=None):
        """
        Cancel a material shipment.

        Args:
            material_id: Material ID
            reason: Reason for cancellation
            from_account: Ethereum address to send from

        Returns:
            Transaction receipt
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        if from_account:
            tx = contract.functions.cancelMaterial(material_id, reason).transact({'from': from_account})
        else:
            accounts = self.w3.eth.accounts
            if accounts:
                tx = contract.functions.cancelMaterial(material_id, reason).transact({'from': accounts[0]})
            else:
                raise ValueError("No accounts available")

        return self.w3.eth.waitForTransactionReceipt(tx)

    def register_scan(self, material_id, scan_timestamp, from_account=None):
        """
        Register a QR code scan for material tracking.

        Args:
            material_id: Material ID
            scan_timestamp: Scan timestamp (Unix timestamp)
            from_account: Ethereum address to send from

        Returns:
            Transaction receipt
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        if from_account:
            tx = contract.functions.registerScan(material_id, scan_timestamp).transact({'from': from_account})
        else:
            accounts = self.w3.eth.accounts
            if accounts:
                tx = contract.functions.registerScan(material_id, scan_timestamp).transact({'from': accounts[0]})
            else:
                raise ValueError("No accounts available")

        return self.w3.eth.waitForTransactionReceipt(tx)

    def get_material(self, material_id):
        """
        Get material details by ID.

        Args:
            material_id: Material ID

        Returns:
            Material data dict or None
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        try:
            material = contract.functions.getMaterial(material_id).call()
            return {
                'id': material[0],
                'refCode': material[1],
                'name': material[2],
                'supplier': material[3],
                'currentWarehouse': material[4],
                'state': material[5],
                'quantity': material[6],
                'unit': material[7],
                'entryTimestamp': material[8],
                'lastUpdate': material[9],
                'loggedBy': material[10],
                'scanHistory': material[11]
            }
        except Exception:
            return None

    def get_material_state_by_reference(self, reference):
        """
        Get material state by reference code.

        Args:
            reference: Reference code

        Returns:
            MaterialState enum value or None
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        try:
            return contract.functions.getMaterialStateByReference(reference).call()
        except Exception:
            return None

    def get_materials_by_state(self, state):
        """
        Get all materials in a specific state.

        Args:
            state: MaterialState enum value

        Returns:
            List of material IDs
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        try:
            return contract.functions.getMaterialsByState(state).call()
        except Exception:
            return []

    def material_exists(self, material_id):
        """
        Check if material exists.

        Args:
            material_id: Material ID

        Returns:
            bool
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        try:
            return contract.functions.exists(material_id).call()
        except Exception:
            return False

    def get_total_materials(self):
        """
        Get total number of materials.

        Returns:
            uint256 total count
        """
        if not self.is_connected:
            raise ConnectionError("Not connected to Ethereum node")

        contract = self.contract_instance
        if not contract:
            raise ValueError("Contract not deployed")

        try:
            return contract.functions.totalMaterials().call()
        except Exception:
            return 0


# Convenience function for quick access
def get_web3_service():
    """Get a Web3 service instance for the current configuration."""
    return Web3Service()