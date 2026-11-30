// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract DigitalAssetRegistry {
    
    enum AssetType { DATASET, AI_MODEL, RESEARCH_OUTPUT, STUDENT_PROJECT }
    enum AssetStatus { ACTIVE, TRANSFERRED, REVOKED }
    
    struct Asset {
        uint256 assetId;
        string name;
        string description;
        AssetType assetType;
        address owner;
        address creator;
        uint256 creationDate;
        string ipfsHash; // Store asset metadata on IPFS
        AssetStatus status;
        bool exists;
    }
    
    struct AccessPermission {
        address user;
        uint256 grantedDate;
        uint256 expiryDate;
        bool isActive;
    }
    
    struct UsageRecord {
        address user;
        uint256 timestamp;
        string purpose;
    }
    
    // State variables
    uint256 private assetCounter;
    mapping(uint256 => Asset) public assets;
    mapping(uint256 => mapping(address => AccessPermission)) public accessPermissions;
    mapping(uint256 => UsageRecord[]) public usageHistory;
    mapping(address => uint256[]) public ownerAssets;
    
    // Events
    event AssetRegistered(
        uint256 indexed assetId,
        string name,
        AssetType assetType,
        address indexed creator,
        uint256 creationDate
    );
    
    event OwnershipTransferred(
        uint256 indexed assetId,
        address indexed previousOwner,
        address indexed newOwner,
        uint256 timestamp
    );
    
    event AccessGranted(
        uint256 indexed assetId,
        address indexed user,
        uint256 grantedDate,
        uint256 expiryDate
    );
    
    event AccessRevoked(
        uint256 indexed assetId,
        address indexed user,
        uint256 timestamp
    );
    
    event AssetUsed(
        uint256 indexed assetId,
        address indexed user,
        uint256 timestamp,
        string purpose
    );
    
    // Modifiers
    modifier onlyAssetOwner(uint256 _assetId) {
        require(assets[_assetId].exists, "Asset does not exist");
        require(assets[_assetId].owner == msg.sender, "Not asset owner");
        _;
    }
    
    modifier assetExists(uint256 _assetId) {
        require(assets[_assetId].exists, "Asset does not exist");
        _;
    }
    
    // Register a new digital asset
    function registerAsset(
        string memory _name,
        string memory _description,
        AssetType _assetType,
        string memory _ipfsHash
    ) public returns (uint256) {
        assetCounter++;
        uint256 newAssetId = assetCounter;
        
        Asset memory newAsset = Asset({
            assetId: newAssetId,
            name: _name,
            description: _description,
            assetType: _assetType,
            owner: msg.sender,
            creator: msg.sender,
            creationDate: block.timestamp,
            ipfsHash: _ipfsHash,
            status: AssetStatus.ACTIVE,
            exists: true
        });
        
        assets[newAssetId] = newAsset;
        ownerAssets[msg.sender].push(newAssetId);
        
        emit AssetRegistered(newAssetId, _name, _assetType, msg.sender, block.timestamp);
        
        return newAssetId;
    }
    
    // Transfer ownership of an asset
    function transferOwnership(uint256 _assetId, address _newOwner) 
        public 
        onlyAssetOwner(_assetId) 
    {
        require(_newOwner != address(0), "Invalid new owner address");
        require(_newOwner != assets[_assetId].owner, "Already the owner");
        
        address previousOwner = assets[_assetId].owner;
        assets[_assetId].owner = _newOwner;
        assets[_assetId].status = AssetStatus.TRANSFERRED;

        // Remove the asset from the previous owner's list (swap with the last entry, then pop).
        uint256[] storage previous = ownerAssets[previousOwner];
        for (uint256 i = 0; i < previous.length; i++) {
            if (previous[i] == _assetId) {
                previous[i] = previous[previous.length - 1];
                previous.pop();
                break;
            }
        }
        ownerAssets[_newOwner].push(_assetId);
        
        emit OwnershipTransferred(_assetId, previousOwner, _newOwner, block.timestamp);
    }
    
    // Grant access permission to a user
    function grantAccess(
        uint256 _assetId,
        address _user,
        uint256 _durationInDays
    ) public onlyAssetOwner(_assetId) {
        require(_user != address(0), "Invalid user address");
        
        uint256 expiryDate = block.timestamp + (_durationInDays * 1 days);
        
        accessPermissions[_assetId][_user] = AccessPermission({
            user: _user,
            grantedDate: block.timestamp,
            expiryDate: expiryDate,
            isActive: true
        });
        
        emit AccessGranted(_assetId, _user, block.timestamp, expiryDate);
    }
    
    // Revoke access permission
    function revokeAccess(uint256 _assetId, address _user) 
        public 
        onlyAssetOwner(_assetId) 
    {
        require(accessPermissions[_assetId][_user].isActive, "No active access");
        
        accessPermissions[_assetId][_user].isActive = false;
        
        emit AccessRevoked(_assetId, _user, block.timestamp);
    }
    
    // Record asset usage
    function recordUsage(uint256 _assetId, string memory _purpose) 
        public 
        assetExists(_assetId) 
    {
        require(
            assets[_assetId].owner == msg.sender || 
            hasActiveAccess(_assetId, msg.sender),
            "No permission to use this asset"
        );
        
        usageHistory[_assetId].push(UsageRecord({
            user: msg.sender,
            timestamp: block.timestamp,
            purpose: _purpose
        }));
        
        emit AssetUsed(_assetId, msg.sender, block.timestamp, _purpose);
    }
    
    // Check if user has active access
    function hasActiveAccess(uint256 _assetId, address _user) 
        public 
        view 
        returns (bool) 
    {
        AccessPermission memory permission = accessPermissions[_assetId][_user];
        return permission.isActive && block.timestamp <= permission.expiryDate;
    }
    
    // Get asset details
    function getAsset(uint256 _assetId) 
        public 
        view 
        assetExists(_assetId) 
        returns (Asset memory) 
    {
        return assets[_assetId];
    }
    
    // Get usage history for an asset
    function getUsageHistory(uint256 _assetId) 
        public 
        view 
        assetExists(_assetId) 
        returns (UsageRecord[] memory) 
    {
        return usageHistory[_assetId];
    }
    
    // Get assets owned by an address
    function getOwnerAssets(address _owner) 
        public 
        view 
        returns (uint256[] memory) 
    {
        return ownerAssets[_owner];
    }
    
    // Get access permission details
    function getAccessPermission(uint256 _assetId, address _user) 
        public 
        view 
        returns (AccessPermission memory) 
    {
        return accessPermissions[_assetId][_user];
    }
    
    // Get total number of registered assets
    function getTotalAssets() public view returns (uint256) {
        return assetCounter;
    }
}