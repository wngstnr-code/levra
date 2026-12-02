// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Id, IMorpho, MarketParams} from "morpho-blue/src/interfaces/IMorpho.sol";
import {IRiskManager} from "../src/interfaces/IRiskManager.sol";
import {ISessionOracle} from "../src/interfaces/ISessionOracle.sol";
import {Side} from "../src/interfaces/Types.sol";
import {RiskManager} from "../src/RiskManager.sol";

/// 07, RiskManager properties 2 to 4, for any input. No fork: Morpho and the oracle are mocked, since these
/// properties only touch the risk manager's own storage.
contract RiskRolesFuzzTest is Test {
    uint64 internal constant SOFT_OPEN = 0.73e18;
    uint64 internal constant SOFT_CLOSED = 0.7e18;
    uint128 internal constant CAP = 5_000e6;
    uint64 internal constant ORACLE_MAX_FEED_AGE = 36 hours;
    uint32 internal constant MIN_AGE = 10 minutes;
    uint32 internal constant MAX_AGE = 30 minutes;

    address internal morpho = makeAddr("morpho");
    address internal oracle = makeAddr("oracle");
    address internal guardian = makeAddr("guardian");
    address internal poster = makeAddr("poster");
    address internal calendar = makeAddr("calendar");
    Id internal id = Id.wrap(keccak256("market"));
    RiskManager internal risk;

    function setUp() public {
        vm.warp(1_800_000_000);
        vm.mockCall(
            morpho,
            abi.encodeWithSelector(IMorpho.idToMarketParams.selector, id),
            abi.encode(MarketParams(address(1), address(2), oracle, address(3), 0.77e18))
        );
        vm.mockCall(oracle, abi.encodeWithSelector(ISessionOracle.side.selector), abi.encode(Side.Long));
        vm.mockCall(
            oracle, abi.encodeWithSelector(ISessionOracle.MAX_FEED_AGE.selector), abi.encode(ORACLE_MAX_FEED_AGE)
        );

        risk = new RiskManager(IMorpho(morpho), address(this), 4 hours);
        risk.setMarketConfig(
            id,
            IRiskManager.MarketConfig({
                enabled: true,
                side: Side.Long,
                oracle: oracle,
                softLtvOpen: SOFT_OPEN,
                softLtvClosed: SOFT_CLOSED,
                maxDeviationBps: 150,
                maxOracleAge: MAX_AGE,
                maxPositionUsd: CAP
            })
        );
        risk.setOracleAgeBounds(id, MIN_AGE, uint32(ORACLE_MAX_FEED_AGE));
        risk.setGuardian(guardian);
        risk.setOracleAgePoster(poster);
        risk.setCalendarPoster(calendar);
    }

    /// Property 2: whatever the guardian sends, no limit gets looser.
    function testFuzz_guardianCanOnlyTighten(uint64 open, uint64 closed, uint128 cap, bool pause) public {
        IRiskManager.MarketConfig memory before = risk.config(id);
        vm.prank(guardian);
        try risk.tightenMarket(id, open, closed, cap) {} catch {}
        if (pause) {
            vm.prank(guardian);
            risk.setOpeningPaused(true);
        }
        vm.prank(guardian);
        vm.expectRevert(IRiskManager.Unauthorized.selector);
        risk.setOpeningPaused(false);

        IRiskManager.MarketConfig memory afterwards = risk.config(id);
        assertLe(afterwards.softLtvOpen, before.softLtvOpen);
        assertLe(afterwards.softLtvClosed, before.softLtvClosed);
        assertLe(afterwards.softLtvClosed, afterwards.softLtvOpen);
        assertLe(afterwards.maxPositionUsd, before.maxPositionUsd);
        assertEq(afterwards.maxOracleAge, before.maxOracleAge);
        assertEq(afterwards.maxDeviationBps, before.maxDeviationBps);
        assertEq(afterwards.enabled, before.enabled);
    }

    /// Property 2, over a sequence: two tightenings can never add up to a looser limit.
    function testFuzz_guardianSequenceNeverLoosens(uint64 a1, uint64 b1, uint128 c1, uint64 a2, uint64 b2, uint128 c2)
        public
    {
        vm.startPrank(guardian);
        try risk.tightenMarket(id, a1, b1, c1) {} catch {}
        try risk.tightenMarket(id, a2, b2, c2) {} catch {}
        vm.stopPrank();
        IRiskManager.MarketConfig memory c = risk.config(id);
        assertLe(c.softLtvOpen, SOFT_OPEN);
        assertLe(c.softLtvClosed, SOFT_CLOSED);
        assertLe(c.maxPositionUsd, CAP);
    }

    /// Property 3: the age poster changes `maxOracleAge` only, and only inside the owner's bounds,
    /// which never exceed the oracle's hard feed age.
    function testFuzz_agePosterStaysInsideTheBounds(uint32 age) public {
        IRiskManager.MarketConfig memory before = risk.config(id);
        vm.prank(poster);
        try risk.setMaxOracleAge(id, age) {
            assertGe(age, MIN_AGE);
            assertLe(age, ORACLE_MAX_FEED_AGE);
        } catch {
            assertTrue(age < MIN_AGE || age > ORACLE_MAX_FEED_AGE);
        }
        IRiskManager.MarketConfig memory afterwards = risk.config(id);
        assertEq(afterwards.softLtvOpen, before.softLtvOpen);
        assertEq(afterwards.softLtvClosed, before.softLtvClosed);
        assertEq(afterwards.maxPositionUsd, before.maxPositionUsd);
        assertEq(afterwards.maxDeviationBps, before.maxDeviationBps);
        (uint32 minAge, uint32 cap) = risk.oracleAgeBounds(id);
        assertEq(minAge, MIN_AGE);
        assertEq(cap, ORACLE_MAX_FEED_AGE);
    }

    /// Property 3: the owner cannot set bounds above the oracle's hard feed age.
    function testFuzz_boundsNeverExceedTheOracleAge(uint32 minAge, uint32 cap) public {
        try risk.setOracleAgeBounds(id, minAge, cap) {
            assertLe(cap, ORACLE_MAX_FEED_AGE);
            assertLe(minAge, cap);
        } catch {}
        (, uint32 stored) = risk.oracleAgeBounds(id);
        assertLe(stored, ORACLE_MAX_FEED_AGE);
    }

    /// Property 4: `setNextCloseAt` takes only a time after now and at most 8 days away.
    function testFuzz_closeTimeMustBeSoonAndInTheFuture(uint64 ts) public {
        vm.prank(calendar);
        try risk.setNextCloseAt(ts) {
            assertGt(ts, block.timestamp);
            assertLe(ts, block.timestamp + 8 days);
            assertEq(risk.nextCloseAt(), ts);
        } catch {
            assertTrue(ts <= block.timestamp || ts > block.timestamp + 8 days);
        }
    }

    /// Only the guardian, the oracle age poster and the calendar poster have their one power; anyone else is refused.
    function testFuzz_strangersCannotUseAnyRole(address stranger, uint64 v) public {
        vm.assume(stranger != address(this) && stranger != guardian && stranger != poster && stranger != calendar);
        vm.startPrank(stranger);
        vm.expectRevert();
        risk.tightenMarket(id, 0, 0, 0);
        vm.expectRevert();
        risk.setOpeningPaused(true);
        vm.expectRevert();
        risk.setMaxOracleAge(id, uint32(v));
        vm.expectRevert();
        risk.setNextCloseAt(uint64(block.timestamp + 1 hours));
        vm.stopPrank();
    }
}
