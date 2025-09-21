// SPDX-License-Identifier: MIT

pragma solidity ^0.8.20;

import {IResolverRegistry} from "./interface/IResolverRegistry.sol";
import {IMakerRegistry} from "./interface/IMakerRegistry.sol";
import {Ownable} from "../lib/openzeppelin-contracts/contracts/access/Ownable.sol";
import {IERC20} from "../lib/openzeppelin-contracts/contracts/token/ERC20/IERC20.sol";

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
contract OrderProtocol is Ownable{
    error OrderProtocol__InvalidAmount();
    error OrderProtocol__InvalidPrice();
    error OrderProtocol__NotAResolver();
    error OrderProtocol__NotRelayer();
    error OrderProtocol__AlreadyAccepted();
    error OrderProtocol__OrderDoesNotExists();
    error OrderProtocol__OrderNotAcceptedYet();
    error OrderProtocol__AlreadyFullfilled();
    error OrderProtocol__MaxFullfillmentTimeReached();
    error OrderProtocol__NotAMaker();
    error OrderProtocol__InvalidToken();

    // Order structure
    struct Order{
        address maker; // the order maker, one paying using the app
        address taker; // the order taker, one accepting the order in the dutch auction
        string recipientUpiAddress; // the UPI address of the recipient to whom the payment is to be made
        uint256 amount; // the amount of the INR to be paid in 18 decimals
        address token; // token address of the asset to be traded
        uint256 startPrice; // the starting price of the order - token's price in INR in 18 decimals
        uint256 acceptedPrice; // the price at which the order was accepted - token's price in INR in 18 decimals
        uint256 endPrice; // the ending price of the order - token's price in INR in 18 decimals
        uint256 startTime; // the time at which the order was created
        uint256 acceptedTime; // the time at which the order was accepted
        bool accepted; // whether the order has been accepted
        bool fullfilled; // whether the order has been fullfilled
    }

    // State Variables

    mapping(bytes32 => Order) public s_orderIdToOrder; // orderId to Order details
    mapping(address => bytes32[]) public s_makerToOrderIds; // maker address to list of orderIds
    mapping(address => bytes32[]) public s_takerToOrderIds; // taker address to list of orderIds
    mapping(address => bool) public s_supportedTokens; // mapping of supported token addresses
    mapping(bytes32 => string) public s_orderIdToProof; // orderId to proof strings generated by RazorPayX(transaction ids)
    uint256 public s_orderCount; // total number of orders created
    uint256 public immutable i_maxOrderTime; // maximum time duration for which an order is valid to be accepted (5-10)
    address public i_resolverRegistry; // address of the ResolverRegistry contract
    address public i_relayerAddress; // address of the relayer 
    uint16 public immutable i_resolverFee; // fee percentage (in basis points) charged by the resolver for
    uint256 public immutable i_maxFullfillmentTime;  // maximum time duration within which an accepted order must be fulfilled + a buffer time for relayer to verify proof before calling (30-40 seconds)
    address public i_makerRegistry; // address of the MakerRegistry contract

    uint256 public constant PRECISION = 1e18; // precision for price calculations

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
    event OrderFailed(
        bytes32 indexed orderId,
        address indexed maker
    );

    // Modifiers

    /**
     * 
     * Reverts if the caller is not a registered maker
     */
    modifier onlyMaker() {
        if(!IMakerRegistry(i_makerRegistry).isMaker(msg.sender)) {
            revert OrderProtocol__NotAMaker();
        }
        _;
    }

    /**
     * 
     * @param _orderId The ID of the order to be checked
     */
    modifier orderShouldNotBeExpired(bytes32 _orderId) {
        Order memory order = s_orderIdToOrder[_orderId];
        if(order.fullfilled) revert OrderProtocol__AlreadyFullfilled();
        if(block.timestamp > order.startTime + i_maxOrderTime) {
            uint256 _totalAmountPaidByMakerWithoutFees = (order.amount * PRECISION / order.endPrice); // amount of tokens paid by maker excluding resolver fee
            uint256 _totalAmountPaidByMakerWithFees = _totalAmountPaidByMakerWithoutFees + (_totalAmountPaidByMakerWithoutFees * i_resolverFee) / 10000; // total amount paid by maker including resolver fee
            IERC20(order.token).transfer(order.maker, _totalAmountPaidByMakerWithFees);
            order.fullfilled = true;
            s_orderIdToOrder[_orderId] = order;
            return;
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
     * @param _makerRegistry Address of the MakerRegistry contract
     */
    constructor(
        uint256 _maxOrderTime,
        address _resolverRegistry,
        address _relayerAddress,
        uint256 _maxFullfillmentTime,
        uint16 _resolverFee,
        address _makerRegistry
    ) Ownable(msg.sender) {
        i_maxOrderTime = _maxOrderTime;
        i_resolverRegistry = _resolverRegistry;
        i_relayerAddress = _relayerAddress;
        i_maxFullfillmentTime = _maxFullfillmentTime;
        i_resolverFee = _resolverFee;
        i_makerRegistry = _makerRegistry;
    }

    // Functions

    function addToken(address _token) public onlyOwner {
        s_supportedTokens[_token] = true;
    }

    function removeToken(address _token) public onlyOwner {
        s_supportedTokens[_token] = false;
    }

    /**
     * @notice Creates a new order
     * @param _amount The amount of the asset to be traded 
     * @param _startPrice The starting price of the order (18 decimals)
     * @param _token the address of the token to be traded
     * @param _endPrice The ending price of the order (18 decimals)
     * @param _recipientUpiAddress The UPI address of the recipient to whom the payment is to be made
     */
    function createOrder(
        uint256 _amount,
        address _token,
        uint256 _startPrice,
        uint256 _endPrice,
        string memory _recipientUpiAddress
    ) public onlyMaker returns (bytes32 orderId) {
        if(_amount == 0) {
            revert OrderProtocol__InvalidAmount();
        }
        if(_startPrice == 0 || _endPrice == 0) {
            revert OrderProtocol__InvalidPrice();
        }
        if(_startPrice <= _endPrice) {
            revert OrderProtocol__InvalidPrice();
        }
        if(!s_supportedTokens[_token]) {
            revert OrderProtocol__InvalidToken();
        }

        uint256 totalAmount = _amount * PRECISION / _endPrice; // amount of tokens to be paid at the start
        uint256 totalPayableAmount = totalAmount + (totalAmount * i_resolverFee) / 10000; // total amount including resolver fee
        IERC20(_token).transferFrom(msg.sender, address(this), totalPayableAmount);

        orderId = keccak256(abi.encodePacked(msg.sender, _amount, s_orderCount));
        Order memory newOrder = Order({
            maker: msg.sender,
            taker: address(0),
            recipientUpiAddress: _recipientUpiAddress,
            amount: _amount,
            token: _token,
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
     * @dev the resolver first accepts the order off-chain in the dutch auction, as soon as accepted this funciton is called by the relayer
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
        if(order.maker == address(0)) {
            revert OrderProtocol__OrderDoesNotExists();
        }
        if(_acceptedPrice > order.startPrice || _acceptedPrice < order.endPrice) {
            revert OrderProtocol__InvalidPrice();
        }
        if(!IResolverRegistry(i_resolverRegistry).isResolver(_taker)) {
            revert OrderProtocol__NotAResolver();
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

    /**
     * 
     * @param _orderId The ID of the order to be fulfilled
     * @param _proof The transaction proof generated by the RazorPayX API is empty if the payment failed
     * @dev the resolver when the payment is done, submits the proof generated by the RazorPayX payout API to the relayer
     * @dev relayer then verifies the proof off-chain and if it is valid, then it calls this function to mark the order as fulfilled
     * @dev the proof is stored on-chain for record-keeping
     */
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
        if(block.timestamp > order.acceptedTime + i_maxFullfillmentTime || bytes(_proof).length == 0) {
            uint256 _totalAmountPaidByMakerWithoutFees = (order.amount * PRECISION / order.endPrice); // amount of tokens paid by maker excluding resolver fee
            uint256 _totalAmountPaidByMakerWithFees = _totalAmountPaidByMakerWithoutFees + (_totalAmountPaidByMakerWithoutFees * i_resolverFee) / 10000; // total amount paid by maker including resolver fee
            IERC20(order.token).transfer(order.maker, _totalAmountPaidByMakerWithFees);
            order.fullfilled = true;
            s_orderIdToOrder[_orderId] = order;
            
            emit OrderFailed(_orderId, order.maker);
            return;
        }

        uint256 totalAmountToBePaidToResolver = order.amount * PRECISION / order.acceptedPrice; // amount of tokens to be paid to the resolver
        uint256 totalPayableAmountToResolver = totalAmountToBePaidToResolver + (totalAmountToBePaidToResolver * i_resolverFee) / 10000; // total amount to the resolver including resolver fee
        IERC20(order.token).transferFrom(msg.sender, address(this), totalPayableAmountToResolver);

        uint256 totalAmountPaidByMakerWithoutFees = (order.amount * PRECISION / order.endPrice); // amount of tokens paid by maker excluding resolver fee
        uint256 totalAmountPaidByMakerWithFees = totalAmountPaidByMakerWithoutFees + (totalAmountPaidByMakerWithoutFees * i_resolverFee) / 10000; // total amount paid by maker including resolver fee
        uint256 amountToBeReturnedToMaker = totalAmountPaidByMakerWithFees - totalAmountToBePaidToResolver; // amount to be returned to the maker
        if(amountToBeReturnedToMaker > 0) 
            IERC20(order.token).transfer(order.maker, amountToBeReturnedToMaker);

        s_orderIdToProof[_orderId] = _proof;
        order.fullfilled = true;
        s_orderIdToOrder[_orderId] = order;
        
        emit OrderFullfilled(_orderId, order.taker, _proof);
    }

    /* Getter Functions */

    /**
     * @notice Get the details of an order
     * @param _orderId The ID of the order to be fetched
     */
    function getOrder(bytes32 _orderId) public view returns (Order memory) {
        return s_orderIdToOrder[_orderId];
    }

    /**
     * @notice Get all orders created by a specific maker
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
     * @notice Get all orders created by a specific taker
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