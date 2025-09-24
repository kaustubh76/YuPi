// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script} from "../lib/forge-std/src/Script.sol";

contract HelperConfig is Script {
    error HelperConfig__ChainIdNotSupported();

    struct NetworkConfig {
        uint256 _deployerKey;
        uint256 _maxOrderTime;
        address _relayerAddress;
        uint256 _maxFullfillmentTime;
        uint16 _resolverFee;
    }

    NetworkConfig public activeNetworkConfig;

    uint256 public DEFAULT_ANVIL_PRIVATE_KEY = 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;
    uint256 public constant MAX_ORDER_TIME = 15 seconds;
    address public constant RELAYER_ADDRESS = address(0x123);
    uint256 public constant MAX_FULLFILLMENT_TIME = 1 minutes;
    uint16 public constant RESOLVER_FEE = 100; // 1% fee

    constructor() {
        if (block.chainid == 31337) {
            activeNetworkConfig = getOrCreateAnvilNetworkConfig();
        } else if (block.chainid == 4801) {
            activeNetworkConfig = getWorldSepoliaNetworkConfig();
        } else if (block.chainid == 8453) {
            activeNetworkConfig = getBaseMainnetNetworkConfig();
        } else {
            revert HelperConfig__ChainIdNotSupported();
        }
    }

    function getOrCreateAnvilNetworkConfig() internal view returns (NetworkConfig memory _anvilNetworkConfig) {
        // Check to see if we set an active network config
        if (activeNetworkConfig._deployerKey == DEFAULT_ANVIL_PRIVATE_KEY) {
            return activeNetworkConfig;
        }

        _anvilNetworkConfig = NetworkConfig({
            _deployerKey: DEFAULT_ANVIL_PRIVATE_KEY,
            _maxOrderTime: MAX_ORDER_TIME,
            _relayerAddress: RELAYER_ADDRESS,
            _maxFullfillmentTime: MAX_FULLFILLMENT_TIME,
            _resolverFee: RESOLVER_FEE
        });
    }

    function getWorldSepoliaNetworkConfig() internal view returns (NetworkConfig memory _worldSepoliaNetworkConfig) {
        _worldSepoliaNetworkConfig = NetworkConfig({
            _deployerKey: vm.envUint("PRIVATE_KEY"),
            _maxOrderTime: MAX_ORDER_TIME,
            _relayerAddress: RELAYER_ADDRESS,
            _maxFullfillmentTime: MAX_FULLFILLMENT_TIME,
            _resolverFee: RESOLVER_FEE
        });
    }

    function getBaseMainnetNetworkConfig() internal view returns (NetworkConfig memory _baseMainnetNetworkConfig) {
        _baseMainnetNetworkConfig = NetworkConfig({
            _deployerKey: vm.envUint("PRIVATE_KEY"),
            _maxOrderTime: 86400, // 24 hours for production
            _relayerAddress: vm.envAddress("RELAYER_ADDRESS"),
            _maxFullfillmentTime: 3600, // 1 hour for production
            _resolverFee: 250 // 2.5% fee for production
        });
    }
}
