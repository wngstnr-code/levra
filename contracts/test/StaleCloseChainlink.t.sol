// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Id, IMorpho, MarketParams, Position} from "morpho-blue/src/interfaces/IMorpho.sol";
import {MarketParamsLib} from "morpho-blue/src/libraries/MarketParamsLib.sol";
import {ChainlinkSessionOracle} from "../src/ChainlinkSessionOracle.sol";
import {IChainlinkFeed} from "../src/interfaces/IChainlinkFeed.sol";
import {ICoinbaseOracleRegistry} from "../src/interfaces/ICoinbaseOracleRegistry.sol";
import {IMarginRouter} from "../src/interfaces/IMarginRouter.sol";
import {IRiskManager} from "../src/interfaces/IRiskManager.sol";
import {ISessionOracle} from "../src/interfaces/ISessionOracle.sol";
import {Side, Swap} from "../src/interfaces/Types.sol";
import {MarginRouter} from "../src/MarginRouter.sol";
import {RiskManager} from "../src/RiskManager.sol";
import {TestSwapper} from "./Base.t.sol";

/// SC-86 with `ChainlinkSessionOracle`, the oracle of Base, X Layer and Monad after D-121: a full close
/// through the router passes with a stale feed, a partial close still needs a fresh price. Runs on a Monad
/// fork with the real wQQQx and its Chainlink feed, because Base stock tokens are precompiles a fork cannot move.
contract StaleCloseChainlinkTest is Test {
    using MarketParamsLib for MarketParams;

    IMorpho internal constant MORPHO = IMorpho(0xD5D960E8C380B724a48AC59E2DfF1b2CB4a1eAee);
    address internal constant IRM = 0x09475a3D6eA8c314c592b1a3799bDE044E2F400F;
    IERC20 internal constant USDC = IERC20(0x754704Bc059F8C67012fEd69BC8A327a5aafb603);
    IERC20 internal constant WQQQX = IERC20(0x4C1AE29c159838fC1b224636E28E086EB69101f7);
    IChainlinkFeed internal constant FEED = IChainlinkFeed(0x7CA45B17D8D43059a222dEC5d991B613F61c02d9);
    /// Wednesday 2 December 2026, about 07:20 UTC: a weekday, so the feed's open clock applies.
    uint256 internal constant FORK_BLOCK = 127_241_534;
    uint256 internal constant LLTV = 0.77e18;
    uint64 internal constant SOFT = 0.73e18;

    ChainlinkSessionOracle internal longOracle;
    ChainlinkSessionOracle internal shortOracle;
    MarketParams internal longMarket;
    MarketParams internal shortMarket;
    Id internal longId;
    Id internal shortId;
    TestSwapper internal swapper;
    RiskManager internal risk;
    MarginRouter internal router;
    address internal user = makeAddr("user");
    address internal lender = makeAddr("lender");

    function setUp() public {
        vm.createSelectFork(vm.envOr("MONAD_RPC_URL", string("https://rpc.monad.xyz")), FORK_BLOCK);
        (, int256 answer,,,) = FEED.latestRoundData();
        uint256 p = uint256(answer);
        longOracle = new ChainlinkSessionOracle(
            FEED,
            ICoinbaseOracleRegistry(address(0)),
            address(WQQQX),
            Side.Long,
            18,
            6,
            1 hours,
            4 days,
            p / 100,
            p * 100
        );
        shortOracle = new ChainlinkSessionOracle(
            FEED,
            ICoinbaseOracleRegistry(address(0)),
            address(WQQQX),
            Side.Short,
            18,
            6,
            1 hours,
            4 days,
            p / 100,
            p * 100
        );
        longMarket = MarketParams(address(USDC), address(WQQQX), address(longOracle), IRM, LLTV);
        shortMarket = MarketParams(address(WQQQX), address(USDC), address(shortOracle), IRM, LLTV);
        MORPHO.createMarket(longMarket);
        MORPHO.createMarket(shortMarket);
        longId = longMarket.id();
        shortId = shortMarket.id();

        swapper = new TestSwapper();
        risk = new RiskManager(MORPHO, address(this), 4 hours);
        address[] memory targets = new address[](1);
        targets[0] = address(swapper);
        router = new MarginRouter(MORPHO, risk, targets, new address[](1), address(this), address(0xFEE), 10);
        risk.setMarketConfig(longId, _config(Side.Long, address(longOracle)));
        risk.setMarketConfig(shortId, _config(Side.Short, address(shortOracle)));

        deal(address(USDC), address(swapper), 1_000_000e6);
        deal(address(WQQQX), address(swapper), 100e18);
        deal(address(USDC), lender, 100_000e6);
        deal(address(WQQQX), lender, 10e18);
        deal(address(USDC), user, 10_000e6);

        vm.startPrank(lender);
        USDC.approve(address(MORPHO), type(uint256).max);
        WQQQX.approve(address(MORPHO), type(uint256).max);
        MORPHO.supply(longMarket, 100_000e6, 0, lender, "");
        MORPHO.supply(shortMarket, 10e18, 0, lender, "");
        vm.stopPrank();

        vm.startPrank(user);
        USDC.approve(address(router), type(uint256).max);
        MORPHO.setAuthorization(address(router), true);
        vm.stopPrank();
    }

    function test_fullLongCloseWorksWithAStaleFeed() public {
        uint256 collateral = _openLong();
        _makeFeedStale();

        IMarginRouter.CloseParams memory p = _longClose(type(uint256).max, collateral);
        vm.prank(user);
        uint256 returned = router.closeLong(p);

        Position memory position = MORPHO.position(longId, user);
        assertEq(position.collateral, 0);
        assertEq(position.borrowShares, 0);
        assertGt(returned, 0);
        _assertRouterEmpty();
    }

    function test_partialLongCloseStillNeedsAFreshFeed() public {
        uint256 collateral = _openLong();
        uint256 half = MORPHO.position(longId, user).borrowShares / 2;
        _makeFeedStale();

        IMarginRouter.CloseParams memory p = _longClose(half, collateral / 2);
        vm.prank(user);
        vm.expectPartialRevert(ISessionOracle.OracleStale.selector);
        router.closeLong(p);
    }

    function test_fullShortCloseWorksWithAStaleFeed() public {
        uint256 borrow = _openShort();
        _makeFeedStale();

        uint256 buyBack = borrow + 1e12;
        uint256 spend = _usdcFor(buyBack) + 1;
        IMarginRouter.CloseParams memory p = IMarginRouter.CloseParams({
            marketId: shortId,
            repayShares: type(uint256).max,
            withdrawAssets: type(uint256).max,
            swapAmountIn: spend,
            swap: _swap(USDC, WQQQX, spend, buyBack),
            minReturn: 0,
            deadline: vm.getBlockTimestamp() + 60
        });
        vm.prank(user);
        router.closeShort(p);

        Position memory position = MORPHO.position(shortId, user);
        assertEq(position.collateral, 0);
        assertEq(position.borrowShares, 0);
        _assertRouterEmpty();
    }

    function _openLong() internal returns (uint256 collateral) {
        uint256 margin = 100e6;
        uint256 borrow = 100e6;
        uint256 swapIn = margin + borrow - (margin + borrow) * router.feeBps() / 10_000;
        IMarginRouter.OpenParams memory p = IMarginRouter.OpenParams({
            marketId: longId,
            margin: margin,
            borrowAssets: borrow,
            swap: _swap(USDC, WQQQX, swapIn, _stockFor(swapIn)),
            maxLtv: SOFT,
            deadline: vm.getBlockTimestamp() + 60
        });
        vm.prank(user);
        (collateral,) = router.openLong(p);
    }

    function _openShort() internal returns (uint256 borrow) {
        borrow = _stockFor(50e6);
        IMarginRouter.OpenParams memory p = IMarginRouter.OpenParams({
            marketId: shortId,
            margin: 100e6,
            borrowAssets: borrow,
            swap: _swap(WQQQX, USDC, borrow, _usdcFor(borrow)),
            maxLtv: SOFT,
            deadline: vm.getBlockTimestamp() + 60
        });
        vm.prank(user);
        router.openShort(p);
    }

    function _longClose(uint256 shares, uint256 assets) internal view returns (IMarginRouter.CloseParams memory) {
        return IMarginRouter.CloseParams({
            marketId: longId,
            repayShares: shares,
            withdrawAssets: assets,
            swapAmountIn: assets,
            swap: _swap(WQQQX, USDC, assets, _usdcFor(assets)),
            minReturn: 0,
            deadline: vm.getBlockTimestamp() + 60
        });
    }

    /// Past the 1 hour open clock: the price reverts while Morpho still holds the position.
    function _makeFeedStale() internal {
        vm.warp(vm.getBlockTimestamp() + 2 hours);
        vm.expectRevert();
        longOracle.price();
    }

    function _priceE8() internal view returns (uint256 priceE8) {
        (, int256 answer,,,) = FEED.latestRoundData();
        priceE8 = uint256(answer);
    }

    function _stockFor(uint256 usdc) internal view returns (uint256) {
        return usdc * 1e20 / _priceE8();
    }

    function _usdcFor(uint256 stock) internal view returns (uint256) {
        return stock * _priceE8() / 1e20;
    }

    function _swap(IERC20 tokenIn, IERC20 tokenOut, uint256 amountIn, uint256 amountOut)
        internal
        view
        returns (Swap memory)
    {
        return Swap(
            address(swapper), abi.encodeCall(TestSwapper.swap, (tokenIn, tokenOut, amountIn, amountOut)), amountOut
        );
    }

    function _config(Side side, address oracle) internal pure returns (IRiskManager.MarketConfig memory) {
        return IRiskManager.MarketConfig({
            enabled: true,
            side: side,
            oracle: oracle,
            softLtvOpen: SOFT,
            softLtvClosed: 0.7e18,
            maxDeviationBps: 500,
            maxOracleAge: 1 hours,
            maxPositionUsd: 5_000e6
        });
    }

    function _assertRouterEmpty() internal view {
        assertEq(USDC.balanceOf(address(router)), 0);
        assertEq(WQQQX.balanceOf(address(router)), 0);
    }
}
