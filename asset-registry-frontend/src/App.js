import React, { useState, useEffect } from 'react';
import deployment from './contract.json';
import { AlertCircle, CheckCircle, Database, Brain, FileText, Code, Calendar, User, Key, Clock, Share2, Shield } from 'lucide-react';
import { ethers } from 'ethers';

// Written by scripts/deploy_local.js; the default is the first deployment on a fresh Hardhat node.
const CONTRACT_ADDRESS = deployment.address;
// JSON-RPC endpoint of the chain used in demo-wallet mode (the Hardhat node, or /rpc when served by server.js).
const RPC_URL = process.env.REACT_APP_RPC_URL || (window.location.port === '3000' ? 'http://127.0.0.1:8545' : `${window.location.origin}/rpc`);
// Hardhat's well-known development accounts: public test keys that only hold fake ETH on a local chain.
const DEMO_ACCOUNTS = [
  { label: 'Researcher (account #0)', key: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80' },
  { label: 'Lab partner (account #1)', key: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d' },
  { label: 'Student (account #2)', key: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a' },
];
const CONTRACT_ABI = [
  "function registerAsset(string name, string description, uint8 assetType, string ipfsHash) returns (uint256)",
  "function transferOwnership(uint256 assetId, address newOwner)",
  "function grantAccess(uint256 assetId, address user, uint256 durationInDays)",
  "function revokeAccess(uint256 assetId, address user)",
  "function recordUsage(uint256 assetId, string purpose)",
  "function getAsset(uint256 assetId) view returns (tuple(uint256 assetId, string name, string description, uint8 assetType, address owner, address creator, uint256 creationDate, string ipfsHash, uint8 status, bool exists))",
  "function getUsageHistory(uint256 assetId) view returns (tuple(address user, uint256 timestamp, string purpose)[])",
  "function getOwnerAssets(address owner) view returns (uint256[])",
  "function hasActiveAccess(uint256 assetId, address user) view returns (bool)",
  "function getTotalAssets() view returns (uint256)",
  "event AssetRegistered(uint256 indexed assetId, string name, uint8 assetType, address indexed creator, uint256 creationDate)",
  "event OwnershipTransferred(uint256 indexed assetId, address indexed previousOwner, address indexed newOwner, uint256 timestamp)",
  "event AccessGranted(uint256 indexed assetId, address indexed user, uint256 grantedDate, uint256 expiryDate)"
];

const AssetTypeIcons = {
  0: Database,
  1: Brain,
  2: FileText,
  3: Code
};

const AssetTypeNames = {
  0: 'Dataset',
  1: 'AI Model',
  2: 'Research Output',
  3: 'Student Project'
};

export default function DigitalAssetRegistry() {
  const [account, setAccount] = useState('');
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('register');
  const [myAssets, setMyAssets] = useState([]);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [usageHistory, setUsageHistory] = useState([]);

  // Form states
  const [registerForm, setRegisterForm] = useState({
    name: '',
    description: '',
    assetType: '0',
    ipfsHash: ''
  });

  const [transferForm, setTransferForm] = useState({
    assetId: '',
    newOwner: ''
  });

  const [accessForm, setAccessForm] = useState({
    assetId: '',
    userAddress: '',
    duration: '30'
  });

  const [demoIndex, setDemoIndex] = useState(null);

  const [usageForm, setUsageForm] = useState({
    assetId: '',
    purpose: ''
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const { ethereum } = window;
      if (ethereum) {
        console.log('MetaMask detected:', ethereum);
        checkIfWalletIsConnected();
      } else {
        setMessage({ type: 'info', text: 'No browser wallet found: pick a demo account to use the local chain.' });
      }
    }
  }, []);

  useEffect(() => {
    checkIfWalletIsConnected();
  }, []);

  useEffect(() => {
    if (contract && account) {
      loadMyAssets();
    }
  }, [contract, account]);

  const checkIfWalletIsConnected = async () => {
    try {
      const { ethereum } = window;
      if (!ethereum) {
        setMessage({ type: 'error', text: 'Please install MetaMask!' });
        return;
      }

      const accounts = await ethereum.request({ method: 'eth_accounts' });
      if (accounts.length > 0) {
        setAccount(accounts[0]);
        setupContract();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const connectWallet = async () => {
    try {
      const { ethereum } = window;
      if (!ethereum) {
        alert('Please install MetaMask!');
        return;
      }

      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      setAccount(accounts[0]);
      setupContract();
      setMessage({ type: 'success', text: 'Wallet connected successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to connect wallet' });
    }
  };

  // Demo wallet: signs with a Hardhat test account directly, no browser extension needed.
  const connectDemo = async (index) => {
    try {
      const provider = new ethers.JsonRpcProvider(RPC_URL);
      const wallet = new ethers.Wallet(DEMO_ACCOUNTS[index].key, provider);
      if ((await provider.getCode(CONTRACT_ADDRESS)) === '0x') {
        setMessage({ type: 'error', text: 'The registry contract is not deployed on this chain. Run `npm run deploy`.' });
        return;
      }
      setContract(new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, wallet));
      setAccount(wallet.address);
      setDemoIndex(index);
      setMessage({ type: 'success', text: `Signed in as ${DEMO_ACCOUNTS[index].label}` });
    } catch (error) {
      setMessage({ type: 'error', text: `Cannot reach the local chain at ${RPC_URL}. Start it with \`npm run demo\`.` });
    }
  };

  const setupContract = async () => {
    if (!window.ethereum) return;
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
    setContract(contractInstance);
  };


  const loadMyAssets = async () => {
    try {
      setLoading(true);
      const assetIds = await contract.getOwnerAssets(account);
      const assetsData = await Promise.all(
        assetIds.map(async (id) => {
          const asset = await contract.getAsset(id);
          return {
            id: asset.assetId.toString(),
            name: asset.name,
            description: asset.description,
            type: Number(asset.assetType),
            creator: asset.creator,
            creationDate: new Date(Number(asset.creationDate) * 1000).toLocaleDateString(),
            ipfsHash: asset.ipfsHash
          };
        })
      );
      setMyAssets(assetsData);
    } catch (error) {
      console.error('Error loading assets:', error);
    } finally {
      setLoading(false);
    }
  };

  const registerAsset = async () => {
    if (!contract) return;

    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const tx = await contract.registerAsset(
        registerForm.name,
        registerForm.description,
        parseInt(registerForm.assetType),
        registerForm.ipfsHash
      );

      await tx.wait();
      setMessage({ type: 'success', text: 'Asset registered successfully!' });
      setRegisterForm({ name: '', description: '', assetType: '0', ipfsHash: '' });
      loadMyAssets();
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const transferOwnership = async () => {
    if (!contract) return;

    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const tx = await contract.transferOwnership(
        transferForm.assetId,
        transferForm.newOwner.trim()
      );

      await tx.wait();
      setMessage({ type: 'success', text: 'Ownership transferred successfully!' });
      setTransferForm({ assetId: '', newOwner: '' });
      loadMyAssets();
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const grantAccess = async () => {
    if (!contract) return;

    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const tx = await contract.grantAccess(
        accessForm.assetId,
        accessForm.userAddress.trim(),
        parseInt(accessForm.duration)
      );

      await tx.wait();
      setMessage({ type: 'success', text: 'Access granted successfully!' });
      setAccessForm({ assetId: '', userAddress: '', duration: '30' });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const recordUsage = async () => {
    if (!contract) return;

    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const tx = await contract.recordUsage(
        usageForm.assetId,
        usageForm.purpose
      );

      await tx.wait();
      setMessage({ type: 'success', text: 'Usage recorded successfully!' });
      setUsageForm({ assetId: '', purpose: '' });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-3 rounded-xl">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Digital Asset Registry
                </h1>
                <p className="text-gray-600">Blockchain-based asset management & ownership tracking</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {!account && window.ethereum && (
                <button
                  onClick={connectWallet}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all"
                >
                  Connect Wallet
                </button>
              )}
              {(!account || demoIndex !== null) && (
                <select
                  value={demoIndex ?? ''}
                  onChange={(e) => e.target.value !== '' && connectDemo(Number(e.target.value))}
                  className="border border-gray-300 rounded-xl px-3 py-3 text-sm bg-white"
                  aria-label="Demo account"
                >
                  <option value="">{account ? 'Switch demo account' : 'Use a demo account'}</option>
                  {DEMO_ACCOUNTS.map((a, i) => <option key={a.key} value={i}>{a.label}</option>)}
                </select>
              )}
              {account && (
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 px-4 py-2 rounded-xl">
                  <p className="text-sm text-gray-600">{demoIndex !== null ? DEMO_ACCOUNTS[demoIndex].label : 'Connected'}</p>
                  <p className="font-mono text-sm text-gray-800" title={account}>{account.slice(0, 6)}...{account.slice(-4)}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Message Alert */}
        {message.text && (
          <div className={`rounded-xl p-4 mb-6 flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 text-green-800' : message.type === 'info' ? 'bg-blue-50 text-blue-800' : 'bg-red-50 text-red-800'
            }`}>
            {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span>{message.text}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden mb-8">
          <div className="flex border-b">
            {['register', 'transfer', 'access', 'usage', 'myAssets'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 px-6 py-4 font-semibold transition-all ${activeTab === tab
                  ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                  : 'text-gray-600 hover:bg-gray-50'
                  }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1).replace(/([A-Z])/g, ' $1')}
              </button>
            ))}
          </div>

          <div className="p-8">
            {/* Register Asset Tab */}
            {activeTab === 'register' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Register New Asset</h2>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Asset Name</label>
                  <input
                    type="text"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Customer Dataset 2024"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                  <textarea
                    value={registerForm.description}
                    onChange={(e) => setRegisterForm({ ...registerForm, description: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows="3"
                    placeholder="Detailed description of the asset"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Asset Type</label>
                  <select
                    value={registerForm.assetType}
                    onChange={(e) => setRegisterForm({ ...registerForm, assetType: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="0">Dataset</option>
                    <option value="1">AI Model</option>
                    <option value="2">Research Output</option>
                    <option value="3">Student Project</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">IPFS Hash (Metadata)</label>
                  <input
                    type="text"
                    value={registerForm.ipfsHash}
                    onChange={(e) => setRegisterForm({ ...registerForm, ipfsHash: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="QmXXXXXXXXXXXXXXXXXXX"
                  />
                </div>

                <button
                  onClick={registerAsset}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {loading ? 'Registering...' : 'Register Asset'}
                </button>
              </div>
            )}

            {/* Transfer Ownership Tab */}
            {activeTab === 'transfer' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Transfer Ownership</h2>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Asset ID</label>
                  <input
                    type="number"
                    value={transferForm.assetId}
                    onChange={(e) => setTransferForm({ ...transferForm, assetId: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">New Owner Address</label>
                  <input
                    type="text"
                    value={transferForm.newOwner}
                    onChange={(e) => setTransferForm({ ...transferForm, newOwner: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0x..."
                  />
                </div>

                <button
                  onClick={transferOwnership}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {loading ? 'Transferring...' : 'Transfer Ownership'}
                </button>
              </div>
            )}

            {/* Grant Access Tab */}
            {activeTab === 'access' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Grant Access Permission</h2>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Asset ID</label>
                  <input
                    type="number"
                    value={accessForm.assetId}
                    onChange={(e) => setAccessForm({ ...accessForm, assetId: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">User Address</label>
                  <input
                    type="text"
                    value={accessForm.userAddress}
                    onChange={(e) => setAccessForm({ ...accessForm, userAddress: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0x..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Duration (Days)</label>
                  <input
                    type="number"
                    value={accessForm.duration}
                    onChange={(e) => setAccessForm({ ...accessForm, duration: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="30"
                  />
                </div>

                <button
                  onClick={grantAccess}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {loading ? 'Granting...' : 'Grant Access'}
                </button>
              </div>
            )}

            {/* Record Usage Tab */}
            {activeTab === 'usage' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Asset Usage History</h2>

                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="text-lg font-semibold mb-4 text-gray-700">Record New Usage</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Asset ID</label>
                      <input
                        type="number"
                        value={usageForm.assetId}
                        onChange={(e) => setUsageForm({ ...usageForm, assetId: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="1"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Purpose</label>
                      <textarea
                        value={usageForm.purpose}
                        onChange={(e) => setUsageForm({ ...usageForm, purpose: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows="2"
                        placeholder="Describe how you're using this asset"
                      />
                    </div>

                    <div className="flex gap-4">
                      <button
                        onClick={recordUsage}
                        disabled={loading}
                        className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                      >
                        {loading ? 'Recording...' : 'Record Usage'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="text-lg font-semibold mb-4 text-gray-700">View Usage History</h3>
                  <div className="flex gap-4 mb-6">
                    <input
                      type="number"
                      placeholder="Asset ID to fetch history"
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      id="historyAssetId"
                    />
                    <button
                      onClick={async () => {
                        const id = document.getElementById('historyAssetId').value;
                        if (!id) return;
                        try {
                          setLoading(true);
                          const history = await contract.getUsageHistory(id);
                          // Format history for display
                          const formattedHistory = history.map(h => ({
                            user: h.user,
                            timestamp: new Date(Number(h.timestamp) * 1000).toLocaleString(),
                            purpose: h.purpose
                          }));
                          // We'll store this in a local state just for display in this tab
                          window.alert(`Found ${formattedHistory.length} records. See console for details.`);
                          console.log(formattedHistory);
                          // For a better UI, we should probably add a state variable, but for now let's just render if we can access state, or use a quick local update
                          // Let's assume we add a 'usageHistory' state to App.js or just render it here dynamically
                          setUsageHistory(formattedHistory);
                        } catch (e) {
                          console.error(e);
                          setMessage({ type: 'error', text: 'Failed to fetch history: ' + e.message });
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="bg-gray-800 text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-700 transition-all"
                    >
                      Fetch History
                    </button>
                  </div>

                  {usageHistory.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Purpose</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {usageHistory.map((record, idx) => (
                            <tr key={idx}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.timestamp}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500">{record.user.slice(0, 6)}...{record.user.slice(-4)}</td>
                              <td className="px-6 py-4 text-sm text-gray-900">{record.purpose}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {usageHistory.length === 0 && (
                    <p className="text-gray-500 text-center py-4">No history loaded or no records found.</p>
                  )}
                </div>
              </div>
            )}

            {/* My Assets Tab */}
            {activeTab === 'myAssets' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">My Digital Assets</h2>

                {loading ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading assets...</p>
                  </div>
                ) : myAssets.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-xl">
                    <Shield className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No assets registered yet</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {myAssets.map((asset) => {
                      const Icon = AssetTypeIcons[asset.type];
                      return (
                        <div key={asset.id} className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6 border-2 border-blue-100 hover:shadow-lg transition-all">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <div className="bg-white p-3 rounded-lg">
                                <Icon className="w-6 h-6 text-blue-600" />
                              </div>
                              <div>
                                <h3 className="font-bold text-lg text-gray-800">{asset.name}</h3>
                                <span className="text-sm text-gray-600">{AssetTypeNames[asset.type]}</span>
                              </div>
                            </div>
                            <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                              ID: {asset.id}
                            </span>
                          </div>

                          <p className="text-gray-700 mb-4">{asset.description}</p>

                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2 text-gray-600">
                              <Calendar className="w-4 h-4" />
                              <span>Created: {asset.creationDate}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <Key className="w-4 h-4" />
                              <span className="font-mono text-xs">{asset.ipfsHash}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="font-bold text-lg mb-2">Blockchain Security</h3>
            <p className="text-gray-600 text-sm">All assets are secured on the blockchain with immutable ownership records</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="bg-purple-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Share2 className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="font-bold text-lg mb-2">Access Control</h3>
            <p className="text-gray-600 text-sm">Grant time-based access permissions to users with full transparency</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Clock className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-bold text-lg mb-2">Usage Tracking</h3>
            <p className="text-gray-600 text-sm">Complete audit trail of all asset usage with timestamp records</p>
          </div>
        </div>
      </div>
    </div>
  );
}