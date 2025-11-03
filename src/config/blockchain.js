/**
 * Blockchain Configuration
 * 
 * Configuration for connecting to blockchain networks and interacting with smart contracts
 */

import { ethers } from 'ethers';
import logger from '../utils/logger.js';

let provider = null;
let signer = null;
let krishiRakshaContract = null;
let batchTraceabilityContract = null;
let krishiSetuContract = null;

/**
 * Initialize blockchain connection
 */
export const initBlockchain = () => {
  try {
    const rpcUrl = process.env.BLOCKCHAIN_RPC_URL || 'http://localhost:8545';
    const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;
    const network = process.env.BLOCKCHAIN_NETWORK || 'localhost';

    // Create provider
    if (network === 'localhost' || rpcUrl.includes('localhost') || rpcUrl.includes('127.0.0.1')) {
      provider = new ethers.JsonRpcProvider(rpcUrl);
    } else if (network === 'sepolia') {
      provider = new ethers.JsonRpcProvider('https://sepolia.infura.io/v3/' + process.env.INFURA_API_KEY);
    } else if (network === 'polygon' || network === 'polygon-mainnet') {
      // Polygon mainnet RPC endpoints
      const polygonRpc = process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com';
      provider = new ethers.JsonRpcProvider(polygonRpc);
    } else if (network === 'polygon-mumbai') {
      // Polygon Mumbai testnet
      provider = new ethers.JsonRpcProvider('https://rpc-mumbai.maticvigil.com');
    } else {
      provider = new ethers.JsonRpcProvider(rpcUrl);
    }

    // Create signer if private key is provided and valid
    if (privateKey && privateKey.trim() && privateKey !== '0x...your_private_key_for_signing_transactions...' && privateKey.length >= 64) {
      try {
        signer = new ethers.Wallet(privateKey.trim(), provider);
        logger.info(`Blockchain signer initialized: ${signer.address}`);
      } catch (error) {
        logger.warn('Invalid blockchain private key - read-only mode:', error.message);
        signer = null;
      }
    } else {
      logger.warn('No valid blockchain private key provided - read-only mode');
      signer = null;
    }

    // Load contract addresses from environment
    const krishiRakshaAddress = process.env.KRISHIRAKSHA_CONTRACT_ADDRESS;
    const batchTraceabilityAddress = process.env.BATCH_TRACEABILITY_CONTRACT_ADDRESS;
    const krishiSetuAddress = process.env.KRISHISETU_CONTRACT_ADDRESS;

    // Initialize contracts if addresses are provided
    if (krishiRakshaAddress) {
      const abi = getKrishiRakshaABI();
      krishiRakshaContract = signer 
        ? new ethers.Contract(krishiRakshaAddress, abi, signer)
        : new ethers.Contract(krishiRakshaAddress, abi, provider);
      logger.info(`KrishiRaksha contract initialized at ${krishiRakshaAddress}`);
    }

    if (batchTraceabilityAddress) {
      const abi = getBatchTraceabilityABI();
      batchTraceabilityContract = signer
        ? new ethers.Contract(batchTraceabilityAddress, abi, signer)
        : new ethers.Contract(batchTraceabilityAddress, abi, provider);
      logger.info(`BatchTraceability contract initialized at ${batchTraceabilityAddress}`);
    }

    if (krishiSetuAddress) {
      const abi = getKrishiSetuABI();
      krishiSetuContract = signer
        ? new ethers.Contract(krishiSetuAddress, abi, signer)
        : new ethers.Contract(krishiSetuAddress, abi, provider);
      logger.info(`KrishiSetu contract initialized at ${krishiSetuAddress}`);
    }

    logger.info(`Blockchain initialized - Network: ${network}, RPC: ${rpcUrl}`);
  } catch (error) {
    logger.error('Failed to initialize blockchain:', error);
    throw error;
  }
};

/**
 * Get KrishiRaksha contract ABI
 * This is a minimal ABI for the main functions we'll use
 */
const getKrishiRakshaABI = () => [
  'function registerBatch(string memory _productName, string memory _variety, uint256 _quantity, string memory _dataHash, string memory _ipfsCID) external returns (uint256)',
  'function transferBatch(uint256 _batchId, address _to, uint8 _newStatus) external',
  'function finalizeBatch(uint256 _batchId) external',
  'function getBatch(uint256 _batchId) external view returns (tuple(uint256 batchId, string productName, string variety, uint256 quantity, address farmer, address currentOwner, uint8 status, uint256 registrationTime, bool finalized, string dataHash, string ipfsCID))',
  'function getBatchFullDetails(uint256 _batchId) external view returns (tuple, tuple[], tuple[])',
  'function addQualityCertificate(uint256 _batchId, uint8 _status, string memory _testResults, string memory _ipfsCID, uint256 _expiryDate) external returns (uint256)',
  'function recordPrice(uint256 _batchId, uint256 _pricePerKg, string memory _stage) external',
  'function requestPayout(uint256 _batchId, uint256 _amount) external returns (uint256)',
  'event BatchRegistered(uint256 indexed batchId, address indexed farmer, string productName, uint256 quantity)',
  'event BatchTransferred(uint256 indexed batchId, address indexed from, address indexed to, uint8 newStatus)',
  'event BatchFinalized(uint256 indexed batchId, address indexed finalizer)',
];

/**
 * Get BatchTraceability contract ABI
 */
const getBatchTraceabilityABI = () => [
  'function anchorBatch(uint256 id, string calldata dataHash) public',
  'function getBatch(uint256 id) public view returns (tuple(uint256 id, string dataHash, address submitter, uint256 timestamp))',
  'function batchExists(uint256 id) public view returns (bool)',
  'function verifyBatch(uint256 id, string calldata dataHash) public view returns (bool)',
  'event BatchAnchored(uint256 indexed id, string dataHash, address indexed submitter, uint256 timestamp)',
];

/**
 * Get KrishiSetu contract ABI
 */
const getKrishiSetuABI = () => [
  'function registerLot(string calldata crop, string calldata variety, uint256 weightKg, string calldata ipfsCID) external returns (uint256)',
  'function transferLot(uint256 lotId, address to, uint256 pricePaise, string calldata ipfsCID, string calldata meta) external',
  'function recordQuality(uint256 lotId, string calldata ipfsCID, string calldata meta) external',
  'function recordPrice(uint256 lotId, uint256 pricePaise, string calldata ipfsCID, string calldata meta) external',
  'function finalizeLot(uint256 lotId, uint256 finalPricePaise, string calldata ipfsCID, string calldata meta) external',
  'function getLot(uint256 lotId) external view returns (uint256, address, string memory, string memory, uint256, string memory, address, bool, uint256, uint256)',
  'function getHistorySummary(uint256 lotId) external view returns (uint8[], address[], address[], uint256[], string[], uint256[], string[])',
  'event LotCreated(uint256 indexed lotId, address indexed creator, string crop, uint256 weightKg, string ipfsCID)',
  'event LotTransferred(uint256 indexed lotId, address indexed from, address indexed to, uint256 pricePaise, string ipfsCID)',
  'event QualityRecorded(uint256 indexed lotId, address indexed lab, string ipfsCID, uint256 timestamp)',
  'event PriceRecorded(uint256 indexed lotId, address indexed actor, uint256 pricePaise, string ipfsCID, uint256 timestamp)',
  'event LotFinalized(uint256 indexed lotId, address indexed retailer, uint256 finalizedAt)',
];

/**
 * Get contract instances
 */
export const getContracts = () => ({
  provider,
  signer,
  krishiRaksha: krishiRakshaContract,
  batchTraceability: batchTraceabilityContract,
  krishiSetu: krishiSetuContract,
});

/**
 * Get provider
 */
export const getProvider = () => provider;

/**
 * Get signer
 */
export const getSigner = () => signer;

/**
 * Check if blockchain is initialized
 */
export const isBlockchainReady = () => {
  return provider !== null;
};

/**
 * Get contract address for a contract type
 */
export const getContractAddress = (contractType) => {
  const addresses = {
    krishiRaksha: process.env.KRISHIRAKSHA_CONTRACT_ADDRESS,
    batchTraceability: process.env.BATCH_TRACEABILITY_CONTRACT_ADDRESS,
    krishiSetu: process.env.KRISHISETU_CONTRACT_ADDRESS,
  };
  return addresses[contractType];
};

