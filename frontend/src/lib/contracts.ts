// Contract addresses and ABIs
export const CONTRACTS = {
  MAKER_REGISTRY: {
    address: "0x819fD6110FC56966F514f9d1adf7E78e0c878790" as const,
    abi: [
      {
        "type": "constructor",
        "inputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "editMaker",
        "inputs": [
          {
            "name": "_maker",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "_newProof",
            "type": "string",
            "internalType": "string"
          }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "getProof",
        "inputs": [
          {
            "name": "_maker",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [
          { "name": "", "type": "string", "internalType": "string" },
          { "name": "", "type": "bool", "internalType": "bool" }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "isMaker",
        "inputs": [
          {
            "name": "_maker",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [{ "name": "", "type": "bool", "internalType": "bool" }],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "owner",
        "inputs": [],
        "outputs": [
          { "name": "", "type": "address", "internalType": "address" }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "registerMaker",
        "inputs": [
          {
            "name": "_identityProof",
            "type": "string",
            "internalType": "string"
          },
          {
            "name": "_maker",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "_isForiegner",
            "type": "bool",
            "internalType": "bool"
          }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "renounceOwnership",
        "inputs": [],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "s_isForiegner",
        "inputs": [
          { "name": "", "type": "address", "internalType": "address" }
        ],
        "outputs": [{ "name": "", "type": "bool", "internalType": "bool" }],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "s_isRegistered",
        "inputs": [
          { "name": "", "type": "address", "internalType": "address" }
        ],
        "outputs": [{ "name": "", "type": "bool", "internalType": "bool" }],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "s_proof",
        "inputs": [
          { "name": "", "type": "address", "internalType": "address" }
        ],
        "outputs": [
          { "name": "", "type": "string", "internalType": "string" }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "s_upiAddress",
        "inputs": [
          { "name": "", "type": "address", "internalType": "address" }
        ],
        "outputs": [
          { "name": "", "type": "string", "internalType": "string" }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "transferOwnership",
        "inputs": [
          {
            "name": "newOwner",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
      }
    ] as const
  },
  RESOLVER_REGISTRY: {
    address: "0x40F05c21eE1ab02B1Ddc11D327253CEdeE5D7D55" as const,
    abi: [
      {
        "type": "constructor",
        "inputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "addResolver",
        "inputs": [
          {
            "name": "resolver",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "isResolver",
        "inputs": [
          {
            "name": "resolver",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [{ "name": "", "type": "bool", "internalType": "bool" }],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "owner",
        "inputs": [],
        "outputs": [
          { "name": "", "type": "address", "internalType": "address" }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "removeResolver",
        "inputs": [
          {
            "name": "resolver",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "renounceOwnership",
        "inputs": [],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "s_resolvers",
        "inputs": [
          { "name": "", "type": "address", "internalType": "address" }
        ],
        "outputs": [{ "name": "", "type": "bool", "internalType": "bool" }],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "transferOwnership",
        "inputs": [
          {
            "name": "newOwner",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
      }
    ] as const
  }
} as const;