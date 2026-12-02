// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Id, IMorpho, Position} from "morpho-blue/src/interfaces/IMorpho.sol";
import {IMarginRouter} from "../src/interfaces/IMarginRouter.sol";
import {IRiskManager} from "../src/interfaces/IRiskManager.sol";
import {Session, Swap} from "../src/interfaces/Types.sol";
import {MarginRouter} from "../src/MarginRouter.sol";
import {RiskManager} from "../src/RiskManager.sol";
import {BaseTest, TestSwapper} from "./Base.t.sol";

interface OracleMocker {
    function mockOracle(Session session, uint256 feedAge, uint256 publishAge, int128 price) external;
    /// Only the owner may resume opening.
    function resumeOpening() external;
}

/// Random users, a keeper and a moving price act on the router. Reverts are expected and ignored.
contract Handler is Test {
    IMorpho internal immutable MORPHO;
    MarginRouter internal immutable router;
    RiskManager internal immutable risk;
    TestSwapper internal immutable swapper;
    IERC20 internal immutable USDC;
    IERC20 internal immutable STOCK;
    Id internal immutable longId;
    Id internal immutable shortId;
    address internal immutable keeper;
    OracleMocker internal immutable mocker;

    address[] public actors;
    int128 public price = 740e8;
    uint256 public opens;
    uint256 public closes;
    uint256 public reductions;
    /// Set when an open succeeded above the soft limit of that moment. Must stay false.
    bool public openedAboveSoftLimit;
    /// Set when an open succeeded while opening was paused. Must stay false.
    bool public openedWhilePaused;
    /// Set when a close, an added collateral or a repayment reverted because opening was paused. Must stay false.
    bool public pauseBlockedAnExit;
    /// Set when a keeper reduction broke one of its conditions (07, router properties 3 and 4). Must stay false.
    /// Handler asserts would only discard the call, since the campaign ignores reverts.
    string public badReduction;

    constructor(
        IMorpho morpho,
        MarginRouter router_,
        RiskManager risk_,
        TestSwapper swapper_,
        IERC20 usdc,
        IERC20 stock,
        Id longId_,
        Id shortId_,
        address keeper_,
        address[] memory actors_,
        OracleMocker mocker_
    ) {
        MORPHO = morpho;
        router = router_;
        risk = risk_;
        swapper = swapper_;
        USDC = usdc;
        STOCK = stock;
        longId = longId_;
        shortId = shortId_;
        keeper = keeper_;
        actors = actors_;
        mocker = mocker_;
    }

    function _actor(uint256 seed) internal view returns (address) {
        return actors[seed % actors.length];
    }

    function _stockFor(uint256 usdc, uint256 fillBps) internal view returns (uint256) {
        return usdc * 1e20 / uint256(uint128(price)) * fillBps / 10_000;
    }

    function _usdcFor(uint256 stock, uint256 fillBps) internal view returns (uint256) {
        return stock * uint256(uint128(price)) / 1e20 * fillBps / 10_000;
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

    function openLong(uint256 actorSeed, uint256 margin, uint256 leverageE2, uint256 fillBps) external {
        address actor = _actor(actorSeed);
        margin = bound(margin, 10e6, 400e6);
        leverageE2 = bound(leverageE2, 100, 420);
        fillBps = bound(fillBps, 9_700, 10_300);
        uint256 gross = margin * leverageE2 / 100;
        uint256 swapIn = gross - gross * router.feeBps() / 10_000;
        IMarginRouter.OpenParams memory p = IMarginRouter.OpenParams({
            marketId: longId,
            margin: margin,
            borrowAssets: gross - margin,
            swap: _swap(USDC, STOCK, swapIn, _stockFor(swapIn, fillBps)),
            maxLtv: 1e18,
            deadline: vm.getBlockTimestamp() + 60
        });
        uint256 soft = risk.currentSoftLtv(longId);
        bool paused = risk.openingPaused();
        vm.prank(actor);
        try router.openLong(p) returns (uint256, uint256 ltv) {
            ++opens;
            if (ltv > soft) openedAboveSoftLimit = true;
            if (paused) openedWhilePaused = true;
        } catch {}
    }

    function openShort(uint256 actorSeed, uint256 margin, uint256 leverageE2, uint256 fillBps) external {
        address actor = _actor(actorSeed);
        margin = bound(margin, 10e6, 400e6);
        leverageE2 = bound(leverageE2, 10, 300);
        fillBps = bound(fillBps, 9_700, 10_300);
        uint256 borrow = _stockFor(margin * leverageE2 / 100, 10_000);
        IMarginRouter.OpenParams memory p = IMarginRouter.OpenParams({
            marketId: shortId,
            margin: margin,
            borrowAssets: borrow,
            swap: _swap(STOCK, USDC, borrow, _usdcFor(borrow, fillBps)),
            maxLtv: 1e18,
            deadline: vm.getBlockTimestamp() + 60
        });
        uint256 soft = risk.currentSoftLtv(shortId);
        bool paused = risk.openingPaused();
        vm.prank(actor);
        try router.openShort(p) returns (uint256, uint256 ltv) {
            ++opens;
            if (ltv > soft) openedAboveSoftLimit = true;
            if (paused) openedWhilePaused = true;
        } catch {}
    }

    function closeLong(uint256 actorSeed, uint256 fractionBps, uint256 fillBps) external {
        address actor = _actor(actorSeed);
        Position memory position = MORPHO.position(longId, actor);
        if (position.collateral == 0) return;
        fractionBps = bound(fractionBps, 500, 10_000);
        fillBps = bound(fillBps, 9_700, 10_300);
        bool full = fractionBps == 10_000;
        uint256 sell = full ? position.collateral : uint256(position.collateral) * fractionBps / 10_000;
        IMarginRouter.CloseParams memory p = IMarginRouter.CloseParams({
            marketId: longId,
            repayShares: full ? type(uint256).max : uint256(position.borrowShares) * fractionBps / 10_000,
            withdrawAssets: full ? type(uint256).max : sell,
            swapAmountIn: sell,
            swap: _swap(STOCK, USDC, sell, _usdcFor(sell, fillBps)),
            minReturn: 0,
            deadline: vm.getBlockTimestamp() + 60
        });
        vm.prank(actor);
        try router.closeLong(p) {
            ++closes;
        } catch (bytes memory err) {
            _noteExitError(err);
        }
    }

    function closeShort(uint256 actorSeed, uint256 fillBps) external {
        address actor = _actor(actorSeed);
        Position memory position = MORPHO.position(shortId, actor);
        if (position.borrowShares == 0) return;
        fillBps = bound(fillBps, 9_700, 10_300);
        uint256 debt = uint256(position.borrowShares) * MORPHO.market(shortId).totalBorrowAssets
            / MORPHO.market(shortId).totalBorrowShares;
        uint256 buy = debt * 101 / 100 + 1e12;
        uint256 spend = _usdcFor(buy, 20_000 - fillBps) + 1;
        IMarginRouter.CloseParams memory p = IMarginRouter.CloseParams({
            marketId: shortId,
            repayShares: type(uint256).max,
            withdrawAssets: type(uint256).max,
            swapAmountIn: spend,
            swap: _swap(USDC, STOCK, spend, buy),
            minReturn: 0,
            deadline: vm.getBlockTimestamp() + 60
        });
        vm.prank(actor);
        try router.closeShort(p) {
            ++closes;
        } catch (bytes memory err) {
            _noteExitError(err);
        }
    }

    function moveCollateral(uint256 actorSeed, uint256 amount, bool add) external {
        address actor = _actor(actorSeed);
        Position memory position = MORPHO.position(longId, actor);
        vm.startPrank(actor);
        if (add) {
            try router.addCollateral(longId, bound(amount, 1, 1e17)) {}
            catch (bytes memory err) {
                _noteExitError(err);
            }
        } else if (position.collateral > 0) {
            try router.removeCollateral(longId, bound(amount, 1, position.collateral)) {} catch {}
        }
        vm.stopPrank();
    }

    function repay(uint256 actorSeed, uint256 amount) external {
        vm.prank(_actor(actorSeed));
        try router.repayDebt(longId, bound(amount, 1e6, 300e6)) {}
        catch (bytes memory err) {
            _noteExitError(err);
        }
    }

    function toggleProtection(uint256 actorSeed, bool enabled) external {
        vm.prank(_actor(actorSeed));
        router.setProtection(longId, enabled);
    }

    /// The keeper tries to reduce anyone, protected or not, at any fill.
    function deleverage(uint256 actorSeed, uint256 fractionBps, uint256 fillBps) external {
        address target = _actor(actorSeed);
        Position memory position = MORPHO.position(longId, target);
        if (position.collateral == 0) return;
        fractionBps = bound(fractionBps, 100, 5_000);
        fillBps = bound(fillBps, 9_000, 10_300);
        uint256 sell = uint256(position.collateral) * fractionBps / 10_000;
        IMarginRouter.CloseParams memory p = IMarginRouter.CloseParams({
            marketId: longId,
            repayShares: uint256(position.borrowShares) * fractionBps / 10_500,
            withdrawAssets: sell,
            swapAmountIn: sell,
            swap: _swap(STOCK, USDC, sell, _usdcFor(sell, fillBps)),
            minReturn: 0,
            deadline: vm.getBlockTimestamp() + 60
        });
        uint256 ltvBefore = risk.positionLtv(longId, target);
        bool consent = router.protectionEnabled(target, longId);
        uint256 soft = risk.currentSoftLtv(longId);
        uint256 valueBefore = _netValue(target);
        vm.prank(keeper);
        try router.deleverage(target, p) {
            ++reductions;
            if (!consent) badReduction = "reduced without consent";
            _checkReduction(target, ltvBefore, soft, valueBefore, sell);
        } catch {}
    }

    /// A user who asked for protection ends up above the stricter limit before the close, and the keeper acts.
    function protectedReduce(uint256 actorSeed, uint256 fractionBps) external {
        address target = _actor(actorSeed);
        Position memory position = MORPHO.position(longId, target);
        if (position.borrowShares == 0) return;
        vm.prank(target);
        router.setProtection(longId, true);
        try risk.setNextCloseAt(uint64(vm.getBlockTimestamp() + 10 minutes)) {} catch {}

        // Let the price fall just enough to put this position at about 72%, between the two soft limits.
        uint256 ltvNow = risk.positionLtv(longId, target);
        if (ltvNow < 0.705e18) {
            int128 lower = int128(int256(uint256(uint128(price)) * ltvNow / 0.72e18));
            if (lower < 1e8) return;
            price = lower;
            mocker.mockOracle(Session.Regular, 0, 0, lower);
        }

        // Selling a share f of the collateral repays f / LTV of the debt, less 1% for the keeper fee and rounding.
        // From about 72%, 3% to 10% ends between the soft limit and 2 points below it, which a keeper may
        // not go under (DELEVERAGE_FLOOR, D-90).
        fractionBps = bound(fractionBps, 300, 1_000);
        uint256 sell = uint256(position.collateral) * fractionBps / 10_000;
        uint256 ltvThen = risk.positionLtv(longId, target);
        IMarginRouter.CloseParams memory p = IMarginRouter.CloseParams({
            marketId: longId,
            repayShares: uint256(position.borrowShares) * fractionBps * 1e18 / (10_100 * ltvThen),
            withdrawAssets: sell,
            swapAmountIn: sell,
            swap: _swap(STOCK, USDC, sell, _usdcFor(sell, 10_000)),
            minReturn: 0,
            deadline: vm.getBlockTimestamp() + 60
        });
        uint256 ltvBefore = risk.positionLtv(longId, target);
        uint256 soft = risk.currentSoftLtv(longId);
        uint256 valueBefore = _netValue(target);
        vm.prank(keeper);
        try router.deleverage(target, p) {
            ++reductions;
            _checkReduction(target, ltvBefore, soft, valueBefore, sell);
        } catch {}
    }

    /// The guardian pauses opening; the owner resumes it.
    function setPaused(bool paused) external {
        if (paused) risk.setOpeningPaused(true);
        else mocker.resumeOpening();
    }

    function _noteExitError(bytes memory err) internal {
        if (err.length >= 4 && bytes4(err) == IRiskManager.OpeningIsPaused.selector) pauseBlockedAnExit = true;
    }

    /// Collateral at the oracle price less the debt, in USDC base units.
    function _netValue(address who) internal view returns (uint256) {
        Position memory position = MORPHO.position(longId, who);
        uint256 debt = position.borrowShares == 0
            ? 0
            : uint256(position.borrowShares) * MORPHO.market(longId).totalBorrowAssets
                / MORPHO.market(longId).totalBorrowShares + 1;
        uint256 value = _usdcFor(position.collateral, 10_000);
        return value > debt ? value - debt : 0;
    }

    /// 07, router properties 3 and 4: only above the soft limit, the LTV goes down, and the net value falls by
    /// at most the keeper fee cap plus the deviation cap on the value sold.
    function _checkReduction(address target, uint256 ltvBefore, uint256 soft, uint256 valueBefore, uint256 sold)
        internal
    {
        if (ltvBefore <= soft) badReduction = "reduced a position within the soft limit";
        if (risk.positionLtv(longId, target) >= ltvBefore) badReduction = "reduction did not lower the LTV";
        uint256 capBps = router.MAX_KEEPER_FEE_BPS() + risk.config(longId).maxDeviationBps;
        uint256 allowed = _usdcFor(sold, 10_000) * capBps / 10_000 + 1e6;
        uint256 valueAfter = _netValue(target);
        if (valueAfter + allowed < valueBefore) badReduction = "reduction lost more than the fee and deviation caps";
    }

    function movePrice(uint256 seed) external {
        int128 next = int128(int256(bound(seed, 660e8, 820e8)));
        price = next;
        mocker.mockOracle(Session.Regular, 0, 0, next);
    }

    function enterPreClose(uint256 delay) external {
        try risk.setNextCloseAt(uint64(vm.getBlockTimestamp() + bound(delay, 10 minutes, 7 days))) {} catch {}
    }

    function pass(uint256 time) external {
        vm.warp(vm.getBlockTimestamp() + bound(time, 1 minutes, 6 hours));
        mocker.mockOracle(Session.Regular, 0, 0, price);
    }
}

contract InvariantsTest is BaseTest {
    Handler internal handler;
    address internal bystander = makeAddr("bystander");
    Position internal bystanderPosition;
    uint256 internal bystanderUsdc;

    function setUp() public override {
        super.setUp();
        _mockOracle(Session.Regular, 0, 0, 740e8);

        address[] memory actors = new address[](3);
        for (uint256 i; i < actors.length; ++i) {
            actors[i] = makeAddr(string.concat("actor", vm.toString(i)));
            _prepare(actors[i]);
        }

        // The bystander gives the router every permission and then never acts again.
        _prepare(bystander);
        IMarginRouter.OpenParams memory p = _openLongParams(100e6, 150e6, 0);
        vm.prank(bystander);
        router.openLong(p);
        bystanderPosition = MORPHO.position(longId, bystander);
        bystanderUsdc = USDC.balanceOf(bystander);

        handler = new Handler(
            MORPHO, router, risk, swapper, USDC, AQQQ, longId, shortId, keeper, actors, OracleMocker(address(this))
        );
        risk.setCalendarPoster(address(handler));
        risk.setGuardian(address(handler));
        targetContract(address(handler));
    }

    function mockOracle(Session session, uint256 feedAge, uint256 publishAge, int128 price) external {
        _mockOracle(session, feedAge, publishAge, price);
    }

    function resumeOpening() external {
        risk.setOpeningPaused(false);
    }

    function _prepare(address who) internal {
        deal(address(USDC), who, 5_000e6);
        deal(address(AQQQ), who, 1e18);
        vm.startPrank(who);
        USDC.approve(address(router), type(uint256).max);
        AQQQ.approve(address(router), type(uint256).max);
        MORPHO.setAuthorization(address(router), true);
        vm.stopPrank();
    }

    /// The campaign is only meaningful if its actions can succeed. This walks the main ones once.
    function test_handlerActionsCanSucceed() public {
        handler.openLong(0, 100e6, 200, 10_000);
        assertEq(handler.opens(), 1);
        handler.protectedReduce(0, 800);
        assertEq(handler.reductions(), 1);
        handler.closeLong(0, 10_000, 10_000);
        assertEq(handler.closes(), 1);
    }

    function invariant_routerHoldsNoTokens() public view {
        _assertRouterEmpty();
    }

    function invariant_nobodyCanTouchAPositionOfSomeoneElse() public view {
        Position memory position = MORPHO.position(longId, bystander);
        assertEq(position.collateral, bystanderPosition.collateral);
        assertEq(position.borrowShares, bystanderPosition.borrowShares);
        assertEq(USDC.balanceOf(bystander), bystanderUsdc);
        assertEq(MORPHO.position(shortId, bystander).borrowShares, 0);
    }

    function invariant_noOpenEndsAboveTheSoftLimit() public view {
        assertFalse(handler.openedAboveSoftLimit());
    }

    function invariant_softLimitStaysBelowTheHardLimit() public view {
        assertLt(risk.currentSoftLtv(longId), LLTV);
        assertLt(risk.currentSoftLtv(shortId), LLTV);
    }

    function invariant_pauseNeverBlocksAnExit() public view {
        assertFalse(handler.pauseBlockedAnExit());
    }

    function invariant_nothingOpensWhilePaused() public view {
        assertFalse(handler.openedWhilePaused());
    }

    function invariant_keeperReductionsKeepTheirConditions() public view {
        assertEq(handler.badReduction(), "");
    }

    function invariant_feesStayWithinTheirCaps() public view {
        assertLe(router.feeBps(), router.MAX_FEE_BPS());
        assertLe(router.keeperFeeBps(), router.MAX_KEEPER_FEE_BPS());
    }

    /// Printed once per run, to show that the campaign really opened, closed and reduced positions.
    function afterInvariant() public view {
        console.log("opens", handler.opens(), "closes", handler.closes());
        console.log("keeper reductions", handler.reductions());
    }
}
