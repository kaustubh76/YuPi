// SPDX-License-Identifier: MIT

pragma solidity ^0.8.20;

import {IResolverRegistry} from "./interface/IResolverRegistry.sol";

/**
 * @title OrderProtocol
 * @author Yug Agarwal
 * @dev 
 *                                                                         
                         .            .                                   .#                        
                       +#####+---+###+#############+-                  -+###.                       
                       +###+++####+##-+++++##+++##++####+-.         -+###+++                        
                       +#########.-#+--+####++###- -########+---+++#####+++                         
                       +#######+#+++--+####+-..-+-.###+++########+-++###++.                         
                      +######.     +#-#####+-.-------+############+++####-                          
                     +####++...     ########-++-        +##########++++++.                          
                    -#######-+.    .########+++          -++######+++-                               
                    #++########--+-+####++++-- . ..    .-#++--+##+####.                              
                   -+++++++++#####---###---.----###+-+########..-+#++##-                            
                   ++###+++++#####-..---.. .+##++++#++#++-+--.   .-++++#                             
                  .###+.  .+#+-+###+ ..    +##+##+#++----...---.  .-+--+.                            
                  ###+---------+####+   -####+-.......    ...--++.  .---.                           
                 -#++++-----#######+-  .-+###+.... .....      .-+##-.  .                            
                 ##+++###++######++-.   .--+---++---........  ...---.  .                            
                -####+-+#++###++-.        .--.--...-----.......--..... .                            
                +######+++###+--..---.....  ...---------------.. .. .  .                            
               .-#########+#+++--++--------......----++--.--.  .--+---.                             
                -+++########++--++++----------------------.--+++--+++--                             
           .######-.-++++###+----------------------..---++--++-+++---..                             
           -##########-------+-----------------------+-++-++----..----+----+#####++--..             
           -#############+..  ..--..----------.....-+++++++++++++++++##################+.           
           --+++++#########+-   . ....  ....... -+++++++++++++++++++############-.----+##-          
           -----....-+#######+-             .. -+++++++++++++++++++++##+######+.       +++.         
           --------.....---+#####+--......----.+++++++++++++++++++++##+-+++##+.        -++-         
           -------...   .--++++++---.....-----.+++++++++++++++++++++++. -+++##-        .---         
           #################+--.....-------.  .+++++++++++++++++++++-       -+-.       .---         
           +#########++++-.. .......-+--..--++-++++++++++++++++++++-         .-... ....----         
           -#####++---..   .--       -+++-.  ..+++++++++++++++++++--        .-+-......-+---         
           +####+---...    -+#-   .  --++++-. .+++++++++++++++++++---        --        -+--         
           ++++++++++--....-++.--++--.--+++++-.+++++++++++++++++++---. .......         ----         
          .--++#########++-.--.+++++--++++###+-++++++++++++++++++++----   .-++-        ----         
           .-+#############+-.++#+-+-++#######-++++++++++++++++++++----   -++++-      ..---         
          .---+############+.+###++--++#####++-+++++++++++++++++++++-------++++-........-+-         
           --+-+##########-+######+++++-++++++-++++++++++++++++++++++-----.----.......---+-         
          .--+---#######..+#######+++++++--+++-+++++++++++++++++++++++-----------------+++-         
          .++--..-+##-.-########+++++---++ .+-.+++++++++++++++++++++++++++++++++++---+++++-         
          -+++. ..-..-+#########++-++--..--....+++++++++++++++++++++++++++++++++++++++++++-         
          -++-......-+++############++++----- .+++++++++++++++++++++++++++++++++++++++++++-         
          +##-.....---+#######+####+####+--++-.+++++++++++++++++++++++++++++++++++++++++++-         
         .#+++-...-++######++-+-----..----++##-+++++++++++++++++++++++++++++++++++++++++++-         
         .+++--------+##----+------+-..----+++-+++++++++++++++++++++++++++++++++++++++++++-         
          ----.-----+++-+-...------++-----...--+++++++++++++++++++++++++++++++++++++++++++-         
         .-..-.--.----..--.... ....++--.  ....-+++++++++++++++++++++++++++++++++++++++++++-         
          -----------.---..--..   ..+.  . ... .+++++++++++++++++++++++++++++++++++++++++++-         
        .+#+#+---####+-.    .....--...   .    .+++++++++++++++++++++++++++++++++++++++++++-         
        -+++++#++++++++.    ..-...--.. ..     .+++++++++++++++++++++++++++++++++++++++++++-         
        ++++++-------++--   . ....--.. . . .. .+++++++++++++++++++++++++-+----------...             
        -++++--++++.------......-- ...  ..  . .---------------...                                   
        -++-+####+++---..-.........                                                                  
          .....                                                                                      
 */
contract OrderProtocol {
    error OrderProtocol__InvalidAmount();
    error OrderProtocol__InvalidPrice();
    error OrderProtocol__NotAResolver();
    error OrderProtocol__NotRelayer();
    error OrderProtocol__AlreadyAccepted();
    error OrderProtocol__OrderDoesNotExists();
    error OrderProtocol__OrderNotAcceptedYet();
    error OrderProtocol__AlreadyFullfilled();
    error OrderProtocol__MaxFullfillmentTimeReached();

    // Order structure
    struct Order{
        address maker;
        address taker;
        uint256 amount;
        uint256 startPrice;
        uint256 acceptedPrice;
        uint256 endPrice;
        uint256 startTime;
        uint256 acceptedTime;
        bool accepted;
        bool fullfilled;
    }

    // State Variables

    mapping(bytes32 => Order) public s_orderIdToOrder; // orderId to Order details
    mapping(address => bytes32[]) public s_makerToOrderIds; // maker address to list of orderIds
    mapping(address => bytes32[]) public s_takerToOrderIds; // taker address to list of orderIds
    mapping(bytes32 => string) public s_orderIdToProof; // orderId to proof strings generated by RazorPayX(transaction ids)
    uint256 public s_orderCount; // total number of orders created
    uint256 public immutable i_maxOrderTime; // maximum time duration for which an order is valid to be accepted (5-10)
    address public i_resolverRegistry; // address of the ResolverRegistry contract
    address public i_relayerAddress; // address of the relayer 
    uint16 public immutable i_resolverFee; // fee percentage (in basis points) charged by the resolver for
    uint256 public immutable i_maxFullfillmentTime;  // maximum time duration within which an accepted order must be fulfilled + a buffer time for relayer to verify proof before calling (30-40 seconds)

    // Events

    event OrderCreated(
        bytes32 indexed orderId,
        address indexed maker,
        uint256 amount
    );

    event OrderAccepted(
        bytes32 indexed orderId,
        address indexed taker,
        uint256 acceptedPrice
    );

    event OrderFullfilled(
        bytes32 indexed orderId,
        address indexed taker,
        string proof
    );

    // Modifiers

    /**
     * 
     * Reverts if the caller is not a registered resolver
     */
    modifier onlyResolver() {
        if(!IResolverRegistry(i_resolverRegistry).isResolver(msg.sender)) {
            revert OrderProtocol__NotAResolver();
        }
        _;
    }

    /**
     * 
     * @param _orderId The ID of the order to be checked
     */
    modifier orderShouldNotBeExpired(bytes32 _orderId) {
        Order memory order = s_orderIdToOrder[_orderId];
        if(block.timestamp > order.startTime + i_maxOrderTime) {
            order.fullfilled = true;
            s_orderIdToOrder[_orderId] = order;
            revert OrderProtocol__InvalidPrice();
        }
        _;
    }

    /**
     * 
     * Reverts if the caller is not the relayer
     */
    modifier relayerOnly() {
        if(msg.sender != i_relayerAddress) {
            revert OrderProtocol__NotRelayer();
        }
        _;
    }

    // Constructor

    /**
     * @param _maxOrderTime Maximum time duration for which an order is valid
     * @param _resolverRegistry Address of the ResolverRegistry contract
     * @param _relayerAddress Address of the relayer (if any)
     * @param _maxFullfillmentTime Maximum time duration within which an accepted order must be fulfilled
     * @param _resolverFee Fee percentage (in basis points) charged by the resolver for
     */
    constructor(
        uint256 _maxOrderTime,
        address _resolverRegistry,
        address _relayerAddress,
        uint256 _maxFullfillmentTime,
        uint16 _resolverFee
    ) {
        i_maxOrderTime = _maxOrderTime;
        i_resolverRegistry = _resolverRegistry;
        i_relayerAddress = _relayerAddress;
        i_maxFullfillmentTime = _maxFullfillmentTime;
        i_resolverFee = _resolverFee;
    }

    // Functions

    /**
     * @notice Creates a new order
     * @param _amount The amount of the asset to be traded
     * @param _startPrice The starting price of the order
     * @param _endPrice The ending price of the order
     */
    function createOrder(
        uint256 _amount,
        uint256 _startPrice,
        uint256 _endPrice
    ) public returns (bytes32 orderId) {
        if(_amount == 0) {
            revert OrderProtocol__InvalidAmount();
        }
        if(_startPrice == 0 || _endPrice == 0) {
            revert OrderProtocol__InvalidPrice();
        }
        if(_startPrice >= _endPrice) {
            revert OrderProtocol__InvalidPrice();
        }

        orderId = keccak256(abi.encodePacked(msg.sender, _amount, s_orderCount));
        Order memory newOrder = Order({
            maker: msg.sender,
            taker: address(0),
            amount: _amount,
            startPrice: _startPrice,
            acceptedPrice: 0,
            endPrice: _endPrice,
            startTime: block.timestamp,
            acceptedTime: 0,
            accepted: false,
            fullfilled: false
        });

        s_orderCount++;
        s_orderIdToOrder[orderId] = newOrder;
        s_makerToOrderIds[msg.sender].push(orderId);

        emit OrderCreated(
            orderId,
            msg.sender,
            _amount
        );
    }

    /**
     * @notice Accepts an existing order
     * @param _orderId The ID of the order to be accepted
     * @param _acceptedPrice The price at which the order is accepted
     * @param _taker The address of the taker accepting the order
     */
    function acceptOrder(
        bytes32 _orderId,
        uint256 _acceptedPrice,
        address _taker
    ) orderShouldNotBeExpired(_orderId) relayerOnly public {
        Order memory order = s_orderIdToOrder[_orderId];
        if(order.accepted) {
            revert OrderProtocol__AlreadyAccepted();
        }
        if(order.fullfilled) {
            revert OrderProtocol__AlreadyFullfilled();
        }
        if(_taker == address(0)) {
            revert OrderProtocol__OrderDoesNotExists();
        }
        if(_acceptedPrice < order.startPrice || _acceptedPrice > order.endPrice) {
            revert OrderProtocol__InvalidPrice();
        }
        
        order.taker = _taker;
        order.acceptedPrice = _acceptedPrice;
        order.acceptedTime = block.timestamp;
        order.accepted = true;
        s_orderIdToOrder[_orderId] = order;
        s_takerToOrderIds[_taker].push(_orderId);

        emit OrderAccepted(
            _orderId,
            _taker,
            _acceptedPrice
        );
    }

    function fullfillOrder(
        bytes32 _orderId,
        string memory _proof
    ) public relayerOnly {
        Order memory order = s_orderIdToOrder[_orderId];
        if(!order.accepted) {
            revert OrderProtocol__OrderNotAcceptedYet();
        }
        if(order.fullfilled) {
            revert OrderProtocol__AlreadyFullfilled();
        }
        if(block.timestamp > order.acceptedTime + i_maxFullfillmentTime) {

            revert OrderProtocol__MaxFullfillmentTimeReached();
        }
        order.fullfilled = true;
        s_orderIdToOrder[_orderId] = order;
        
        emit OrderFullfilled(_orderId, order.taker, _proof);
    }

    /* Getter Functions */

    /**
     * 
     * @param _orderId The ID of the order to be fetched
     */
    function getOrder(bytes32 _orderId) public view returns (Order memory) {
        return s_orderIdToOrder[_orderId];
    }

    /**
     * 
     * @param _maker The address of the maker whose orders are to be fetched
     */
    function getOrdersByMaker(address _maker) public view returns (Order[] memory) {
        bytes32[] memory orderIds = s_makerToOrderIds[_maker];
        Order[] memory orders = new Order[](orderIds.length);
        for (uint256 i = 0; i < orderIds.length; i++) {
            orders[i] = s_orderIdToOrder[orderIds[i]];
        }
        return orders;
    }

    /**
     * 
     * @param _taker The address of the taker whose orders are to be fetched
     */
    function getOrdersByTaker(address _taker) public view returns (Order[] memory) {
        bytes32[] memory orderIds = s_takerToOrderIds[_taker];
        Order[] memory orders = new Order[](orderIds.length);
        for (uint256 i = 0; i < orderIds.length; i++) {
            orders[i] = s_orderIdToOrder[orderIds[i]];
        }
        return orders;
    }
}